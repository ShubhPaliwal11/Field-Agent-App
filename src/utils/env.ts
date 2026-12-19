/**
 * Read a number from a build-time setting (EXPO_PUBLIC_*), falling back when it
 * is missing, not a number, or outside [min, max].
 */
export function readNumber(raw: string | undefined, fallback: number, range: { min: number; max: number }): number {
  if (raw === undefined || raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < range.min || value > range.max) return fallback;
  return value;
}
