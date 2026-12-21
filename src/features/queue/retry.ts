import type { AnalyzeErrorKind } from '@/features/analyze/api';

export const MAX_ATTEMPTS = 6;

/**
 * How long to wait before retrying, in ms; null means give up (the user can still retry by hand).
 * - offline: retry as soon as the connection returns (0; the queue checks connectivity first)
 * - busy (quota): wait what the server asked, at least 30 s
 * - timeout / server error: 30 s, 1 min, 2 min, 4 min, 8 min, then stop
 * - server not configured: stop at once
 */
export function nextRetryDelay(kind: AnalyzeErrorKind, attempt: number, retryAfterSec?: number): number | null {
  if (kind === 'not_configured') return null;
  if (kind === 'network') return 0;
  if (attempt >= MAX_ATTEMPTS) return null;
  if (kind === 'busy') return Math.max(30, retryAfterSec ?? 60) * 1000;
  return 30_000 * 2 ** (attempt - 1);
}
