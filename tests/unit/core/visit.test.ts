import { describe, expect, it } from 'vitest';

import { OUTCOME_OPTIONS, OUTCOMES, validateDraft } from '../../../src/core/domain/visit';

describe('validateDraft', () => {
  const ok = { shopName: 'Sharma General Store', outcome: 'order_placed' as const, note: '' };

  it('accepts a shop name and an outcome; the note is optional', () => {
    expect(validateDraft(ok)).toBeNull();
  });

  it('asks for a shop name first, ignoring whitespace-only names', () => {
    expect(validateDraft({ ...ok, shopName: '   ' })).toBe('Enter the shop name.');
    expect(validateDraft({ ...ok, shopName: '', outcome: null })).toBe('Enter the shop name.');
  });

  it('asks for an outcome', () => {
    expect(validateDraft({ ...ok, outcome: null })).toBe('Pick an outcome.');
  });
});

describe('OUTCOME_OPTIONS', () => {
  it('offers every outcome once, with a label, in order', () => {
    expect(OUTCOME_OPTIONS.map((o) => o.value)).toEqual([...OUTCOMES]);
    expect(OUTCOME_OPTIONS.every((o) => o.label.length > 0)).toBe(true);
  });
});
