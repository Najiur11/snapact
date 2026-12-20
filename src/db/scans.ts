// Scan history, stored on the phone with SQLite. Photos are copied into the app's own
// document folder so they survive cache clean-ups; deleting a scan deletes its photo too.
import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';

import type { AnalyzeResult, ScanType } from '@/features/analyze/types';

export type ScanStatus = 'pending' | 'processing' | 'done' | 'failed';

export type Scan = {
  id: string;
  createdAt: number;
  status: ScanStatus;
  attempts: number;
  nextTryAt: number;
  error: string | null;
  imageUri: string;
  type: ScanType | null;
  title: string | null;
  favorite: boolean;
  result: AnalyzeResult | null;
};

type Row = {
  id: string;
  created_at: number;
  status: ScanStatus;
  attempts: number;
  next_try_at: number;
  error: string | null;
  image_uri: string;
  type: ScanType | null;
  title: string | null;
  favorite: number;
  result_json: string | null;
};

const db = openDatabaseSync('snapact.db');
db.execSync(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS scans (
    id TEXT PRIMARY KEY NOT NULL,
    created_at INTEGER NOT NULL,
    status TEXT NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    next_try_at INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    image_uri TEXT NOT NULL,
    type TEXT,
    title TEXT,
    favorite INTEGER NOT NULL DEFAULT 0,
    result_json TEXT
  );
  CREATE INDEX IF NOT EXISTS scans_created ON scans (created_at DESC);
`);

const toScan = (r: Row): Scan => ({
  id: r.id,
  createdAt: r.created_at,
  status: r.status,
  attempts: r.attempts,
  nextTryAt: r.next_try_at,
  error: r.error,
  imageUri: r.image_uri,
  type: r.type,
  title: r.title,
  favorite: r.favorite === 1,
  result: r.result_json ? (JSON.parse(r.result_json) as AnalyzeResult) : null,
});

// Tiny change notifier so lists refresh when a scan is added, finished or deleted.
const listeners = new Set<() => void>();
let version = 0;
export function subscribeScans(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
/** Increases every time any scan changes (used by useSyncExternalStore). */
export function scansVersion(): number {
  return version;
}
const changed = () => {
  version += 1;
  listeners.forEach((fn) => fn());
};

function photosDir(): Directory {
  const dir = new Directory(Paths.document, 'scans');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

/** Saves a new scan (status "pending") with a permanent copy of its photo. */
export function createScan(tempImageUri: string): Scan {
  const id = newId();
  const target = new File(photosDir(), `${id}.jpg`);
  new File(tempImageUri).copySync(target);
  const now = Date.now();
  db.runSync('INSERT INTO scans (id, created_at, status, image_uri) VALUES (?, ?, ?, ?)', [id, now, 'pending', target.uri]);
  changed();
  return getScan(id)!;
}

export function getScan(id: string): Scan | null {
  const row = db.getFirstSync<Row>('SELECT * FROM scans WHERE id = ?', [id]);
  return row ? toScan(row) : null;
}

export type ListFilter = { type?: ScanType | 'place_like'; query?: string; favoritesOnly?: boolean; limit?: number };

export function listScans(filter: ListFilter = {}): Scan[] {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (filter.favoritesOnly) where.push('favorite = 1');
  if (filter.type) {
    where.push('type = ?');
    args.push(filter.type);
  }
  if (filter.query?.trim()) {
    where.push('(title LIKE ? OR result_json LIKE ?)');
    const q = `%${filter.query.trim()}%`;
    args.push(q, q);
  }
  const sql = `SELECT * FROM scans ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ?`;
  args.push(filter.limit ?? 500);
  return db.getAllSync<Row>(sql, args).map(toScan);
}

export function markProcessing(id: string) {
  db.runSync("UPDATE scans SET status = 'processing' WHERE id = ?", [id]);
  changed();
}

export function saveResult(id: string, result: AnalyzeResult) {
  db.runSync("UPDATE scans SET status = 'done', error = NULL, type = ?, title = ?, result_json = ? WHERE id = ?", [
    result.type,
    result.title,
    JSON.stringify(result),
    id,
  ]);
  changed();
}

/** Puts the scan back in the queue with a later retry time, or marks it failed for good. */
export function markRetry(id: string, error: string, retryAt: number | null) {
  if (retryAt === null) {
    db.runSync("UPDATE scans SET status = 'failed', error = ?, attempts = attempts + 1 WHERE id = ?", [error, id]);
  } else {
    db.runSync("UPDATE scans SET status = 'pending', error = ?, attempts = attempts + 1, next_try_at = ? WHERE id = ?", [error, retryAt, id]);
  }
  changed();
}

/** Manual retry from the UI: back to the queue right away. */
export function requeue(id: string) {
  db.runSync("UPDATE scans SET status = 'pending', next_try_at = 0, attempts = 0, error = NULL WHERE id = ?", [id]);
  changed();
}

export function duePending(now = Date.now()): Scan[] {
  return db.getAllSync<Row>("SELECT * FROM scans WHERE status = 'pending' AND next_try_at <= ? ORDER BY created_at ASC", [now]).map(toScan);
}

export function pendingCount(): number {
  return db.getFirstSync<{ n: number }>("SELECT COUNT(*) AS n FROM scans WHERE status IN ('pending','processing')")?.n ?? 0;
}

/** If the app was closed mid-request, those scans go back to the queue. */
export function resetStuckProcessing() {
  db.runSync("UPDATE scans SET status = 'pending' WHERE status = 'processing'");
}

export function updateResult(id: string, result: AnalyzeResult) {
  db.runSync('UPDATE scans SET title = ?, result_json = ? WHERE id = ?', [result.title, JSON.stringify(result), id]);
  changed();
}

export function setFavorite(id: string, favorite: boolean) {
  db.runSync('UPDATE scans SET favorite = ? WHERE id = ?', [favorite ? 1 : 0, id]);
  changed();
}

export function deleteScan(id: string) {
  const scan = getScan(id);
  if (scan) {
    try {
      const f = new File(scan.imageUri);
      if (f.exists) f.delete();
    } catch {
      // The photo may already be gone; the row is still removed.
    }
  }
  db.runSync('DELETE FROM scans WHERE id = ?', [id]);
  changed();
}

/** Removes every scan and every saved photo. */
export function deleteAllScans() {
  db.runSync('DELETE FROM scans');
  try {
    const dir = new Directory(Paths.document, 'scans');
    if (dir.exists) dir.delete();
  } catch {
    // Nothing to delete.
  }
  changed();
}
