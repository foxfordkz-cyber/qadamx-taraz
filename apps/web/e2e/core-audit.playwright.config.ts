import { defineConfig } from "@playwright/test";
import { fileURLToPath } from "node:url";
import base from "./staging.playwright.config";

const artifact = (path: string) =>
  fileURLToPath(
    new URL(`../../../tmp/core-audit/browser/${path}`, import.meta.url),
  );
process.env.QADAM_QA_EVIDENCE_DIR = artifact("screenshots");
const servers = Array.isArray(base.webServer) ? base.webServer : [];
export default defineConfig({
  ...base,
  testMatch: [...(base.testMatch as string[]), "core-audit.acceptance.ts"],
  outputDir: artifact("test-results"),
  reporter: [["list"], ["junit", { outputFile: artifact("results.xml") }]],
  webServer: [
    {
      ...servers[0],
      timeout: 180000,
      command: servers[0].command!.replace(
        "stage13_browser_server.py",
        "core_audit_browser_server.py",
      ),
    },
    { ...servers[1], timeout: 180000 },
  ],
});
