import { describe, expect, it, vi } from 'vitest';

import {
  captureProof,
  fromDeviceFix,
  isLowAccuracy,
  MAX_PROOF_AGE_MS,
  proofProblem,
  type LocationCapture,
  type PhotoCapture,
  type VisitProof,
} from '../../../src/core/domain/proof';

const T = Date.parse('2026-12-19T09:00:00.000Z');
const iso = (ms: number) => new Date(ms).toISOString();

function proofAt(takenAt: number, overrides: Partial<VisitProof['location']> = {}): VisitProof {
  return {
    photoUri: 'file:///photo.jpg',
    photoTakenAt: iso(takenAt),
    location: { latitude: 19.076, longitude: 72.8777, accuracyM: 12, capturedAt: iso(takenAt), mocked: false, ...overrides },
  };
}

describe('proofProblem', () => {
  it('accepts a fresh photo with a genuine location', () => {
    expect(proofProblem(proofAt(T), T + 30_000)).toBeNull();
  });

  it('requires a photo', () => {
    expect(proofProblem(null, T)).toMatch(/^Take a photo of the shop front/);
  });

  it('rejects a location the phone says is mocked (fake GPS app)', () => {
    expect(proofProblem(proofAt(T, { mocked: true }), T)).toMatch(/^Fake GPS detected/);
  });

  it('rejects a photo more than 10 minutes old at save time, and accepts one just inside the limit', () => {
    expect(proofProblem(proofAt(T), T + MAX_PROOF_AGE_MS)).toBeNull();
    expect(proofProblem(proofAt(T), T + MAX_PROOF_AGE_MS + 1)).toMatch(/more than 10 minutes old/);
  });

  it("rejects a photo time ahead of the phone's clock (clock wound back after the photo)", () => {
    expect(proofProblem(proofAt(T + 5 * 60_000), T)).toMatch(/ahead of the phone's clock/);
  });

  it('rejects a GPS fix much older than the photo (a stale cached position)', () => {
    const stale = proofAt(T, { capturedAt: iso(T - 3 * 60_000) });
    expect(proofProblem(stale, T)).toMatch(/location was out of date/);
    expect(proofProblem(proofAt(T, { capturedAt: iso(T - 60_000) }), T)).toBeNull();
  });
});

describe('isLowAccuracy', () => {
  it('flags fixes worse than 100 m, or with no accuracy given', () => {
    expect(isLowAccuracy({ accuracyM: 100 })).toBe(false);
    expect(isLowAccuracy({ accuracyM: 101 })).toBe(true);
    expect(isLowAccuracy({ accuracyM: null })).toBe(true);
  });
});

describe('fromDeviceFix', () => {
  it('keeps the coordinates, accuracy, time and mock flag', () => {
    expect(
      fromDeviceFix({ coords: { latitude: 19.1, longitude: 72.9, accuracy: 7.5 }, timestamp: T, mocked: true }),
    ).toEqual({ latitude: 19.1, longitude: 72.9, accuracyM: 7.5, capturedAt: iso(T), mocked: true });
  });

  it('treats a missing mock flag (web, older devices) as not mocked', () => {
    expect(fromDeviceFix({ coords: { latitude: 1, longitude: 2, accuracy: null }, timestamp: T }).mocked).toBe(false);
  });
});

describe('captureProof', () => {
  const genuine: LocationCapture = {
    kind: 'ok',
    location: { latitude: 19.076, longitude: 72.8777, accuracyM: 9, capturedAt: iso(T + 2_000), mocked: false },
  };

  function deps(overrides: Partial<Parameters<typeof captureProof>[0]> = {}) {
    return {
      ensureLocationAccess: vi.fn(async () => null as string | null),
      takePhoto: vi.fn(async (): Promise<PhotoCapture> => ({ kind: 'picked', uri: 'file:///cache/shot.jpg' })),
      getLocation: vi.fn(async () => genuine),
      now: () => T + 1_000,
      ...overrides,
    };
  }

  it('takes the photo, then a GPS fix, and returns both as proof', async () => {
    const takePhoto = vi.fn(async (): Promise<PhotoCapture> => ({ kind: 'picked', uri: 'file:///cache/shot.jpg' }));
    const getLocation = vi.fn(async () => genuine);
    const result = await captureProof({ ...deps(), takePhoto, getLocation });

    expect(result).toEqual({
      kind: 'captured',
      proof: { photoUri: 'file:///cache/shot.jpg', photoTakenAt: iso(T + 1_000), location: genuine.location },
    });
    expect(takePhoto).toHaveBeenCalledBefore(getLocation);
  });

  it("doesn't open the camera if location access is refused", async () => {
    const d = deps({ ensureLocationAccess: vi.fn(async () => 'Location access is needed') });

    expect(await captureProof(d)).toEqual({ kind: 'error', message: 'Location access is needed' });
    expect(d.takePhoto).not.toHaveBeenCalled();
  });

  it('does nothing more if the agent backs out of the camera', async () => {
    const d = deps({ takePhoto: vi.fn(async (): Promise<PhotoCapture> => ({ kind: 'canceled' })) });

    expect(await captureProof(d)).toEqual({ kind: 'canceled' });
    expect(d.getLocation).not.toHaveBeenCalled();
  });

  it('passes on a GPS failure', async () => {
    const d = deps({ getLocation: vi.fn(async (): Promise<LocationCapture> => ({ kind: 'error', message: 'No fix' })) });

    expect(await captureProof(d)).toEqual({ kind: 'error', message: 'No fix' });
  });

  it('rejects the photo when the GPS fix is mocked', async () => {
    const mocked: LocationCapture = { kind: 'ok', location: { ...genuine.location, mocked: true } };
    const result = await captureProof(deps({ getLocation: vi.fn(async () => mocked) }));

    expect(result.kind).toBe('error');
    expect(result.kind === 'error' && result.message).toMatch(/^Fake GPS detected/);
  });
});
