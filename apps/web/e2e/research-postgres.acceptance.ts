import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { mkdir } from "node:fs/promises";
import { navigateSeller } from "./helpers";

const origin = "http://127.0.0.1:8316";
const apiDir = fileURLToPath(new URL("../../api", import.meta.url));
const evidence = fileURLToPath(
  new URL("../../../docs/diploma-evidence/screenshots", import.meta.url),
);
function sqlEvidence() {
  const python = `${apiDir}/${process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python"}`;
  return JSON.parse(
    execFileSync(python, ["tests/research_browser_server.py", "--verify"], {
      cwd: apiDir,
      env: { ...process.env, PYTHONPATH: "." },
      encoding: "utf8",
    }),
  );
}
async function login(page: Page, account = "a") {
  await page.goto("/login");
  await page
    .getByLabel("Электронная почта", { exact: true })
    .fill(`${account}@research.example.test`);
  await page.getByLabel("Пароль", { exact: true }).fill("synthetic-local-only");
  const received = page.waitForResponse(
    `${origin}/auth/v1/token?grant_type=password`,
  );
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  const token = (await (await received).json()).access_token as string;
  // Cold Vite compilation and real /me verification precede seller rendering.
  await expect(page.locator(".app-shell")).toBeVisible({ timeout: 15000 });
  return token; // Ephemeral test JWT, never logged or written to artifacts.
}
test.beforeEach(async ({ page }) => {
  await page.route("**/*", (route) => {
    const host = new URL(route.request().url()).hostname;
    return host === "127.0.0.1" ? route.continue() : route.abort();
  });
});

test("SQL → signed owner → real API → 7/30 UI, loading/error/retry and empty business", async ({
  page,
  request,
}) => {
  const info = await (await request.get(`${origin}/__qa/info`)).json();
  const before = sqlEvidence();
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page);
  await page.getByLabel("Торговая точка").selectOption(info.business);
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/research/forecast?**", async (route) => {
    await gate;
    await route.continue();
  });
  const result7 = page.waitForResponse((r) =>
    r.url().includes("/research/forecast?horizon=7"),
  );
  await navigateSeller(page, "research");
  await expect(page.locator("#forecast .spinner")).toBeVisible();
  release();
  const seven = await (await result7).json();
  expect(seven.provenance).toBe("demo_business_ledger");
  expect(seven.observed_days).toBe(179);
  expect(
    seven.history.reduce(
      (sum: number, row: { sales_minor: number }) => sum + row.sales_minor,
      0,
    ),
  ).toBe(before.ledger.sales - 100000);
  expect(seven.evaluation.train_to < seven.evaluation.validation_from).toBe(
    true,
  );
  expect(seven.evaluation.validation_to < seven.evaluation.test_from).toBe(
    true,
  );
  expect(seven.forecast).toHaveLength(7);
  await expect(page.locator(".research-chart")).toBeVisible();
  await expect(page.locator("#forecast")).toContainText(
    seven.evaluation.test_from,
  );
  await page.unroute("**/research/forecast?**");
  const result30 = page.waitForResponse((r) =>
    r.url().includes("/research/forecast?horizon=30"),
  );
  await page.getByLabel("Горизонт прогноза").selectOption("30");
  const thirty = await (await result30).json();
  expect(thirty.forecast).toHaveLength(30);
  expect(thirty.evaluation.test_observations).toBe(30);
  await expect(page.locator("#forecast")).toContainText(
    thirty.evaluation.test_to,
  );
  await expect(page.locator("#risk")).toContainText("400 ₸");
  await expect(page.locator("#risk")).toContainText("70/100");
  await mkdir(evidence, { recursive: true });
  await page.screenshot({
    path: `${evidence}/postgres-research-ru.png`,
    fullPage: true,
  });
  await page.getByRole("link", { name: "Проверить открытые продажи" }).click();
  await expect(page).toHaveURL(
    new RegExp(`/seller/debts\\?customer_id=${info.customer}`),
  );
  await expect(page.locator(".debt-total")).toContainText("400 ₸");
  await navigateSeller(page, "research");
  await page.route("**/research/forecast?**", (route) =>
    route.abort("connectionfailed"),
  );
  await page.getByLabel("Горизонт прогноза").selectOption("30");
  await expect(page.locator("#forecast .error-state")).toBeVisible();
  await expect(page.locator(".research-chart")).toHaveCount(0);
  await page.unroute("**/research/forecast?**");
  await page
    .locator("#forecast")
    .getByRole("button", { name: /Повторить/ })
    .click();
  await expect(page.locator(".research-chart")).toBeVisible();
  await page.getByLabel("Торговая точка").selectOption(info.empty);
  await expect(page.locator("#forecast")).toContainText("0 полных дней");
  await expect(page.locator("#risk")).toContainText("Нет открытых долгов");
  await expect(page.locator(".research-chart")).toHaveCount(0);
  await expect(page.getByText("MAE, ₸", { exact: true })).toHaveCount(0);
  expect(sqlEvidence().ledger).toEqual(before.ledger);
  expect(errors).toEqual([]);
});

test("retained feedback API replays once and remains private after removal of collection UI", async ({
  page,
  request,
}) => {
  const info = await (await request.get(`${origin}/__qa/info`)).json();
  const before = sqlEvidence();
  const token = await login(page);
  await page.getByLabel("Торговая точка").selectOption(info.business);
  await navigateSeller(page, "research");
  await expect(page.locator("#risk")).toBeVisible();
  await expect(page.locator("#feedback")).toHaveCount(0);
  const url = `${origin}/api/v1/businesses/${info.business}/research/feedback`;
  const headers = { Authorization: `Bearer ${token}` };
  const data = {
    client_request_id: crypto.randomUUID(),
    language: "ru",
    consent: true,
    consent_version: "v1",
    features_used: [],
    sales_debt_clarity: null,
    forecast_usefulness: null,
    risk_clarity: null,
    improve_first: "Synthetic API regression",
  };
  const first = await request.post(url, { headers, data });
  expect(first.status()).toBe(201);
  const receipt = await first.json();
  const repeated = await request.post(url, { headers, data });
  expect(repeated.ok()).toBe(true);
  expect((await repeated.json()).id).toBe(receipt.id);
  expect(
    (
      await request.post(url, {
        headers,
        data: { ...data, improve_first: "changed" },
      })
    ).status(),
  ).toBe(409);
  const after = sqlEvidence();
  expect(after.feedback).toHaveLength(before.feedback.length + 1);
  expect(
    after.feedback.find((row: { id: string }) => row.id === receipt.id)
      ?.consent,
  ).toBe(true);
  expect(after.ledger).toEqual(before.ledger);
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  const other = await login(page, "b");
  expect(
    (
      await request.get(url, { headers: { Authorization: `Bearer ${other}` } })
    ).status(),
  ).toBe(404);
});

test("real verifier rejects absent/tampered tokens and foreign businesses; consent is enforced server-side", async ({
  page,
  request,
}) => {
  const info = await (await request.get(`${origin}/__qa/info`)).json();
  const token = await login(page);
  const prefix = `${origin}/api/v1/businesses/${info.business}/research`;
  for (const resource of [
    "forecast?horizon=7",
    "forecast?horizon=30",
    "debt-risk",
    "feedback",
  ]) {
    expect((await request.get(`${prefix}/${resource}`)).status()).toBe(401);
    expect(
      (
        await request.get(`${prefix}/${resource}`, {
          headers: { Authorization: `Bearer ${token}invalid` },
        })
      ).status(),
    ).toBe(401);
    expect(
      (
        await request.get(
          `${origin}/api/v1/businesses/${info.other}/research/${resource}`,
          { headers: { Authorization: `Bearer ${token}` } },
        )
      ).status(),
    ).toBe(404);
  }
  const rejected = await request.post(`${prefix}/feedback`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      client_request_id: "60000000-0000-4000-8000-000000000001",
      language: "ru",
      consent: false,
      consent_version: "v1",
      features_used: [],
      improve_first: "Synthetic validation check",
    },
  });
  expect(rejected.status()).toBe(422);
  expect(rejected.headers()["cache-control"]).toBe("no-store");
});
