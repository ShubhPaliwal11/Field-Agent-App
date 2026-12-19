import { useEffect, useState } from 'react';

/** Current time, refreshed every `intervalMs`. Drives retry countdowns and "today". */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    // Refresh straight away too: when the interval drops from 30s to 1s, a
    // countdown shouldn't start from a clock reading up to 30s old.
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, intervalMs);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [intervalMs]);
  return now;
}
