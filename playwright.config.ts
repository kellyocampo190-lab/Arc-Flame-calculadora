import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: process.env.ARC_TEST_BASE_URL ?? "http://localhost:3000",
    channel: process.env.ARC_BROWSER_CHANNEL || undefined,
    viewport: { width: 1280, height: 850 },
  },
});
