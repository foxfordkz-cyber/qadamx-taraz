import { expect, test } from "@playwright/test";

// No page.route: real browser CORS preflight must reach the local issuer.
test("ordinary browser login works without request interception", async ({
  page,
}, testInfo) => {
  await page.goto("/login");
  await page
    .getByLabel("Электронная почта", { exact: true })
    .fill("a@research.example.test");
  await page.getByLabel("Пароль", { exact: true }).fill("synthetic-local-only");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page.locator(".app-shell")).toBeVisible();
  await expect(page.locator(".cabinet-metrics")).toBeVisible();
  await page.reload();
  await expect(page.locator(".cabinet-metrics")).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("login-fixed.png") });
});
