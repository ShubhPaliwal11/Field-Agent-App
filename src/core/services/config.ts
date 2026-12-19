import { readNumber } from '../../utils/env';

/**
 * Fake server behaviour, adjustable at build time. The Playwright build sets
 * EXPO_PUBLIC_FAKE_FAILURE_RATE=0 so its results don't depend on chance.
 * (Expo inlines EXPO_PUBLIC_* values, so they must be read as written here.)
 */
export const fakeServerConfig = {
  failureRate: readNumber(process.env.EXPO_PUBLIC_FAKE_FAILURE_RATE, 0.25, { min: 0, max: 1 }),
  latencyMs: {
    min: readNumber(process.env.EXPO_PUBLIC_FAKE_LATENCY_MIN_MS, 300, { min: 0, max: 60_000 }),
    max: readNumber(process.env.EXPO_PUBLIC_FAKE_LATENCY_MAX_MS, 1_200, { min: 0, max: 60_000 }),
  },
};
