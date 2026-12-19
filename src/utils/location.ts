import { isLowAccuracy, type VisitLocation } from '../core/domain/proof';
import type { Tone } from './syncMessages';

export function formatCoordinates(latitude: number, longitude: number): string {
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export function formatAccuracy(accuracyM: number | null): string {
  return accuracyM === null ? 'accuracy unknown' : `±${Math.round(accuracyM)} m`;
}

export type LocationText = { text: string; tone: Tone; hint: string | null };

/** The location line on a visit card and in the form. */
export function describeLocation(location: VisitLocation | null): LocationText {
  if (!location) {
    // Visits logged before photos with location were required.
    return { text: 'No location recorded', tone: 'neutral', hint: null };
  }
  const where = `📍 ${formatCoordinates(location.latitude, location.longitude)} · ${formatAccuracy(location.accuracyM)}`;
  if (isLowAccuracy(location)) {
    return {
      text: `${where} · low accuracy`,
      tone: 'warning',
      hint: 'Weak GPS fix. You can save, and the office will see it is approximate. Step outside and retake for a better fix.',
    };
  }
  return { text: where, tone: 'good', hint: null };
}
