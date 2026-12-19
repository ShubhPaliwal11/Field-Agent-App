import { defineConfig, devices } from '@playwright/test';

const PORT = 8090;

/**
 * End-to-end tests run the whole app (screens, sync engine, storage, fake
 * server) as its web build in a phone-sized Chromium. The build turns off the
 * fake server's random failures so every failure in a test is one it caused.
 */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  expect: { timeout: 8_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    ...devices['Pixel 7'],
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  webServer: {
    // --clear so the EXPO_PUBLIC_* values below are always baked into a fresh bundle.
    command: `npx expo export --platform web --clear && npx expo serve --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      ...(process.env as Record<string, string>),
      EXPO_PUBLIC_FAKE_FAILURE_RATE: '0',
      EXPO_PUBLIC_FAKE_LATENCY_MIN_MS: '300',
      EXPO_PUBLIC_FAKE_LATENCY_MAX_MS: '600',
    },
  },
});
