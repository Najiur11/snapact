// Simple per-device limit. Serverless instances do not share memory, so this is best effort:
// it stops one phone from hammering a warm instance. For a strict global limit, add a store
// such as Upstash Redis later.
const PER_MINUTE = 8;
const PER_DAY = 100;
const hits = new Map<string, number[]>();

export function checkRateLimit(deviceId: string, now = Date.now()): { ok: true } | { ok: false; retryAfterSec: number } {
  const day = 24 * 60 * 60 * 1000;
  const list = (hits.get(deviceId) ?? []).filter((t) => now - t < day);
  const lastMinute = list.filter((t) => now - t < 60_000);
  if (lastMinute.length >= PER_MINUTE) {
    return { ok: false, retryAfterSec: Math.ceil((60_000 - (now - lastMinute[0])) / 1000) };
  }
  if (list.length >= PER_DAY) {
    return { ok: false, retryAfterSec: Math.ceil((day - (now - list[0])) / 1000) };
  }
  list.push(now);
  hits.set(deviceId, list);
  return { ok: true };
}

export function resetRateLimit() {
  hits.clear();
}
