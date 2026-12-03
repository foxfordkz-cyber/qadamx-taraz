import { defineConfig } from "@playwright/test";
import local from "./local-tools.playwright.config";
export default defineConfig({
  ...local,
  testMatch: "coursework.acceptance.ts",
});
