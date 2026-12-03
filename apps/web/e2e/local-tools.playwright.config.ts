import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: ".",
  testMatch: "local-tools.acceptance.ts",
  workers: 1,
  retries: 0,
  timeout: 150_000,
  expect: { timeout: 20_000 },
  use: {
    actionTimeout: 20_000,
    baseURL: "http://127.0.0.1:4318",
    channel: "chrome",
    viewport: { width: 1366, height: 900 },
    screenshot: "only-on-failure",
    trace: "off",
  },
});
