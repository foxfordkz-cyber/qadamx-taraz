import { defineConfig } from "@playwright/test";

// Opt-in real local runtime acceptance. Creates a NEW isolated QA account/shop.
// Stops/restarts only START_QADAM's owned runtime; never select in normal CI.
export default defineConfig({
  testDir: ".",
  testMatch: "persistent-local.acceptance.ts",
  workers: 1,
  retries: 0,
  timeout: 600_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: "http://127.0.0.1:4318",
    channel: "chrome",
    viewport: { width: 1366, height: 900 },
    screenshot: "only-on-failure",
    trace: "off", // No tokens/passwords in traces.
  },
});
