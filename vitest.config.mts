import { defineConfig } from 'vitest/config';

// Unit tests only: core logic and utils, which have no React Native imports.
// The whole app is tested end to end by Playwright (see playwright.config.ts).
export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    // Fixed time zone so date formatting and "same day" checks give the same answer on every machine.
    env: { TZ: 'UTC' },
  },
});
