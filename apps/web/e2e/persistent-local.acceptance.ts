import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { navigateSeller } from "./helpers";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const python = join(root, "apps/api/.venv/Scripts/python.exe");
const origin = "http://127.0.0.1:4318";
const email = `acceptance-${Date.now()}@qadam.local`;
const password = randomUUID() + "-local";
const dataHome =
  process.env.QADAM_ACCEPTANCE_HOME ||
  join(process.env.LOCALAPPDATA!, "QadamX-local");
test.describe.configure({ mode: "serial" });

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
  await page
    .getByRole("button", { name: "+ Новый клиент", exact: true })
    .click();
  const form = page.getByRole("dialog", { name: "Новый клиент" });
  await form.getByLabel("Имя", { exact: true }).fill("QA Асқар");
  await form
    .getByRole("button", { name: "Создать клиента", exact: true })
    .click();
  await expect(form).not.toBeVisible();
  await navigateSeller(page, "sale");
  const command = "Асқарға 3000 теңгеге тауар саттым, 1000 төледі";
  await page.getByLabel("Текст для AI", { exact: true }).fill(command);
  const draftPromise = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/drafts"),
  );
  await page
    .getByRole("button", { name: "Подготовить черновик", exact: true })
    .click();
  expect((await draftPromise).status()).toBe(200);
  await expect(page.getByRole("blockquote")).toHaveText(command);
  await expect(page.getByLabel("Описание", { exact: true })).toHaveValue(
    "тауар",
  );
  await expect(
    page.getByLabel("Сумма продажи, ₸", { exact: true }),
  ).toHaveValue("3000");
  await expect(page.getByLabel("Получено, ₸", { exact: true })).toHaveValue(
    "1000",
  );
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
c=json.loads((Path(os.environ.get('QADAM_ACCEPTANCE_HOME',str(Path(os.environ['LOCALAPPDATA'])/'QadamX-local')))/'runtime.json').read_text())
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
  await page.goto("/seller");
  for (const [index, value] of ["4 200 ₸", "2 200 ₸", "2 000 ₸"].entries()) {
    await expect(page.locator(".cabinet-metrics dd").nth(index)).toHaveText(
      value,
    );
  }
  await page.getByRole("button", { name: /Спросите Qadam/ }).click();
  const assistantDialog = page.getByRole("dialog", { name: "Спросите Qadam" });
  await assistantDialog
    .getByLabel("Ваш вопрос")
    .fill("Сколько продал сегодня?");
  await assistantDialog
    .getByRole("button", { name: "Спросить", exact: true })
    .click();
  await expect(
    assistantDialog.getByText(/Продажи сегодня — 4 200 ₸/),
  ).toBeVisible();
  await expect(assistantDialog.getByText("По данным сервера")).toBeVisible();
  await assistantDialog
    .getByRole("button", { name: "Закрыть", exact: true })
    .first()
    .click();
  const assistant = await request.post(
    `${origin}/api/v1/businesses/${business.id}/assistant`,
    {
      headers,
      data: { question: "Как дела?", locale: "ru", days: 7, ai: false },
    },
  );
  expect(assistant.status()).toBe(200);
  expect((await assistant.json()).source).toBe("facts");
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
  for (const days of [30, 7]) {
    await page
      .getByRole("button", { name: `${days} дней`, exact: true })
      .click();
    const analytics = await (
      await request.get(
        `${origin}/api/v1/businesses/${business.id}/analytics?days=${days}`,
        { headers },
      )
    ).json();
    await expect(page.locator(".analytics-daily-bars button")).toHaveCount(
      days,
    );
    for (const [index, value] of ["4 200 ₸", "2 200 ₸", "2 000 ₸"].entries()) {
      await expect(page.locator(".analytics-kpi-value").nth(index)).toHaveText(
        value,
      );
    }
    expect(analytics.cards).toMatchObject({
      sales_minor: 420000,
      receipts_minor: 220000,
      outstanding_minor: 200000,
      sales_count: 2,
    });
    expect(analytics.daily).toHaveLength(days);
    expect(
      analytics.daily.reduce(
        (sum: number, day: { sales_minor: number }) => sum + day.sales_minor,
        0,
      ),
    ).toBe(420000);
    await expect(
      page.getByRole("button", { name: `${days} дней`, exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    for (const day of [analytics.period_to]) {
      const label = new Intl.DateTimeFormat("ru", {
        day: "numeric",
        month: "long",
        timeZone: "Asia/Almaty",
      }).format(new Date(`${day}T12:00:00Z`));
      await expect(page.locator(".analytics-period-label")).toContainText(
        label,
      );
    }
  }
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
  const extraction = await unavailable;
  expect(extraction.status()).toBe(200);
  expect(await extraction.json()).toMatchObject({
    kind: "sale",
    customer_query: "Асқар",
    total_minor: 500000,
    received_minor: 200000,
  });
  await expect(
    page.getByLabel("Сумма продажи, ₸", { exact: true }),
  ).toHaveValue("5000");
  await expect(page.getByLabel("Получено, ₸", { exact: true })).toHaveValue(
    "2000",
  );
  await expect(
    page.getByRole("button", { name: "Заполнить вручную", exact: true }),
  ).toBeEnabled();
  expect(errors).toEqual([]);
  // Local convenience record, protected by the runtime directory ACL; never Git.
  writeFileSync(
    join(dataHome, "acceptance-account.local"),
    JSON.stringify({ email, password, business: business.id }, null, 2),
  );
});

test("local Whisper public audio: actual model to browser draft, no automatic money", async ({
  page,
  request,
}, testInfo) => {
  test.skip(
    process.env.QADAM_LOCAL_ACCEPTANCE !== "1",
    "Explicit owned runtime required",
  );
  const account = JSON.parse(
    readFileSync(join(dataHome, "acceptance-account.local"), "utf8"),
  );
  await page.goto("/login");
  await page
    .getByLabel("Электронная почта", { exact: true })
    .fill(account.email);
  await page.getByLabel("Пароль", { exact: true }).fill(account.password);
  const auth = page.waitForResponse((r) =>
    r.url().includes("/auth/v1/token?grant_type=password"),
  );
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  const headers = {
    Authorization: `Bearer ${(await (await auth).json()).access_token}`,
  };
  await expect(page.locator(".app-shell")).toBeVisible();
  await navigateSeller(page, "sale");
  await expect(page.getByText(/Локально: Whisper/)).toBeVisible();
  const sample = join(
    process.env.LOCALAPPDATA!,
    "QadamX-local/models/jfk-public-sample.wav",
  );
  await page.locator('input[type="file"]').setInputFiles(sample);
  await page.getByLabel("Язык записи", { exact: true }).selectOption("auto");
  const response = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/drafts"),
  );
  const started = performance.now();
  await page
    .getByRole("button", { name: "Подготовить черновик", exact: true })
    .click();
  const result = await response;
  expect(result.status()).toBe(200);
  const draft = await result.json();
  expect(draft.transcript.toLowerCase()).toContain("country");
  expect(draft).toMatchObject({
    kind: "unknown",
    total_minor: null,
    received_minor: null,
    customer_query: null,
  });
  await expect(page.getByText(draft.transcript, { exact: true })).toBeVisible();
  await expect(page.getByLabel("Тип операции", { exact: true })).toHaveValue(
    "",
  );
  await page.getByLabel("Тип операции", { exact: true }).selectOption("sale");
  await expect(
    page.getByLabel("Сумма продажи, ₸", { exact: true }),
  ).toHaveValue("");
  await expect(page.getByLabel("Получено, ₸", { exact: true })).toHaveValue("");
  const summary = await (
    await request.get(
      `${origin}/api/v1/businesses/${account.business}/summary`,
      { headers },
    )
  ).json();
  expect(summary).toMatchObject({
    sales_minor: 420000,
    receipts_minor: 220000,
    outstanding_minor: 200000,
  });
  const capabilities = await page.evaluate(() => ({
    secureContext: isSecureContext,
    mediaRecorder: typeof MediaRecorder !== "undefined",
    microphoneApi: !!navigator.mediaDevices?.getUserMedia,
  }));
  expect(capabilities).toEqual({
    secureContext: true,
    mediaRecorder: true,
    microphoneApi: true,
  });
  writeFileSync(
    testInfo.outputPath("local-asr.json"),
    JSON.stringify(
      {
        sample: "public whisper.cpp JFK English file; NOT physical microphone",
        elapsedSeconds: (performance.now() - started) / 1000,
        capabilities,
        paidRequests: 0,
      },
      null,
      2,
    ),
  );
  await page.screenshot({
    path: testInfo.outputPath("local-whisper-draft.png"),
    fullPage: true,
  });
});
