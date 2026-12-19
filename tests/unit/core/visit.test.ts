import { describe, expect, it } from 'vitest';

import type { VisitProof } from '../../../src/core/domain/proof';
import { normalizeVisit, OUTCOME_OPTIONS, OUTCOMES, validateDraft } from '../../../src/core/domain/visit';

const proof: VisitProof = {
  photoUri: 'file:///photo.jpg',
  photoTakenAt: '2026-12-19T09:00:00.000Z',
  location: { latitude: 1, longitude: 2, accuracyM: 10, capturedAt: '2026-12-19T09:00:00.000Z', mocked: false },
};

describe('validateDraft', () => {
  const ok = { shopName: 'Sharma General Store', outcome: 'order_placed' as const, note: '', proof };

  it('accepts a shop name, an outcome and a photo; the note is optional', () => {
    expect(validateDraft(ok)).toBeNull();
  });

  it('asks for a shop name first, ignoring whitespace-only names', () => {
    expect(validateDraft({ ...ok, shopName: '   ' })).toBe('Enter the shop name.');
    expect(validateDraft({ ...ok, shopName: '', outcome: null })).toBe('Enter the shop name.');
  });

  it('asks for an outcome', () => {
    expect(validateDraft({ ...ok, outcome: null })).toBe('Pick an outcome.');
  });

  it('asks for the shop photo last', () => {
    expect(validateDraft({ ...ok, proof: null })).toMatch(/^Take a photo of the shop front/);
  });
});

describe('normalizeVisit', () => {
  it('lets visits saved before photos were required still load, with no location', () => {
    const old = { id: 'v1', shopName: 'Old Shop', outcome: 'order_placed' as const, note: '', photoUri: null,
      createdAt: '2026-12-18T09:00:00.000Z', syncedAt: '2026-12-18T09:00:01.000Z', failedAttempts: 0,
      lastError: null, nextAttemptAt: null };

    expect(normalizeVisit(old)).toEqual({ ...old, photoTakenAt: null, location: null });
  });
});

describe('OUTCOME_OPTIONS', () => {
  it('offers every outcome once, with a label, in order', () => {
    expect(OUTCOME_OPTIONS.map((o) => o.value)).toEqual([...OUTCOMES]);
    expect(OUTCOME_OPTIONS.every((o) => o.label.length > 0)).toBe(true);
  });
});
