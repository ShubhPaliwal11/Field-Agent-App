// Proof of visit: a photo taken in the app's camera, plus the phone's GPS
// position at that moment. Stored as plain facts; the rules below judge them.

export type VisitLocation = {
  latitude: number;
  longitude: number;
  /** Radius in metres the phone is confident about; null if it didn't say. */
  accuracyM: number | null;
  /** When the phone took the GPS fix (ISO). */
  capturedAt: string;
  /** The phone reports the position came from a mock provider or spoofing tool. */
  mocked: boolean;
};

export type VisitProof = {
  photoUri: string;
  /** When the camera returned the photo (ISO). */
  photoTakenAt: string;
  location: VisitLocation;
};

/** A photo older than this at save time must be retaken. */
export const MAX_PROOF_AGE_MS = 10 * 60_000;
/** A GPS fix taken this long before the photo is a stale cached position. */
export const MAX_FIX_LAG_MS = 2 * 60_000;
/** Worse than this is saved but flagged as low accuracy. */
export const LOW_ACCURACY_M = 100;

/**
 * Why this proof can't be accepted, or null if it can. Checked when the photo
 * is taken and again when the visit is saved (the photo may have aged).
 */
export function proofProblem(proof: VisitProof | null, now: number): string | null {
  if (!proof) return 'Take a photo of the shop front. It records where you are, to verify the visit.';

  const { location } = proof;
  if (location.mocked) {
    return 'Fake GPS detected. Turn off any mock location app, then retake the photo.';
  }

  const takenAt = Date.parse(proof.photoTakenAt);
  if (takenAt - now > 60_000) {
    return "The photo's time is ahead of the phone's clock. Check the date and time, then retake it.";
  }
  if (now - takenAt > MAX_PROOF_AGE_MS) {
    return 'The photo is more than 10 minutes old. Retake it at the shop.';
  }
  if (takenAt - Date.parse(location.capturedAt) > MAX_FIX_LAG_MS) {
    return 'The location was out of date. Retake the photo to get a fresh GPS fix.';
  }
  return null;
}

export function isLowAccuracy(location: Pick<VisitLocation, 'accuracyM'>): boolean {
  return location.accuracyM === null || location.accuracyM > LOW_ACCURACY_M;
}

/** The fields of an expo-location fix that we keep. */
export type DeviceFix = {
  coords: { latitude: number; longitude: number; accuracy: number | null };
  timestamp: number;
  mocked?: boolean;
};

export function fromDeviceFix(fix: DeviceFix): VisitLocation {
  return {
    latitude: fix.coords.latitude,
    longitude: fix.coords.longitude,
    accuracyM: fix.coords.accuracy,
    capturedAt: new Date(fix.timestamp).toISOString(),
    mocked: fix.mocked === true,
  };
}

// ---- capturing proof: camera, then GPS, then the rules ----

export type PhotoCapture = { kind: 'picked'; uri: string } | { kind: 'canceled' } | { kind: 'error'; message: string };
export type LocationCapture = { kind: 'ok'; location: VisitLocation } | { kind: 'error'; message: string };
export type ProofCapture = { kind: 'captured'; proof: VisitProof } | { kind: 'canceled' } | { kind: 'error'; message: string };

type CaptureDeps = {
  /** Asks for location permission and checks GPS is on; returns a problem or null. */
  ensureLocationAccess: () => Promise<string | null>;
  takePhoto: () => Promise<PhotoCapture>;
  getLocation: () => Promise<LocationCapture>;
  now: () => number;
};

/**
 * Location access is checked before the camera opens, so the agent isn't asked
 * for a photo that can't be used. The GPS fix is taken straight after the shot.
 */
export async function captureProof(deps: CaptureDeps): Promise<ProofCapture> {
  const accessProblem = await deps.ensureLocationAccess();
  if (accessProblem) return { kind: 'error', message: accessProblem };

  const photo = await deps.takePhoto();
  if (photo.kind !== 'picked') return photo;
  const photoTakenAt = new Date(deps.now()).toISOString();

  const located = await deps.getLocation();
  if (located.kind === 'error') return located;

  const proof: VisitProof = { photoUri: photo.uri, photoTakenAt, location: located.location };
  const problem = proofProblem(proof, deps.now());
  return problem ? { kind: 'error', message: problem } : { kind: 'captured', proof };
}
