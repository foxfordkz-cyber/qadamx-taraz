import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdir } from "node:fs/promises";
import { ru } from "../src/shared/i18n/ru";
import { kk } from "../src/shared/i18n/kk";
import { navigateSeller } from "./helpers";

const api = process.env.QADAM_QA_API_ORIGIN!;
const evidence = process.env.QADAM_QA_EVIDENCE_DIR!;
const apiDir = fileURLToPath(new URL("../../api", import.meta.url));
function sql() {
  return JSON.parse(
    execFileSync(
      `${apiDir}/.venv/${process.platform === "win32" ? "Scripts/python.exe" : "bin/python"}`,
      ["tests/diploma_browser_server.py", "--verify"],
      {
        cwd: apiDir,
        env: { ...process.env, PYTHONPATH: "." },
        encoding: "utf8",
      },
    ),
  );
}
test.beforeEach(async ({ page }) => {
  await mkdir(evidence, { recursive: true });
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
});

for (const [locale, t] of [
  ["ru", ru],
  ["kk", kk],
] as const) {
  test(`login error distinction and manual health retry ${locale}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    await page
      .getByRole("button", { name: locale === "ru" ? "RU" : "KZ", exact: true })
      .click();
    await page
      .getByLabel(t.email, { exact: true })
      .fill("a@research.example.test");
    await page
      .getByLabel(t.password, { exact: true })
      .fill("synthetic-local-only");
    const tokenPattern = "**/auth/v1/token?grant_type=password";
    await page.route(tokenPattern, (route) =>
      route.fulfill({
        status: 400,
        headers: {
          "x-supabase-api-version": "2024-01-01",
          "access-control-expose-headers": "x-supabase-api-version",
        },
        contentType: "application/json",
        body: JSON.stringify({
          code: "invalid_credentials",
          msg: "Invalid login credentials",
        }),
      }),
    );
    await page.getByRole("button", { name: t.login, exact: true }).click();
    await expect(
      page.getByText(t.authBadCredentials, { exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel(t.password, { exact: true })).toHaveValue(
      "synthetic-local-only",
    );
    await page.screenshot({
      path: `${evidence}/auth-invalid-${locale}-390.png`,
      fullPage: true,
    });
    await page.unroute(tokenPattern);
    // Transport fault only; the application and its Supabase SDK remain real.
    await page.route(tokenPattern, (route) => route.abort("connectionfailed"));
    await page.getByRole("button", { name: t.login, exact: true }).click();
    await expect(page.getByText(t.authConnection, { exact: true })).toBeVisible(
      { timeout: 15000 },
    );
    await page.unroute(tokenPattern);
    await page.route("**/api/v1/health", (route) =>
      route.fulfill({ status: 503, body: "unavailable" }),
    );
    await page
      .getByRole("button", { name: t.authHealthCheck, exact: true })
      .click();
    await expect(
      page.getByText(t.authHealthDown, { exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `${evidence}/auth-api-down-${locale}-390.png`,
      fullPage: true,
    });
    await page.unroute("**/api/v1/health");
    await page
      .getByRole("button", { name: t.authHealthCheck, exact: true })
      .click();
    await expect(page.getByText(t.authHealthOk, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: t.login, exact: true }).click();
    await expect(page.locator(".app-shell")).toBeVisible();
  });
}

test("three requested phrases: offline provider, grounded UI, no SQL write before confirmation", async ({
  page,
  request,
}) => {
  const info = await (await request.get(`${api}/__qa/info`)).json();
  await page.goto("/login");
  await page
    .getByLabel(ru.email, { exact: true })
    .fill("a@research.example.test");
  await page
    .getByLabel(ru.password, { exact: true })
    .fill("synthetic-local-only");
  await page.getByRole("button", { name: ru.login, exact: true }).click();
  await expect(page.locator(".app-shell")).toBeVisible();
  await page.getByLabel("Торговая точка").selectOption(info.empty);
  const before = sql().all_business_ledger_sha256;
  const cases = [
    ["Асқарға 5000 теңгеге саттым, 2000 берді", "5000", "2000", "Асқар"],
    ["Асан взял товар на 7000, оплатил 3000", "7000", "3000", "Асан"],
    ["Маратқа 4500-ге бердім, 1500 оплатил", "4500", "1500", "Марат"],
  ];
  for (const [phrase, total, paid, customer] of cases) {
    await navigateSeller(page, "sale");
    await page.getByLabel("Текст для AI", { exact: true }).fill(phrase);
    const response = page.waitForResponse(
      (r) => r.request().method() === "POST" && r.url().endsWith("/drafts"),
    );
    await page
      .getByRole("button", { name: "Подготовить черновик", exact: true })
      .click();
    const result = await (await response).json();
    expect(result.customer_query).toBe(customer);
    expect(result.kind).toBe("sale");
    await expect(
      page.getByLabel("Сумма продажи, ₸", { exact: true }),
    ).toHaveValue(total);
    await expect(page.getByLabel("Получено, ₸", { exact: true })).toHaveValue(
      paid,
    );
    expect(sql().all_business_ledger_sha256).toBe(before);
    await page.screenshot({
      path: `${evidence}/audit-extraction-${customer}.png`,
      fullPage: true,
    });
    await navigateSeller(page, "");
  }
});
