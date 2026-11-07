import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { navigateSeller } from "./helpers";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const python = join(root, "apps/api/.venv/Scripts/python.exe");
const origin = "http://127.0.0.1:4318";
const email = `acceptance-${Date.now()}@qadam.local`;
const password = randomUUID() + "-local";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  const response = page.waitForResponse((r) =>
    r.url().includes("/auth/v1/token?grant_type=password"),
  );
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  const result = await response;
  expect(result.status()).toBe(200);
  return (await result.json()).access_token as string;
}
async function saved(page: Page) {
  await expect(
    page.getByText("Запись сохранена сервером", { exact: true }),
  ).toBeVisible();
}
async function totals(page: Page) {
  await navigateSeller(page, "summary");
  for (const [index, value] of ["4 200 ₸", "2 200 ₸", "2 000 ₸"].entries()) {
    await expect(page.locator(".ledger-stats strong").nth(index)).toHaveText(
      value,
    );
  }
}

test("persistent local owner: UI financial lifecycle, SQL, tenant isolation, full restart", async ({
  page,
  request,
}, testInfo) => {
  test.skip(
    process.env.QADAM_LOCAL_ACCEPTANCE !== "1",
    "Explicit owned-runtime acceptance required",
  );
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // No request interception, fake media or AI providers. Normal Chrome networking.
  await page.goto("/local");
  await expect(
    page.getByText("QadamX · LOCAL DEVELOPMENT", { exact: true }),
  ).toBeVisible();
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByLabel("Повторите пароль", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Создать локальный аккаунт", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Аккаунт сохранён");
  let token = await login(page);
  await expect(
    page.getByRole("heading", { name: "У вас пока нет торговых точек" }),
  ).toBeVisible();
  await page
    .getByLabel("Название магазина", { exact: true })
    .fill("QA LOCAL · проверка сохранения");
  const created = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      new URL(r.url()).pathname === "/api/v1/businesses",
  );
  await page
    .getByRole("button", { name: "Создать магазин", exact: true })
    .click();
  const business = await (await created).json();
  await expect(page.locator(".app-shell")).toBeVisible();
  await navigateSeller(page, "customers");
  await page.getByRole("button", { name: /Новый клиент/ }).click();
  const form = page.getByRole("dialog", { name: "Новый клиент" });
  await form.getByLabel("Имя", { exact: true }).fill("QA Асқар");
  await form
    .getByRole("button", { name: "Создать клиента", exact: true })
    .click();
  await expect(form).not.toBeVisible();
  await navigateSeller(page, "sale");
  await page
    .getByRole("button", { name: "Заполнить вручную", exact: true })
    .click();
  await page
    .getByLabel("Описание", { exact: true })
    .fill("Локальная проверка · учебный товар");
  await page.getByLabel("Сумма продажи, ₸", { exact: true }).fill("3000");
  await page.getByLabel("Получено, ₸", { exact: true }).fill("1000");
  await page
    .getByRole("button", { name: "Выбрать клиента", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /QA Асқар/ })
    .click();
  const salePromise = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/operations"),
  );
  await page
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click({ clickCount: 2 });
  const saleHttp = await salePromise;
  const sale = await saleHttp.json();
  await saved(page);
  expect(sale.sale_balance_minor).toBe(200000);
  const replay = await request.post(saleHttp.url(), {
    headers: {
      Authorization: `Bearer ${token}`,
      "Idempotency-Key": saleHttp.request().headers()["idempotency-key"],
    },
    data: saleHttp.request().postDataJSON(),
  });
  expect((await replay.json()).operation.id).toBe(sale.operation.id);
  await navigateSeller(page, "debts");
  await expect(page.locator(".debt-total")).toContainText("2 000 ₸");
  await page.getByRole("link", { name: "Принять оплату", exact: true }).click();
  await page.getByLabel("Доплата, ₸", { exact: true }).fill("500");
  await page
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click();
  await saved(page);
  await navigateSeller(page, "debts");
  await expect(page.locator(".debt-total")).toContainText("1 500 ₸");
  await navigateSeller(page, "history");
  await expect(page.locator(".history-row")).toHaveCount(2);
  await page
    .locator(".history-row")
    .first()
    .getByRole("button", { name: "Исправить запись", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator(".history-row")).toHaveCount(3);
  await navigateSeller(page, "debts");
  await expect(page.locator(".debt-total")).toContainText("2 000 ₸");
  await navigateSeller(page, "sale");
  await page
    .getByRole("button", { name: "Заполнить вручную", exact: true })
    .click();
  await page
    .getByLabel("Описание", { exact: true })
    .fill("Полная оплата · учебный товар");
  await page.getByLabel("Сумма продажи, ₸", { exact: true }).fill("1200");
  await page.getByLabel("Получено, ₸", { exact: true }).fill("1200");
  await page
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click();
  await saved(page);
  await totals(page);
  await page.reload();
  await totals(page);
  await page.screenshot({
    path: testInfo.outputPath("persistent-financial-desktop.png"),
    fullPage: true,
  });

  await navigateSeller(page, "customers");
  await page
    .getByRole("button", { name: "Редактировать клиента", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Редактировать клиента",
    exact: true,
  });
  await editor.getByLabel("Имя", { exact: true }).fill("QA Асқар · исправлено");
  await editor
    .getByRole("button", { name: "Сохранить изменения", exact: true })
    .click();
  await expect(editor).not.toBeVisible();
  await expect(
    page.getByRole("heading", { name: "QA Асқар · исправлено", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(
    (
      await request.get(`${origin}/api/v1/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
    ).status(),
  ).toBe(401);
  token = await login(page);
  await totals(page);

  // Stop/restart via the same scripts the user will run. No reset or reseed.
  execFileSync(python, ["scripts/local_runtime.py", "stop"], {
    cwd: root,
    timeout: 90000,
  });
  execFileSync(python, ["scripts/local_runtime.py", "start", "--no-browser"], {
    cwd: root,
    timeout: 360000,
  });
  await page.reload();
  await totals(page); // Saved browser session + JWT key + SQL all survived restart.
  const headers = { Authorization: `Bearer ${token}` };
  const apiSummary = await (
    await request.get(`${origin}/api/v1/businesses/${business.id}/summary`, {
      headers,
    })
  ).json();
  expect(apiSummary).toMatchObject({
    sales_minor: 420000,
    receipts_minor: 220000,
    outstanding_minor: 200000,
  });
  const sql = JSON.parse(
    execFileSync(
      python,
      [
        "-c",
        `
import json,os,sys
from pathlib import Path
from sqlalchemy import create_engine,text
c=json.loads((Path(os.environ['LOCALAPPDATA'])/'QadamX-local/runtime.json').read_text())
with create_engine(c['database_url']).connect() as db:
 r=db.execute(text('SELECT count(*),sum(sales_delta_minor),sum(receipts_delta_minor) FROM qadam.operations WHERE business_id=CAST(:id AS uuid)'),{'id':sys.argv[1]}).one()
 print(json.dumps([int(v) for v in r]))
`,
        business.id,
      ],
      { cwd: join(root, "apps/api"), encoding: "utf8" },
    ),
  );
  expect(sql).toEqual([4, 420000, 220000]);
  const other = await request.post(`${origin}/auth/v1/signup`, {
    data: { email: `other-${randomUUID()}@qadam.local`, password },
  });
  const foreignHeaders = {
    Authorization: `Bearer ${(await other.json()).access_token}`,
  };
  for (const path of [
    "summary",
    "customers",
    "debts",
    "operations",
    "catalog",
    "analytics?days=30",
    "research/debt-risk",
  ]) {
    expect(
      (
        await request.get(
          `${origin}/api/v1/businesses/${business.id}/${path}`,
          { headers: foreignHeaders },
        )
      ).status(),
    ).toBe(404);
  }
  await navigateSeller(page, "analytics");
  await expect(
    page.getByRole("heading", { name: /Аналитика/ }).first(),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("persistent-analytics.png"),
    fullPage: true,
  });
  await page.goto("/seller/research");
  await expect(page.getByText(/Недостаточно/).first()).toBeVisible();
  for (const horizon of [7, 30]) {
    await page
      .getByLabel("Горизонт прогноза", { exact: true })
      .selectOption(String(horizon));
    const forecast = await (
      await request.get(
        `${origin}/api/v1/businesses/${business.id}/research/forecast?horizon=${horizon}`,
        { headers },
      )
    ).json();
    expect(forecast).toMatchObject({
      status: "insufficient_data",
      horizon,
      evaluation: null,
    });
    expect(forecast.forecast).toEqual([]);
    await expect(page.getByText(/Недостаточно/).first()).toBeVisible();
  }
  const risk = await (
    await request.get(
      `${origin}/api/v1/businesses/${business.id}/research/debt-risk`,
      { headers },
    )
  ).json();
  expect(risk).toMatchObject({
    method: "rules-v1",
    overdue_status: "unknown_no_due_dates",
  });
  expect(risk.items[0].balance_minor).toBe(200000);
  await page
    .getByLabel("Что улучшить первым? (обязательно, до 500 символов)", {
      exact: true,
    })
    .fill("QA synthetic acceptance — exclude from research participants");
  await page
    .getByLabel(
      "Согласен на описанную обработку ответа для исследования (версия v1).",
      { exact: true },
    )
    .check();
  const feedbackResponse = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" && r.url().endsWith("/research/feedback"),
  );
  await page
    .getByRole("button", { name: "Отправить отзыв", exact: true })
    .click();
  expect((await feedbackResponse).status()).toBe(201);
  await expect(page.getByText(/Ответ сохранён сервером/).first()).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("persistent-research.png"),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await totals(page);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("persistent-financial-mobile.png"),
    fullPage: true,
  });
  await navigateSeller(page, "sale");
  await page
    .getByLabel("Текст для AI", { exact: true })
    .fill("Асқарға 5000 теңгеге саттым, 2000 төледі");
  const unavailable = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().includes("/drafts"),
  );
  await page
    .getByRole("button", { name: "Подготовить черновик", exact: true })
    .click();
  expect((await unavailable).status()).toBe(503);
  await expect(
    page.getByRole("button", { name: "Заполнить вручную", exact: true }),
  ).toBeEnabled();
  expect(errors).toEqual([]);
  // Local convenience record, protected by the runtime directory ACL; never Git.
  writeFileSync(
    join(process.env.LOCALAPPDATA!, "QadamX-local/acceptance-account.local"),
    JSON.stringify({ email, password, business: business.id }, null, 2),
  );
});
