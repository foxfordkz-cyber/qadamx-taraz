import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

// Explicitly opt-in. Real model + local Auth/PostgreSQL; no request interception.
// The server-side durable allowance, not this test, is the paid-call boundary.
test("synthetic PostgreSQL facts → real Gemini → visible Kazakh answer", async ({
  page,
  request,
}, info) => {
  test.skip(process.env.QADAM_CLOUD_ACCEPTANCE !== "1", "Owner grant required");
  const email = `gemini-${randomUUID()}@qadam.local`;
  const password = randomUUID() + "-synthetic";
  await page.goto("/local");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByLabel("Повторите пароль", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Создать локальный аккаунт", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Аккаунт сохранён");
  await page.goto("/login");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  const logged = page.waitForResponse((r) =>
    r.url().includes("/auth/v1/token?grant_type=password"),
  );
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  const token = (await (await logged).json()).access_token;
  await page
    .getByLabel("Название магазина", { exact: true })
    .fill("SYNTHETIC Gemini acceptance");
  const created = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      new URL(r.url()).pathname === "/api/v1/businesses",
  );
  await page
    .getByRole("button", { name: "Создать магазин", exact: true })
    .click();
  const business = await (await created).json();
  const base = `/api/v1/businesses/${business.id}`;
  const headers = {
    Authorization: `Bearer ${token}`,
    "Idempotency-Key": randomUUID(),
  };
  const customerResponse = await request.post(base + "/customers", {
    headers,
    data: { display_name: "Synthetic Асқар", contact: null, note: "" },
  });
  expect(customerResponse.ok()).toBeTruthy();
  const customer = await customerResponse.json();
  const operation = await request.post(base + "/operations", {
    headers: { ...headers, "Idempotency-Key": randomUUID() },
    data: {
      kind: "sale",
      draft_id: null,
      customer_id: customer.id,
      description: "Synthetic acceptance",
      total_minor: 420000,
      received_minor: 220000,
    },
  });
  expect(operation.ok()).toBeTruthy();
  await page.goto("/seller");
  for (const [index, value] of ["4 200 ₸", "2 200 ₸", "2 000 ₸"].entries()) {
    await expect(page.locator(".cabinet-metrics dd").nth(index)).toHaveText(
      value,
    );
  }
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await page.getByRole("button", { name: /Qadam/ }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Сұрағыңыз")
    .fill("Бүгін қанша саттым және қанша ақша түсті?");
  const answered = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/assistant"),
  );
  await dialog.getByRole("button", { name: "Сұрау", exact: true }).click();
  const response = await answered;
  const body = await response.json();
  // No token, password or real merchant data in evidence.
  writeFileSync(
    join(process.env.QADAM_ACCEPTANCE_HOME!, "assistant-result.json"),
    JSON.stringify({ status: response.status(), body }, null, 2),
  );
  expect(response.status()).toBe(200);
  expect(body.source).toBe("ai");
  expect(body.answer).toContain("4 200 ₸");
  expect(body.answer).toContain("2 200 ₸");
  await expect(dialog.getByText(body.answer, { exact: true })).toBeVisible();
  await page.screenshot({
    path: info.outputPath("real-gemini-kazakh.png"),
    fullPage: true,
  });
  const summary = await (
    await request.get(base + "/summary", { headers })
  ).json();
  expect(summary).toMatchObject({
    sales_minor: 420000,
    receipts_minor: 220000,
    outstanding_minor: 200000,
  });
  await page.reload();
  await expect(page.locator(".cabinet-metrics dd").first()).toHaveText(
    "4 200 ₸",
  );
});

test("real Russian audio file → Whisper → Gemini → editable sale → PostgreSQL", async ({
  page,
  request,
}, info) => {
  test.skip(
    process.env.QADAM_VOICE_ACCEPTANCE !== "1",
    "Separate owner grant required",
  );
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const email = `voice-${randomUUID()}@qadam.local`;
  const password = randomUUID() + "-synthetic";
  const registered = await request.post("/auth/v1/signup", {
    data: { email, password },
  });
  expect(registered.ok()).toBeTruthy();
  await page.goto("/login");
  await page.getByLabel("Электронная почта", { exact: true }).fill(email);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  const login = page.waitForResponse((r) =>
    r.url().includes("/auth/v1/token?grant_type=password"),
  );
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  const token = (await (await login).json()).access_token;
  await page
    .getByLabel("Название магазина", { exact: true })
    .fill("AI TEST · только учебные данные");
  const created = page.waitForResponse(
    (r) =>
      r.request().method() === "POST" &&
      new URL(r.url()).pathname === "/api/v1/businesses",
  );
  await page
    .getByRole("button", { name: "Создать магазин", exact: true })
    .click();
  const business = await (await created).json();
  const base = `/api/v1/businesses/${business.id}`;
  const headers = { Authorization: `Bearer ${token}` };
  const customer = await request.post(base + "/customers", {
    headers: { ...headers, "Idempotency-Key": randomUUID() },
    data: {
      display_name: "Марат",
      contact: null,
      note: "Synthetic voice acceptance",
    },
  });
  expect(customer.ok()).toBeTruthy();
  writeFileSync(
    join(process.env.QADAM_ACCEPTANCE_HOME!, "acceptance-account.local"),
    JSON.stringify({ email, password, business: business.id }, null, 2),
  );
  await page.goto("/seller/sale");
  await page
    .locator('input[type="file"]')
    .setInputFiles(join(root, "tmp/synthetic-sale-ru.wav"));
  await page.getByLabel("Язык записи", { exact: true }).selectOption("ru");
  if (process.env.QADAM_EDIT_TRANSCRIPT_ACCEPTANCE === "1") {
    const recognized = page.waitForResponse((r) =>
      r.url().endsWith("/local-ai/transcribe"),
    );
    await page
      .getByRole("button", { name: "Распознать речь бесплатно", exact: true })
      .click();
    const speechResponse = await recognized;
    expect(speechResponse.status()).toBe(200);
    const speech = await speechResponse.json();
    expect(speech).toMatchObject({
      source: "local_whisper",
      external_requests: 0,
    });
    await expect(page.getByLabel("Текст для AI", { exact: true })).toHaveValue(
      speech.transcript,
    );
    // Explicit human-style correction of this known synthetic speaker's name;
    // keep the recognized financial wording and amounts unchanged.
    await page
      .getByLabel("Текст для AI", { exact: true })
      .fill(speech.transcript.replace(/Морат/gi, "Марат"));
    writeFileSync(
      info.outputPath("whisper-transcript.json"),
      JSON.stringify(speech, null, 2),
    );
  }
  const drafted = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/drafts"),
  );
  await page
    .getByRole("button", { name: "Подготовить черновик", exact: true })
    .click();
  const draftHttp = await drafted;
  const draft = await draftHttp.json();
  writeFileSync(
    info.outputPath("real-voice-result.json"),
    JSON.stringify(
      {
        origin: "Windows Irina TTS file, NOT physical microphone",
        status: draftHttp.status(),
        draft,
      },
      null,
      2,
    ),
  );
  expect(draftHttp.status()).toBe(200);
  expect(draft).toMatchObject({
    kind: "sale",
    total_minor: 700000,
    received_minor: 300000,
  });
  // Actual Whisper may spell this synthetic voice's name "Морат". Keep its
  // transcript visible and explicitly select the real test customer below.
  await expect(page.getByRole("blockquote")).toContainText(/М[ао]рат/i);
  await expect(
    page.getByLabel("Сумма продажи, ₸", { exact: true }),
  ).toHaveValue("7000");
  await expect(page.getByLabel("Получено, ₸", { exact: true })).toHaveValue(
    "3000",
  );
  const before = await (
    await request.get(base + "/summary", { headers })
  ).json();
  expect(before.sales_minor).toBe(0); // AI draft did not write money.
  await page
    .getByLabel("Описание", { exact: true })
    .fill("Учебные товары — исправлено вручную");
  await page
    .getByRole("button", { name: "Выбрать клиента", exact: true })
    .click();
  await page.getByRole("dialog").getByRole("button", { name: /Марат/ }).click();
  await page.screenshot({
    path: info.outputPath("whisper-gemini-editable-draft.png"),
    fullPage: true,
  });
  const saved = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/operations"),
  );
  await page
    .getByRole("button", { name: "Подтвердить запись", exact: true })
    .click();
  expect((await saved).ok()).toBeTruthy();
  await expect(
    page.getByText("Запись сохранена сервером", { exact: true }),
  ).toBeVisible();
  await page.goto("/seller");
  for (const [index, value] of ["7 000 ₸", "3 000 ₸", "4 000 ₸"].entries()) {
    await expect(page.locator(".cabinet-metrics dd").nth(index)).toHaveText(
      value,
    );
  }
  const sql = JSON.parse(
    execFileSync(
      join(root, "apps/api/.venv/Scripts/python.exe"),
      [
        "-c",
        `
import json,os,sys
from pathlib import Path
from sqlalchemy import create_engine,text
c=json.loads((Path(os.environ['QADAM_ACCEPTANCE_HOME'])/'runtime.json').read_text())
with create_engine(c['database_url']).connect() as db:
 r=db.execute(text('SELECT sum(sales_delta_minor),sum(receipts_delta_minor) FROM qadam.operations WHERE business_id=CAST(:id AS uuid)'),{'id':sys.argv[1]}).one()
 print(json.dumps([int(v) for v in r]))
`,
        business.id,
      ],
      { cwd: join(root, "apps/api"), encoding: "utf8" },
    ),
  );
  expect(sql).toEqual([700000, 300000]);
  await page.getByRole("button", { name: /Спросите Qadam/ }).click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Ваш вопрос")
    .fill("Сколько продал сегодня и сколько денег поступило?");
  const answered = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/assistant"),
  );
  await dialog.getByRole("button", { name: "Спросить", exact: true }).click();
  const answer = await (await answered).json();
  writeFileSync(
    info.outputPath("real-assistant-ru.json"),
    JSON.stringify(answer, null, 2),
  );
  expect(answer.source).toBe("ai");
  expect(answer.answer).toContain("7 000 ₸");
  expect(answer.answer).toContain("3 000 ₸");
  await expect(dialog.getByText(answer.answer, { exact: true })).toBeVisible();
  await page.screenshot({
    path: info.outputPath("real-assistant-ru.png"),
    fullPage: true,
  });
  await dialog.getByRole("button", { name: "KZ", exact: true }).click();
  await dialog
    .getByLabel("Сұрағыңыз")
    .fill("Бүгін қанша саттым және қанша ақша түсті?");
  const answeredKk = page.waitForResponse(
    (r) => r.request().method() === "POST" && r.url().endsWith("/assistant"),
  );
  await dialog.getByRole("button", { name: "Сұрау", exact: true }).click();
  const answerKk = await (await answeredKk).json();
  writeFileSync(
    info.outputPath("real-assistant-kk.json"),
    JSON.stringify(answerKk, null, 2),
  );
  expect(answerKk.source).toBe("ai");
  expect(answerKk.answer).toContain("7 000 ₸");
  expect(answerKk.answer).toContain("3 000 ₸");
  await expect(
    dialog.getByText(answerKk.answer, { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("real-assistant-kk.png"),
    fullPage: true,
  });
  await page.reload();
  await expect(page.locator(".cabinet-metrics dd").first()).toHaveText(
    "7 000 ₸",
  );
});

test("real Gemini business advice in Kazakh and Russian, without financial writes", async ({
  page,
  request,
}, info) => {
  test.skip(
    process.env.QADAM_ADVICE_ACCEPTANCE !== "1",
    "Separate owner grant required; two calls",
  );
  const home = process.env.QADAM_ACCEPTANCE_HOME!;
  const account = JSON.parse(
    readFileSync(join(home, "acceptance-account.local"), "utf8"),
  );
  const status = await (await request.get("/local/status")).json();
  const selectedLocale = process.env.QADAM_ADVICE_LOCALE;
  if (selectedLocale && !["ru", "kk"].includes(selectedLocale))
    throw new Error("Expected ru or kk");
  const expectedCalls = selectedLocale ? 1 : 2;
  expect(status.external_requests_remaining).toBeGreaterThanOrEqual(
    expectedCalls,
  );
  const writes: string[] = [];
  page.on("request", (r) => {
    if (
      r.method() === "POST" &&
      /\/(operations|drafts)$/.test(new URL(r.url()).pathname)
    )
      writes.push(r.url());
  });
  await page.goto("/login");
  await page
    .getByLabel("Электронная почта", { exact: true })
    .fill(account.email);
  await page.getByLabel("Пароль", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/seller/);
  await page.getByRole("button", { name: /^Спросите Qadam/ }).click();
  const panel = page.getByRole("dialog");
  await panel
    .getByRole("button", { name: "Бизнес-совет от AI", exact: true })
    .click();
  for (const [locale, question, label, button] of [
    [
      "ru",
      "Учебный пример: как небольшому магазину выбрать ассортимент? Дай три коротких практических совета на русском, без выдуманных данных магазина.",
      "Вопрос о бизнесе",
      "Получить совет",
    ],
    [
      "kk",
      "Оқу мысалы: шағын дүкен жаңа сатып алушыларды қалай тарта алады? Қазақша үш қысқа нақты кеңес бер. Дүкен көрсеткіштерін ойдан шығарма.",
      "Бизнес туралы сұрақ",
      "Кеңес алу",
    ],
  ] as const) {
    if (selectedLocale && selectedLocale !== locale) continue;
    if (locale === "kk")
      await panel.getByRole("button", { name: "KZ", exact: true }).click();
    await panel.getByLabel(label, { exact: true }).fill(question);
    const answered = page.waitForResponse(
      (r) =>
        r.url().endsWith("/local-ai/advice") && r.request().method() === "POST",
    );
    await panel.getByRole("button", { name: button, exact: true }).click();
    const http = await answered;
    const answer = await http.json();
    writeFileSync(
      info.outputPath(`real-advice-${locale}.json`),
      JSON.stringify({ status: http.status(), answer }, null, 2),
    );
    expect(http.status()).toBe(200);
    expect(answer).toMatchObject({
      source: "ai_advice",
      uses_shop_facts: false,
    });
    expect(answer.answer.length).toBeGreaterThan(80);
    if (locale === "kk") expect(answer.answer).toMatch(/[әғқңөұүһі]/i);
    await expect(panel.getByText(answer.answer, { exact: true })).toBeVisible();
    await page.screenshot({
      path: info.outputPath(`real-advice-${locale}.png`),
      fullPage: true,
    });
  }
  expect(writes).toEqual([]);
  expect(
    (await (await request.get("/local/status")).json())
      .external_requests_remaining,
  ).toBe(status.external_requests_remaining - expectedCalls);
});
