import { describe, expect, it } from 'vitest';

import { readNumber } from '../../../src/utils/env';

const range = { min: 0, max: 1 };

describe('readNumber', () => {
  it('uses the fallback when the setting is missing or blank', () => {
    expect(readNumber(undefined, 0.25, range)).toBe(0.25);
    expect(readNumber('', 0.25, range)).toBe(0.25);
    expect(readNumber('   ', 0.25, range)).toBe(0.25);
  });

  it('reads a valid number, including zero', () => {
    expect(readNumber('0', 0.25, range)).toBe(0);
    expect(readNumber('0.5', 0.25, range)).toBe(0.5);
    expect(readNumber('1', 0.25, range)).toBe(1);
  });

  it('ignores values that are not numbers or are out of range', () => {
    expect(readNumber('abc', 0.25, range)).toBe(0.25);
    expect(readNumber('NaN', 0.25, range)).toBe(0.25);
    expect(readNumber('Infinity', 0.25, range)).toBe(0.25);
    expect(readNumber('-0.1', 0.25, range)).toBe(0.25);
    expect(readNumber('1.5', 0.25, range)).toBe(0.25);
  });
});
