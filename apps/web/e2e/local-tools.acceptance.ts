import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("real local Whisper file, exhausted cloud allowance and public Taraz reference", async ({
  page,
  request,
}, info) => {
  test.skip(
    !process.env.QADAM_LOCAL_TOOLS_HOME,
    "Explicit isolated synthetic runtime required",
  );
  const home = process.env.QADAM_LOCAL_TOOLS_HOME!;
  const account = JSON.parse(
    readFileSync(join(home, "acceptance-account.local"), "utf8"),
  );
  const before = await (await request.get("/local/status")).json();
  expect(before.mode).toBe("LOCAL DEVELOPMENT");
  expect(before.external_requests_remaining).toBe(0);
  const moneyWrites: string[] = [];
  page.on("request", (r) => {
    if (
      r.method() === "POST" &&
      /\/(operations|drafts|assistant|advice)$/.test(new URL(r.url()).pathname)
    )
      moneyWrites.push(r.url());
  });
  await page.goto("/login");
  await page
    .getByLabel("Электронная почта", { exact: true })
    .fill(account.email);
  await page.getByLabel("Пароль", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/seller/);
  await page.goto("/seller/research");
  const reference = page.locator("#taraz-open-data");
  await expect(
    reference.getByRole("heading", { name: "Тараз: открытые данные" }),
  ).toBeVisible();
  await expect(reference).toContainText("161,5 млрд ₸");
  const download = page.waitForEvent("download");
  await reference.getByRole("link", { name: /Скачать данные/ }).click();
  const downloaded = JSON.parse(
    readFileSync((await (await download).path())!, "utf8"),
  );
  expect(downloaded.provenance).toBe("official_public_reference");
  expect(downloaded.markets).toHaveLength(4);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await expect(reference).toContainText("Тараз: ашық деректер");
  await expect(reference).toContainText("дүкеніңіздің сатылымдары");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await reference.screenshot({
    path: info.outputPath("taraz-real-reference-kk.png"),
  });
  await page.getByRole("button", { name: "RU", exact: true }).click();
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto("/seller/sale");
  await page
    .locator('input[type="file"]')
    .setInputFiles(join(home, "..", "synthetic-sale-ru.wav"));
  await page.getByLabel("Язык записи", { exact: true }).selectOption("ru");
  const transcribed = page.waitForResponse((r) =>
    r.url().endsWith("/local-ai/transcribe"),
  );
  await page
    .getByRole("button", { name: "Распознать речь бесплатно", exact: true })
    .click();
  const http = await transcribed;
  expect(http.status()).toBe(200);
  const body = await http.json();
  expect(body).toMatchObject({ source: "local_whisper", external_requests: 0 });
  expect(body.transcript.length).toBeGreaterThan(10);
  await expect(page.getByLabel("Текст для AI", { exact: true })).toHaveValue(
    body.transcript,
  );
  await page
    .getByLabel("Текст для AI", { exact: true })
    .fill("Марат взял на 7000, заплатил 3000");
  await expect(page.getByLabel("Текст для AI", { exact: true })).toHaveValue(
    "Марат взял на 7000, заплатил 3000",
  );
  await page.screenshot({
    path: info.outputPath("free-whisper-editable-text.png"),
    fullPage: true,
  });
  await page.goto("/seller");
  await page.getByRole("button", { name: /^Спросите Qadam/ }).click();
  const panel = page.getByRole("dialog");
  await panel
    .getByRole("button", { name: "Бизнес-совет от AI", exact: true })
    .click();
  await expect(panel.getByRole("alert")).toContainText(
    "лимит Gemini закончился",
  );
  await expect(
    panel.getByRole("button", { name: "Получить совет" }),
  ).toBeDisabled();
  expect(moneyWrites).toEqual([]);
  expect(
    (await (await request.get("/local/status")).json())
      .external_requests_remaining,
  ).toBe(0);
});
