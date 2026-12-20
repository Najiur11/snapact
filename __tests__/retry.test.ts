import { MAX_ATTEMPTS, nextRetryDelay } from '@/features/queue/retry';

describe('nextRetryDelay', () => {
  it('waits for the connection when offline', () => expect(nextRetryDelay('network', 3)).toBe(0));
  it('backs off on server errors: 30 s, 1 min, 2 min…', () => {
    expect(nextRetryDelay('failed', 1)).toBe(30_000);
    expect(nextRetryDelay('failed', 2)).toBe(60_000);
    expect(nextRetryDelay('timeout', 3)).toBe(120_000);
  });
  it('respects the server retry-after when busy', () => expect(nextRetryDelay('busy', 1, 90)).toBe(90_000));
  it('gives up after the last attempt or when not configured', () => {
    expect(nextRetryDelay('failed', MAX_ATTEMPTS)).toBeNull();
    expect(nextRetryDelay('not_configured', 1)).toBeNull();
  });
});
