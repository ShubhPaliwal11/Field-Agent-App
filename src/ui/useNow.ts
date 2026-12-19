import { useEffect, useState } from 'react';

/** Current time, refreshed every `intervalMs`. Drives retry countdowns and "today". */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function formatWait(ms: number): string {
  if (ms <= 1_000) return 'any moment';
  const seconds = Math.ceil(ms / 1_000);
  if (seconds < 60) return `in ${seconds}s`;
  return `in ${Math.ceil(seconds / 60)} min`;
}
