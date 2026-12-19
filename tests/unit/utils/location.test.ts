import { describe, expect, it } from 'vitest';

import type { VisitLocation } from '../../../src/core/domain/proof';
import { describeLocation, formatAccuracy, formatCoordinates } from '../../../src/utils/location';

const at = (accuracyM: number | null): VisitLocation => ({
  latitude: 19.0760123,
  longitude: 72.8777456,
  accuracyM,
  capturedAt: '2026-12-19T09:00:00.000Z',
  mocked: false,
});

describe('formatCoordinates', () => {
  it('rounds to 5 decimal places (about 1 m)', () => {
    expect(formatCoordinates(19.0760123, 72.8777456)).toBe('19.07601, 72.87775');
    expect(formatCoordinates(-33.8688, 151.2093)).toBe('-33.86880, 151.20930');
  });
});

describe('formatAccuracy', () => {
  it('shows whole metres, or says when the phone gave none', () => {
    expect(formatAccuracy(12.4)).toBe('±12 m');
    expect(formatAccuracy(0)).toBe('±0 m');
    expect(formatAccuracy(null)).toBe('accuracy unknown');
  });
});

describe('describeLocation', () => {
  it('shows a good fix plainly', () => {
    expect(describeLocation(at(12))).toEqual({ text: '📍 19.07601, 72.87775 · ±12 m', tone: 'good', hint: null });
  });

  it('flags a weak fix and tells the agent what to do', () => {
    const text = describeLocation(at(250));
    expect(text.text).toBe('📍 19.07601, 72.87775 · ±250 m · low accuracy');
    expect(text.tone).toBe('warning');
    expect(text.hint).toMatch(/Step outside and retake/);
  });

  it('says so for older visits with no location', () => {
    expect(describeLocation(null)).toEqual({ text: 'No location recorded', tone: 'neutral', hint: null });
  });
});
