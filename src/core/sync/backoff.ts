export const FIRST_RETRY_MS = 5_000;
export const MAX_RETRY_MS = 5 * 60_000;

/**
 * Delay before the next automatic retry after `failedAttempts` failures:
 * 5s, 10s, 20s, 40s ... capped at 5 minutes. There is no attempt limit:
 * a field visit is never given up on, it just waits longer between tries.
 *
 * ±20% jitter keeps a fleet of phones that lost signal together from all
 * retrying at the same instant. Tests pass random = () => 0.5 for no jitter.
 */
export function retryDelayMs(failedAttempts: number, random: () => number = Math.random): number {
  const exponent = Math.max(0, failedAttempts - 1);
  const base = Math.min(FIRST_RETRY_MS * 2 ** exponent, MAX_RETRY_MS);
  const jitter = 0.8 + 0.4 * random();
  return Math.round(base * jitter);
}
