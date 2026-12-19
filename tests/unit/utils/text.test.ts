import { describe, expect, it } from 'vitest';

import { formatWait, pluralize } from '../../../src/utils/text';

describe('pluralize', () => {
  it('uses the singular only for exactly one', () => {
    expect(pluralize(1, 'visit')).toBe('1 visit');
    expect(pluralize(0, 'visit')).toBe('0 visits');
    expect(pluralize(3, 'visit')).toBe('3 visits');
  });

  it('accepts an irregular plural', () => {
    expect(pluralize(1, 'try', 'tries')).toBe('1 try');
    expect(pluralize(2, 'try', 'tries')).toBe('2 tries');
  });
});

describe('formatWait', () => {
  it('says "any moment" once the retry is due or overdue', () => {
    expect(formatWait(0)).toBe('any moment');
    expect(formatWait(-5_000)).toBe('any moment');
    expect(formatWait(1_000)).toBe('any moment');
  });

  it('counts whole seconds up to a minute, rounding up', () => {
    expect(formatWait(1_001)).toBe('in 2s');
    expect(formatWait(5_000)).toBe('in 5s');
    expect(formatWait(59_000)).toBe('in 59s');
  });

  it('switches to minutes from 60 seconds, rounding up', () => {
    expect(formatWait(60_000)).toBe('in 1 min');
    expect(formatWait(61_000)).toBe('in 2 min');
    expect(formatWait(5 * 60_000)).toBe('in 5 min');
  });
});
