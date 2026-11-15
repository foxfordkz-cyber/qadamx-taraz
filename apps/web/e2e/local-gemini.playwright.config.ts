import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  testMatch: "local-gemini.acceptance.ts",
  workers: 1,
  retries: 0,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:4318",
    channel: "chrome",
    viewport: { width: 1366, height: 900 },
    screenshot: "only-on-failure",
    trace: "off",
  },
});
