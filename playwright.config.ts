/**
 * playwright.config.ts: page tests (tests/pages) in a real Chrome, against the production
 * build. Run with: npm run test:pages
 *
 * It uses the Chrome that is already installed, so nothing else is downloaded.
 */

import { defineConfig } from "@playwright/test"

const PORT = 3210

export default defineConfig({
  testDir: "tests/pages",
  timeout: 30_000,
  expect: { timeout: 10_000 }, // the first pages open in four new browsers at once
  fullyParallel: true,
  workers: process.env.CI ? 2 : 4,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    channel: "chrome",
    timezoneId: "Asia/Kolkata",
    locale: "en-IN",
    serviceWorkers: "block", // every test starts without a kept copy; one in metro.spec.ts turns it on
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/icon.svg`,
    reuseExistingServer: false,
    timeout: 30_000,
  },
})
