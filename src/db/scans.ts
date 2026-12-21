// Scan history, stored on the phone with SQLite. Photos are copied into the app's own
// document folder so they survive cache clean-ups; deleting a scan deletes its photo too.
import { Directory, File, Paths } from 'expo-file-system';
import { openDatabaseSync } from 'expo-sqlite';

import type { AnalyzeResult, ScanType } from '@/features/analyze/types';
import { dupKeys, hashDistance, packKeys, SAME_IMAGE_MAX_DISTANCE } from '@/features/duplicates/dupKey';

export type ScanStatus = 'pending' | 'processing' | 'done' | 'failed';

export type Scan = {
  id: string;
  createdAt: number;
  status: ScanStatus;
  attempts: number;
  nextTryAt: number;
  error: string | null;
  /** Technical reason shown in small print, so problems can be reported. */
  errorDetail: string | null;
  imageUri: string;
  type: ScanType | null;
  title: string | null;
  favorite: boolean;
  result: AnalyzeResult | null;
  imageHash: string | null;
  /** The last action that wrote somewhere and can be undone, e.g. a calendar event id. */
  action: { kind: 'calendar' | 'contact'; ref: string; at: number } | null;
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
  error_detail: string | null;
  image_hash: string | null;
  dup_keys: string | null;
  action_kind: 'calendar' | 'contact' | null;
  action_ref: string | null;
  action_at: number | null;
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

// Migrations: columns added after the first release. Each runs once.
const columns = new Set(db.getAllSync<{ name: string }>('PRAGMA table_info(scans)').map((c) => c.name));
for (const [name, type] of [
  ['image_hash', 'TEXT'],
  ['error_detail', 'TEXT'],
  ['dup_keys', 'TEXT'],
  ['action_kind', 'TEXT'],
  ['action_ref', 'TEXT'],
  ['action_at', 'INTEGER'],
] as const) {
  if (!columns.has(name)) db.execSync(`ALTER TABLE scans ADD COLUMN ${name} ${type}`);
}

const toScan = (r: Row): Scan => ({
  id: r.id,
  createdAt: r.created_at,
  status: r.status,
  attempts: r.attempts,
  nextTryAt: r.next_try_at,
  error: r.error,
  errorDetail: r.error_detail,
  imageUri: r.image_uri,
  type: r.type,
  title: r.title,
  favorite: r.favorite === 1,
  result: r.result_json ? (JSON.parse(r.result_json) as AnalyzeResult) : null,
  imageHash: r.image_hash,
  action: r.action_kind && r.action_ref ? { kind: r.action_kind, ref: r.action_ref, at: r.action_at ?? 0 } : null,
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

export type ListFilter = { type?: ScanType; query?: string; favoritesOnly?: boolean; sinceMs?: number; limit?: number };

export function listScans(filter: ListFilter = {}): Scan[] {
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (filter.favoritesOnly) where.push('favorite = 1');
  if (filter.type) {
    where.push('type = ?');
    args.push(filter.type);
  }
  if (filter.sinceMs) {
    where.push('created_at >= ?');
    args.push(filter.sinceMs);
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

export function saveResult(id: string, result: AnalyzeResult, imageHash: string | null = null) {
  db.runSync(
    "UPDATE scans SET status = 'done', error = NULL, type = ?, title = ?, result_json = ?, image_hash = ?, dup_keys = ? WHERE id = ?",
    [result.type, result.title, JSON.stringify(result), imageHash, packKeys(dupKeys(result)), id],
  );
  changed();
}

/**
 * Finds an earlier scan of the same thing: a near-identical photo (perceptual hash),
 * or the same event / phone / email / link / address / receipt.
 */
export function findDuplicate(scan: Scan): { scan: Scan; reason: 'photo' | 'details' } | null {
  if (scan.status !== 'done') return null;
  const others = db.getAllSync<Row>("SELECT * FROM scans WHERE status = 'done' AND id != ? AND created_at < ? ORDER BY created_at DESC LIMIT 500", [
    scan.id,
    scan.createdAt,
  ]);
  if (scan.imageHash) {
    const photo = others.find((o) => o.image_hash && hashDistance(o.image_hash, scan.imageHash!) <= SAME_IMAGE_MAX_DISTANCE);
    if (photo) return { scan: toScan(photo), reason: 'photo' };
  }
  const keys = scan.result ? dupKeys(scan.result) : [];
  if (keys.length) {
    const match = others.find((o) => o.dup_keys && keys.some((k) => o.dup_keys!.includes(`|${k}|`)));
    if (match) return { scan: toScan(match), reason: 'details' };
  }
  return null;
}

/** Remembers an action that can be undone (or clears it with null). */
export function setAction(id: string, action: { kind: 'calendar' | 'contact'; ref: string } | null) {
  db.runSync('UPDATE scans SET action_kind = ?, action_ref = ?, action_at = ? WHERE id = ?', [
    action?.kind ?? null,
    action?.ref ?? null,
    action ? Date.now() : null,
    id,
  ]);
  changed();
}

/** Puts the scan back in the queue with a later retry time, or marks it failed for good. */
export function markRetry(id: string, error: string, retryAt: number | null, detail: string | null = null) {
  if (retryAt === null) {
    db.runSync("UPDATE scans SET status = 'failed', error = ?, error_detail = ?, attempts = attempts + 1 WHERE id = ?", [error, detail, id]);
  } else {
    db.runSync("UPDATE scans SET status = 'pending', error = ?, error_detail = ?, attempts = attempts + 1, next_try_at = ? WHERE id = ?", [
      error,
      detail,
      retryAt,
      id,
    ]);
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
  db.runSync('UPDATE scans SET title = ?, result_json = ?, dup_keys = ? WHERE id = ?', [
    result.title,
    JSON.stringify(result),
    packKeys(dupKeys(result)),
    id,
  ]);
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
