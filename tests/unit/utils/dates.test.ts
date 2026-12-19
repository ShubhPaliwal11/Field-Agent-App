import { describe, expect, it } from 'vitest';

import { formatDayAndTime, formatDayHeading, formatTime, isSameLocalDay } from '../../../src/utils/dates';

// vitest.config.ts pins TZ=UTC, so local time equals UTC here.

describe('isSameLocalDay', () => {
  it('is true for two times on the same day', () => {
    expect(isSameLocalDay(new Date(2026, 11, 19, 0, 0), new Date(2026, 11, 19, 23, 59))).toBe(true);
  });

  it('is false across midnight, even one minute apart', () => {
    expect(isSameLocalDay(new Date(2026, 11, 18, 23, 59), new Date(2026, 11, 19, 0, 0))).toBe(false);
  });

  it('is false for the same day of a different month or year', () => {
    expect(isSameLocalDay(new Date(2026, 10, 19), new Date(2026, 11, 19))).toBe(false);
    expect(isSameLocalDay(new Date(2025, 11, 19), new Date(2026, 11, 19))).toBe(false);
  });
});

describe('formatting', () => {
  it('formats a clock time with hours and minutes', () => {
    expect(formatTime('2026-12-19T09:05:00.000Z', 'en-GB')).toBe('09:05');
  });

  it('formats day and time for older visits', () => {
    const text = formatDayAndTime('2026-12-18T16:05:00.000Z', 'en-GB');
    expect(text).toContain('18 Dec');
    expect(text).toContain('16:05');
  });

  it('formats the day heading with weekday, day and month', () => {
    const text = formatDayHeading(new Date('2026-12-19T09:00:00.000Z'), 'en-GB');
    expect(text).toContain('Saturday');
    expect(text).toContain('19');
    expect(text).toContain('December');
  });
});
