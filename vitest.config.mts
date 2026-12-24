/**
 * vitest.config.mts: the timetable tests. The page tests (tests/pages) belong to Playwright.
 */

import { defineConfig } from "vitest/config"

export default defineConfig({ test: { include: ["lib/**/*.test.ts", "tests/metro/**/*.test.ts"] } })
