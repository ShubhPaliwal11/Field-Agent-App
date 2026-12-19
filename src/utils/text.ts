/** "1 visit", "3 visits", "2 tries". */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

/** Human wait until the next retry: "in 12s", "in 3 min", or "any moment" once it is due. */
export function formatWait(ms: number): string {
  if (ms <= 1_000) return 'any moment';
  const seconds = Math.ceil(ms / 1_000);
  if (seconds < 60) return `in ${seconds}s`;
  return `in ${Math.ceil(seconds / 60)} min`;
}
