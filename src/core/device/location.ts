import * as Location from 'expo-location';

import { withTimeout } from '../../utils/async';
import { fromDeviceFix, type LocationCapture } from '../domain/proof';

const FIX_TIMEOUT_MS = 20_000;

/**
 * expo-location's web build asks the browser with maximumAge: Infinity, which
 * happily returns any cached position, however old. Ask for a fresh one. (Android
 * requests a fresh fix already; the option is ignored there.) Found by Playwright.
 */
const FRESH_FIX_ONLY = { maximumAge: 0 } as Partial<Location.LocationOptions>;

export async function ensureLocationAccess(): Promise<string | null> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    return 'Location access is needed to verify the visit. Allow it for this app in settings, then retake.';
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    return 'Turn on location (GPS) to verify the visit, then retake the photo.';
  }
  return null;
}

/** A fresh, high-accuracy fix (not the last known position, which could be from anywhere). */
export async function getCurrentLocation(): Promise<LocationCapture> {
  try {
    const fix = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High, ...FRESH_FIX_ONLY }),
      FIX_TIMEOUT_MS,
    );
    return { kind: 'ok', location: fromDeviceFix(fix) };
  } catch {
    return { kind: 'error', message: "Couldn't get a GPS fix. Step outside the shop and retake the photo." };
  }
}
