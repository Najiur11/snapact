// Offline queue: every scan is saved first, then analysed. If there is no internet, the AI is busy
// or the request fails, the scan waits and is retried with growing gaps (smart retry).
// The queue runs while the app is open: on start, when the connection comes back, when the app
// returns to the foreground, and once a minute. It never claims to analyse photos offline.
import NetInfo from '@react-native-community/netinfo';
import { File } from 'expo-file-system';
import { AppState } from 'react-native';

import { duePending, getScan, markProcessing, markRetry, resetStuckProcessing, saveResult } from '@/db/scans';
import { AnalyzeError, analyzeImage } from '@/features/analyze/api';
import { nextRetryDelay } from './retry';

export type ProcessOutcome = 'done' | 'queued' | 'failed';

const inFlight = new Set<string>();

export async function isOnline(): Promise<boolean> {
  const s = await NetInfo.fetch();
  return Boolean(s.isConnected) && s.isInternetReachable !== false;
}

/** Analyses one saved scan now. Safe to call twice: the second call is ignored. */
export async function processScan(id: string): Promise<ProcessOutcome> {
  if (inFlight.has(id)) return 'queued';
  const scan = getScan(id);
  if (!scan) return 'failed';
  inFlight.add(id);
  markProcessing(id);
  try {
    const base64 = await new File(scan.imageUri).base64();
    const { result, imageHash } = await analyzeImage(base64);
    saveResult(id, result, imageHash);
    return 'done';
  } catch (e) {
    const kind = e instanceof AnalyzeError ? e.kind : 'failed';
    // A non-AnalyzeError is a bug inside the app (file, database…): keep its message for the screen.
    const detail = e instanceof AnalyzeError ? (e.detail ?? null) : `app: ${e instanceof Error ? e.message : String(e)}`.slice(0, 300);
    if (!(e instanceof AnalyzeError)) console.error('processScan failed', e);
    const delay = nextRetryDelay(kind, scan.attempts + 1, e instanceof AnalyzeError ? e.retryAfterSec : undefined);
    markRetry(id, kind, delay === null ? null : Date.now() + delay, detail);
    return delay === null ? 'failed' : 'queued';
  } finally {
    inFlight.delete(id);
  }
}

let running = false;

export async function runQueue(): Promise<void> {
  if (running) return;
  running = true;
  try {
    if (!(await isOnline())) return;
    for (const scan of duePending()) {
      const outcome = await processScan(scan.id);
      // Stop early if we just went offline or the AI is busy; the rest wait for the next run.
      const err = getScan(scan.id)?.error;
      if (outcome === 'queued' && (err === 'network' || err === 'busy')) break;
    }
  } finally {
    running = false;
  }
}

/** Starts the background queue. Returns a function that stops it. */
export function startQueue(): () => void {
  resetStuckProcessing();
  void runQueue();
  const unsubscribeNet = NetInfo.addEventListener((s) => {
    if (s.isConnected && s.isInternetReachable !== false) void runQueue();
  });
  const appSub = AppState.addEventListener('change', (state) => {
    if (state === 'active') void runQueue();
  });
  const timer = setInterval(() => void runQueue(), 60_000);
  return () => {
    unsubscribeNet();
    appSub.remove();
    clearInterval(timer);
  };
}
