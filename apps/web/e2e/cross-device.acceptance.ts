import { expect, test, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { navigateSeller } from "./helpers";

// Actual Chromium UI + FastAPI + signature verification + isolated PostgreSQL.
// Synthetic local Auth issuer and offline AI are NOT live Supabase/provider tests.
const api = process.env.QADAM_QA_API_ORIGIN!;
const evidence = process.env.QADAM_QA_EVIDENCE_DIR!;
const apiDir = fileURLToPath(new URL("../../api", import.meta.url));
const password = "synthetic-local-only";

function sql(business: string) {
  return JSON.parse(
    execFileSync(
      `${apiDir}/.venv/${process.platform === "win32" ? "Scripts/python.exe" : "bin/python"}`,
      ["tests/cross_device_browser_server.py", "--verify", business],
      {
        cwd: apiDir,
        env: { ...process.env, PYTHONPATH: "." },
        encoding: "utf8",
      },
    ),
  );
}
async function loopbackOnly(page: Page) {
  await page.route("**/*", (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1"
      ? route.continue()
      : route.abort(),
  );
}
async function login(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  const response = page.waitForResponse(
    `${api}/auth/v1/token?grant_type=password`,
  );
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  const auth = await (await response).json();
  await expect(page.locator(".app-shell")).toBeVisible();
  return auth.access_token as string; // Ephemeral; never written to artifacts.
}
async function saved(page: Page) {
  await expect(
    page.getByText("Запись сохранена сервером", { exact: true }),
  ).toBeVisible();
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  ).toBe(true);
}
async function summary(page: Page) {
  await navigateSeller(page, "summary");
  for (const [index, amount] of ["4 200 ₸", "2 200 ₸", "2 000 ₸"].entries()) {
    await expect(page.locator(".ledger-stats strong").nth(index)).toHaveText(
      amount,
    );
  }
}

test.beforeAll(async () => {
  await mkdir(evidence, { recursive: true });
});
test.beforeEach(async ({ page }) => {
  await loopbackOnly(page);
});

test("new account → owner business → confirmed ledger → independent context and tenant isolation", async ({
  page,
  browser,
  request,
}, testInfo) => {
  test.setTimeout(240000);
  const email = "c@research.example.test";
  await page.goto("/register");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByLabel("Подтвердите пароль", { exact: true }).fill(password);
  const signupResponse = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      new URL(r.url()).pathname === "/auth/v1/signup",
  );
  await page
    .getByRole("button", { name: "Зарегистрироваться", exact: true })
    .click();
  const auth = await (await signupResponse).json();
  const headers = { Authorization: `Bearer ${auth.access_token}` };
  await expect(
    page.getByRole("heading", { name: "У вас пока нет торговых точек" }),
  ).toBeVisible();
  expect(
    await (await request.get(`${api}/api/v1/me`, { headers })).json(),
  ).toEqual({ id: auth.user.id, businesses: [] });
  await expect(page.locator(".app-shell")).toHaveCount(0);

  await page
    .getByLabel("Название магазина", { exact: true })
    .fill("QA Новый магазин · own account");
  const creation = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      new URL(r.url()).pathname === "/api/v1/businesses",
  );
  await page
    .getByRole("button", { name: "Создать магазин", exact: true })
    .click({ clickCount: 2 });
  const creationHttp = await creation;
  expect(creationHttp.status()).toBe(201);
  const business = await creationHttp.json();
  expect(business).toMatchObject({
    role: "owner",
    name: "QA Новый магазин · own account",
  });
  await expect(page.locator(".app-shell")).toBeVisible();
  await expect(page.getByLabel("Торговая точка", { exact: true })).toHaveValue(
    business.id,
  );
  const memberships = await (
    await request.get(`${api}/api/v1/me`, { headers })
  ).json();
  expect(memberships.businesses).toHaveLength(1);
  expect(memberships.businesses[0].id).toBe(business.id);
  expect(sql(business.id)).toMatchObject({
    sales: 0,
    receipts: 0,
    debt: 0,
    customers: 0,
    operations: [],
    members: [{ user_id: auth.user.id, role: "owner" }],
  });
  const key = creationHttp.request().headers()["idempotency-key"];
  expect(key).toBeTruthy();
  const replay = await request.post(creationHttp.url(), {
    headers: { ...headers, "Idempotency-Key": key },
    data: creationHttp.request().postDataJSON(),
  });
  expect(replay.status()).toBe(201);
  expect((await replay.json()).id).toBe(business.id);
  const lookup = await request.get(`${api}/api/v1/business-creation-result`, {
    headers: { ...headers, "Idempotency-Key": key },
  });
  expect(await lookup.json()).toMatchObject({
    status: "completed",
    business: { id: business.id },
  });

  const catalogResponse = page.waitForResponse(
    (response) =>
      response.request().method() === "GET" &&
      new URL(response.url()).pathname ===
        `/api/v1/businesses/${business.id}/catalog`,
  );
  await navigateSeller(page, "catalog");
  const catalogHttp = await catalogResponse;
  expect(catalogHttp.status()).toBe(200);
  expect(await catalogHttp.json()).toEqual({ id: business.id, catalog: [] });
  await expect(
    page.getByRole("heading", { name: "Здесь пока ничего нет", exact: true }),
  ).toBeVisible();
  // The owner's own catalog is editable now, so it is not labelled read-only.
  await expect(page.getByRole("status").getByText(/Показано: 0/)).toBeVisible();
  await expect(
    page.getByText("Просмотр каталога", { exact: true }),
  ).toHaveCount(0);

  await navigateSeller(page, "customers");
  await page
    .getByRole("button", { name: "+ Новый клиент", exact: true })
    .click();
  const form = page.getByRole("dialog", { name: "Новый клиент" });
  await form
    .getByLabel("Имя", { exact: true })
    .fill("QA Новый владелец клиент");
  await form
    .getByRole("button", { name: "Создать клиента", exact: true })
    .click();
  await expect(form).not.toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "QA Новый владелец клиент",
      exact: true,
    }),
  ).toBeVisible();
  await navigateSeller(page, "sale");
  await page
    .getByRole("button", { name: "Заполнить вручную", exact: true })
    .click();
  await page
    .getByLabel("Описание", { exact: true })
    .fill("Synthetic cross-device manual sale");
  await page.getByLabel("Сумма продажи, ₸", { exact: true }).fill("3000");
  await page.getByLabel("Получено, ₸", { exact: true }).fill("1000");
  await page
    .getByRole("button", { name: "Выбрать клиента", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /QA Новый владелец клиент/ })
    .click();
  const saleResponse = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/operations"),
  );
  await page
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click({ clickCount: 2 });
  const saleHttp = await saleResponse;
  const sale = await saleHttp.json();
  await saved(page);
  expect(sale.sale_balance_minor).toBe(200000);
  const saleReplay = await request.post(saleHttp.url(), {
    headers: {
      ...headers,
      "Idempotency-Key": saleHttp.request().headers()["idempotency-key"],
    },
    data: saleHttp.request().postDataJSON(),
  });
  expect((await saleReplay.json()).operation.id).toBe(sale.operation.id);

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

  await navigateSeller(page, "sale");
  await page
    .getByLabel("Текст для AI", { exact: true })
    .fill("Продажа 1200, оплатили сразу полностью");
  await page
    .getByRole("button", { name: "Подготовить черновик", exact: true })
    .click();
  await expect(
    page.getByLabel("Сумма продажи, ₸", { exact: true }),
  ).toHaveValue("1200");
  await expect(page.getByLabel("Получено, ₸", { exact: true })).toHaveValue(
    "1200",
  );
  const beforeConfirm = await (
    await request.get(`${api}/api/v1/businesses/${business.id}/summary`, {
      headers,
    })
  ).json();
  expect(beforeConfirm).toMatchObject({
    sales_minor: 300000,
    receipts_minor: 100000,
    outstanding_minor: 200000,
  });
  await page
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click();
  await saved(page);
  await summary(page);
  await page.reload();
  await summary(page);
  await page.screenshot({
    path: `${evidence}/new-owner-financial-checkpoint.png`,
    fullPage: true,
  });
  const checkpoint = sql(business.id);
  expect(checkpoint).toMatchObject({
    sales: 420000,
    receipts: 220000,
    debt: 200000,
    customers: 1,
  });
  expect(checkpoint.operations.map((o: { kind: string }) => o.kind)).toEqual([
    "sale",
    "repayment",
    "reversal",
    "sale",
  ]);
  const apiSummary = await (
    await request.get(`${api}/api/v1/businesses/${business.id}/summary`, {
      headers,
    })
  ).json();
  expect(apiSummary).toMatchObject({
    sales_minor: 420000,
    receipts_minor: 220000,
    outstanding_minor: 200000,
  });
  await navigateSeller(page, "customers");
  await page
    .getByRole("button", { name: "Редактировать клиента", exact: true })
    .click();
  const editor = page.getByRole("dialog", {
    name: "Редактировать клиента",
    exact: true,
  });
  await editor
    .getByLabel("Имя", { exact: true })
    .fill("QA Клиент после исправления имени");
  const editResponse = page.waitForResponse(
    (r) => r.request().method() === "PATCH" && r.url().includes("/customers/"),
  );
  await editor
    .getByRole("button", { name: "Сохранить изменения", exact: true })
    .click();
  expect((await editResponse).status()).toBe(200);
  await expect(editor).not.toBeVisible();
  await expect(
    page.getByRole("heading", {
      name: "QA Клиент после исправления имени",
      exact: true,
    }),
  ).toBeVisible();
  expect(sql(business.id)).toEqual(checkpoint); // Contact correction cannot mutate money.
  await page.getByRole("button", { name: "Выйти", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.goto("/seller/summary");
  await expect(page).toHaveURL(/\/login$/);

  // Fresh context has no copied storageState/cookies; this is cross-context
  // persistence, NOT evidence from a second physical phone or browser engine.
  const independent = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const otherPage = await independent.newPage();
    await loopbackOnly(otherPage);
    await login(otherPage, email);
    await expect(
      otherPage.getByLabel("Торговая точка", { exact: true }),
    ).toHaveValue(business.id);
    await navigateSeller(otherPage, "customers");
    await expect(
      otherPage.getByRole("heading", {
        name: "QA Клиент после исправления имени",
        exact: true,
      }),
    ).toBeVisible();
    await summary(otherPage);
    await otherPage.screenshot({
      path: `${evidence}/independent-context-390-checkpoint.png`,
      fullPage: true,
    });
    await otherPage.getByRole("button", { name: "Выйти", exact: true }).click();
    const foreignToken = await login(otherPage, "b@research.example.test");
    await expect(
      otherPage.getByLabel("Торговая точка", { exact: true }),
    ).not.toHaveValue(business.id);
    expect(
      await otherPage
        .getByLabel("Торговая точка", { exact: true })
        .locator("option")
        .allTextContents(),
    ).not.toContain(business.name);
    const foreignHeaders = { Authorization: `Bearer ${foreignToken}` };
    for (const resource of [
      "summary",
      "customers",
      "debts",
      "operations",
      "catalog",
    ]) {
      expect(
        (
          await request.get(
            `${api}/api/v1/businesses/${business.id}/${resource}`,
            { headers: foreignHeaders },
          )
        ).status(),
      ).toBe(404);
    }
    expect(
      (
        await request.post(
          `${api}/api/v1/businesses/${business.id}/operations`,
          {
            headers: {
              ...foreignHeaders,
              "Idempotency-Key": crypto.randomUUID(),
            },
            data: {
              kind: "sale",
              description: "must not be written",
              total_minor: 100,
              received_minor: 100,
            },
          },
        )
      ).status(),
    ).toBe(404);
    expect(
      (
        await request.get(`${api}/api/v1/businesses/${business.id}/summary`)
      ).status(),
    ).toBe(401);
    expect(sql(business.id)).toEqual(checkpoint);
  } finally {
    await independent.close();
  }
  await writeFile(
    testInfo.outputPath("new-owner-checkpoint.json"),
    JSON.stringify(
      {
        source:
          "Synthetic isolated issuer/PostgreSQL; offline AI; emulated Chrome",
        api: apiSummary,
        sql: checkpoint,
        ui_tenge: [4200, 2200, 2000],
        independent_context_verified: true,
      },
      null,
      2,
    ) + "\n",
  );
});

for (const width of [360, 390, 768, 1366, 1920]) {
  test.describe(`Chrome viewport ${width}px (not physical device)`, () => {
    test.use({ viewport: { width, height: 960 }, hasTouch: width <= 390 });
    for (const locale of ["ru", "kk"]) {
      test(`RU/KZ core pages and customer dialog: ${locale}`, async ({
        page,
        request,
      }) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        const info = await (await request.get(`${api}/__qa/info`)).json();
        await login(page, "a@research.example.test");
        await page.getByLabel("Торговая точка").selectOption(info.business);
        await page
          .getByRole("button", {
            name: locale === "ru" ? "RU" : "KZ",
            exact: true,
          })
          .click();
        for (const route of [
          "",
          "customers",
          "debts",
          "sale",
          "analytics",
          "research",
          "history",
          "summary",
          "catalog",
        ]) {
          await navigateSeller(page, route);
          await expect(page.locator("#main-content h1")).toBeVisible();
          // Measure loaded content, not an early heading above a loading spinner.
          const ready: Record<string, string> = {
            "": ".cabinet-metrics",
            customers: ".customer-row",
            catalog: ".product-card",
            debts: ".debt-total",
            history: ".history-row",
            summary: ".ledger-stats strong",
          };
          if (ready[route])
            await expect(page.locator(ready[route]).first()).toBeVisible();
          if (route === "summary")
            await expect(page.locator(ready.summary).first()).not.toHaveText(
              "—",
            );
          if (route === "research")
            await expect(page.locator(".research-chart")).toBeVisible();
          if (route === "analytics")
            await expect(
              page.locator(".analytics-period-summary"),
            ).toBeVisible();
          if (route === "catalog")
            await expect(page.locator(".product-card").first()).toBeVisible();
          await noOverflow(page);
          await page.screenshot({
            path: `${evidence}/${route || "dashboard"}-${locale}-${width}.png`,
            fullPage: true,
          });
          if (route === "customers") {
            await page
              .getByRole("button", {
                name: locale === "ru" ? /Новый клиент/ : /Жаңа клиент/,
              })
              .click();
            await expect(page.getByRole("dialog")).toBeVisible();
            await noOverflow(page);
            await page.screenshot({
              path: `${evidence}/customer-dialog-${locale}-${width}.png`,
              fullPage: true,
            });
            await page.keyboard.press("Escape");
            await expect(page.getByRole("dialog")).not.toBeVisible();
            await page
              .getByRole("button", {
                name:
                  locale === "ru" ? "Редактировать клиента" : "Клиентті өңдеу",
                exact: true,
              })
              .first()
              .click();
            await expect(
              page.getByRole("dialog").locator("input").first(),
            ).toBeVisible();
            await noOverflow(page);
            await page.screenshot({
              path: `${evidence}/customer-edit-${locale}-${width}.png`,
              fullPage: true,
            });
            await page.keyboard.press("Escape");
          }
        }
        expect(errors).toEqual([]);
      });
    }
  });
}
