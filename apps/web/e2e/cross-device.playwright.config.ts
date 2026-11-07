import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
import base from "./core-audit.playwright.config";

const artifact = (path: string) =>
  fileURLToPath(
    new URL(`../../../tmp/cross-device/browser/${path}`, import.meta.url),
  );
process.env.QADAM_QA_API_ORIGIN = "http://127.0.0.1:8334";
process.env.QADAM_QA_EVIDENCE_DIR = artifact("screenshots");
const servers = Array.isArray(base.webServer) ? base.webServer : [];
export default defineConfig({
  ...base,
  testMatch: ["cross-device.acceptance.ts", "local-auth.acceptance.ts"],
  outputDir: artifact("test-results"),
  reporter: [["list"], ["junit", { outputFile: artifact("results.xml") }]],
  use: {
    ...base.use,
    baseURL: "http://127.0.0.1:4314",
    screenshot: "only-on-failure",
  },
  webServer: [
    {
      ...servers[0],
      command: servers[0].command!.replace(
        "core_audit_browser_server.py",
        "cross_device_browser_server.py",
      ),
      url: "http://127.0.0.1:8334/__qa/info",
      env: {
        ...servers[0].env,
        QA_STAGING_API_PORT: "8334",
        QA_STAGING_WEB_PORT: "4314",
      },
    },
    {
      ...servers[1],
      command: "npm run dev -- --port 4314 --strictPort",
      url: "http://127.0.0.1:4314",
      env: {
        ...servers[1].env,
        VITE_API_BASE_URL: "http://127.0.0.1:8334/api/v1",
        VITE_SUPABASE_URL: "http://127.0.0.1:8334",
      },
    },
  ],
});
