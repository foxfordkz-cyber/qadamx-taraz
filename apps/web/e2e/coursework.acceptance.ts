import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

async function signIn(page: Page) {
  const home = process.env.QADAM_LOCAL_TOOLS_HOME;
  test.skip(!home, "Requires local synthetic test runtime");
  const account = JSON.parse(
    readFileSync(join(home!, "acceptance-account.local"), "utf8"),
  );
  await page.goto("/login");
  await page
    .getByLabel("Электронная почта", { exact: true })
    .fill(account.email);
  await page.getByLabel("Пароль", { exact: true }).fill(account.password);
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/seller/);
}

test("risk studio calculates cash stress and opens real debt and neural reports", async ({
  page,
}, info) => {
  await signIn(page);
  await page.goto("/seller/deep-learning");
  await expect(
    page.getByRole("heading", { name: "Риски бизнеса", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: /Дополнить корзину|Планирование запаса/ }),
  ).toHaveCount(0);
  await expect(page.locator(".risk-results")).toHaveCount(0);
  for (const [label, value] of [
    ["Деньги на руках сейчас", "10000"],
    ["Ожидаемые продажи за 7 дней", "40000"],
    ["Постоянные расходы за 7 дней", "12000"],
    ["Себестоимость этих продаж", "20000"],
    ["Ожидаемые погашения за 7 дней", "5000"],
  ])
    await page.getByLabel(label + ", ₸", { exact: true }).fill(value);
  await page.getByLabel("Доля немедленной оплаты").selectOption("50");
  const result = page.locator(".risk-results");
  await expect(
    result.getByRole("heading", { name: "Есть зависимость от погашений" }),
  ).toBeVisible();
  await expect(
    result.getByRole("row", { name: /Деньги к концу недели/ }),
  ).toContainText(/3\s?000/);
  await expect(
    result.getByRole("row", { name: /Остаток без погашений/ }),
  ).toContainText(/-2\s?000/);
  await page.getByLabel("Доля немедленной оплаты").selectOption("0");
  await expect(
    result.getByRole("heading", { name: "В сценарии не хватает денег" }),
  ).toBeVisible();
  await expect(result).toContainText(/13\s?000/);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Бизнес тәуекелдері", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("risk-kk-mobile.png"),
    fullPage: true,
  });
  const response = page.waitForResponse((r) =>
    r.url().includes("/research/debt-risk"),
  );
  await page.getByRole("button", { name: "Қарыздар", exact: true }).click();
  expect((await response).ok()).toBeTruthy();
  await expect(
    page.getByRole("heading", { name: "Қай қарызды бірінші тексеру керек" }),
  ).toBeVisible();
  const patternResponse = page.waitForResponse((r) =>
    r.url().includes("/deep-learning/shop-pattern"),
  );
  await page
    .getByRole("button", { name: "Сатылымдағы ауытқу", exact: true })
    .click();
  const pattern = await patternResponse;
  expect(pattern.ok()).toBeTruthy();
  expect(["ready", "short", "sparse"]).toContain((await pattern.json()).state);
  await expect(
    page.getByRole("heading", { name: "Дүкеннің сату ырғағы" }),
  ).toBeVisible();
  const forecastResponse = page.waitForResponse((r) =>
    r.url().includes("/deep-learning/week?source=shop"),
  );
  await page
    .getByRole("button", { name: "7 күндік болжам", exact: true })
    .click();
  const forecast = await forecastResponse;
  expect(forecast.ok()).toBeTruthy();
  expect(["ready", "short", "sparse"]).toContain((await forecast.json()).state);
  await expect(
    page.getByRole("button", { name: "UCI дерегінде тексеру" }),
  ).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel("Қазір қолдағы ақша, ₸")).toHaveValue("");
});

test("research assistant answers open questions, cites the project and reads a Kazakh note", async ({
  page,
}) => {
  test.setTimeout(420_000);
  await signIn(page);
  await page.goto("/seller/deep-learning#research-rag");
  const panel = page.locator("#research-rag");
  const answer = panel.locator("section[aria-live]");
  const question = panel.getByRole("textbox", { name: "Вопрос", exact: true });
  await question.fill(
    "На скольких чеках проверяли рекомендации корзины в QadamX?",
  );
  await panel.getByRole("button", { name: "Получить ответ" }).click();
  await expect(answer.locator("strong").first()).toHaveText(
    "По источникам проекта",
    { timeout: 160000 },
  );
  await expect(answer.locator("p").first()).toContainText(/1\s?685/);
  const source = answer.getByRole("link", { name: /Basket/ });
  const evidence = await page.request.get((await source.getAttribute("href"))!);
  expect(evidence.ok()).toBeTruthy();
  expect(await evidence.text()).toContain("1685");
  await question.fill("Почему на Земле бывает день и ночь?");
  await panel.getByRole("button", { name: "Получить ответ" }).click();
  await expect(answer.locator("strong").first()).toHaveText(
    "Общие знания · локальная модель",
    { timeout: 160000 },
  );
  await expect(answer.locator("p").first()).toContainText(/вращ|оси|ось/i);
  await expect(answer.getByRole("link")).toHaveCount(0);
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await panel
    .getByRole("combobox", { name: "Жауап режимі" })
    .selectOption("text");
  await panel.getByLabel("Мәтін файлдары").setInputFiles([
    {
      name: "schedule.md",
      mimeType: "text/markdown",
      buffer: Buffer.from(
        "Кітапханадағы үйірме сенбі күні сағат 10-да басталады.",
      ),
    },
    {
      name: "catalog.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("Жаңа каталогта жиһаз үлгілері көрсетілген."),
    },
  ]);
  await panel
    .getByLabel("Сұрақ", { exact: true })
    .fill("Үйірме сағат нешеде басталады?");
  await panel.getByRole("button", { name: "Жауап алу" }).click();
  await expect(answer.locator("strong").first()).toHaveText(
    "Сіздің мәтініңіз бойынша",
    { timeout: 160000 },
  );
  await expect(answer.locator("p").first()).toContainText("10");
  await expect(answer.locator("details")).toContainText("Кітапханадағы үйірме");
  await expect(answer).toContainText("schedule.md · §1");
  await expect(answer).not.toContainText("catalog.txt");
  await panel.getByRole("combobox").selectOption("auto");
  await panel.getByLabel("Сұрақ", { exact: true }).fill("Бүгін қанша саттым?");
  await panel.getByRole("button", { name: "Жауап алу" }).click();
  await expect(
    answer.getByRole("link", { name: "Дүкен есебін ашу" }),
  ).toHaveAttribute("href", "/seller/summary");
});

test("stock studio runs both trained models and plans quantities", async ({
  page,
}, info) => {
  await signIn(page);
  await page.goto("/seller/deep-learning#plan");
  await page.getByRole("link", { name: /Планирование запаса/ }).click();
  await expect(page).toHaveURL(/deep-learning\/stock$/);
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  const studio = page.locator(".stock-studio");
  await expect(studio.getByRole("heading", { level: 1 })).toHaveText(
    "Тауар қорын жоспарлау",
  );
  await expect(studio.locator(".stock-predictions")).toContainText("847 дана");
  await studio.getByLabel("Қолдағы қор, дана").fill("800");
  await expect(studio.locator(".stock-balance")).toContainText("47 дана");
  await studio.getByRole("button", { name: "Нақты сатылымды ашу" }).click();
  await expect(studio.getByRole("status")).toContainText("989 дана");
  await page.setViewportSize({ width: 1440, height: 1500 });
  await studio.screenshot({ path: info.outputPath("qadam-stock-kk.png") });
  await studio.getByLabel("Болжам әдісі").selectOption("rbf");
  await expect(studio.locator(".stock-balance")).toContainText("95 дана");
  await studio.getByLabel("Жоспарлау деңгейі").selectOption("90");
  await expect(studio.locator(".stock-balance")).toContainText("821 дана");
  await studio.getByLabel("Болжам аптасының басы").selectOption("1");
  await expect(
    studio.getByRole("button", { name: "Нақты сатылымды ашу" }),
  ).toBeVisible();
  await studio
    .getByRole("combobox", { name: "Тауар", exact: true })
    .selectOption("1");
  await studio.getByRole("button", { name: "Өз сандарым" }).click();
  await expect(studio.locator(".stock-predictions")).toHaveCount(0);
  for (let i = 1; i <= 8; i++)
    await studio.getByLabel("Апта " + i, { exact: true }).fill("0");
  await expect(studio.getByRole("status")).toContainText("сатылым тіркелмеген");
  await studio.getByLabel("Апта 8", { exact: true }).fill("21");
  await expect(studio.locator(".stock-predictions")).toBeVisible();
  await expect(studio.locator(".stock-balance")).toContainText("0 дана");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
});

test("basket studio ranks products and reveals a held-out receipt", async ({
  page,
}, info) => {
  await signIn(page);
  await page.goto("/seller/deep-learning#plan");
  await page.getByRole("link", { name: /Дополнить корзину/ }).click();
  await expect(page).toHaveURL(/deep-learning\/basket$/);
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Себетті толықтыру" }),
  ).toBeVisible();
  const cards = page.locator(".basket-ranked li");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(2)).toContainText("Door mat new england", {
    ignoreCase: true,
  });
  await page.getByRole("button", { name: "Нақты чекпен салыстыру" }).click();
  await expect(cards.nth(2)).toContainText("Чекте бар");
  await expect(page.locator(".basket-proof")).toContainText(
    "Сәйкестік табылды",
  );
  await page.setViewportSize({ width: 1440, height: 1600 });
  await page
    .locator(".basket-studio")
    .screenshot({ path: info.outputPath("qadam-basket-kk.png") });
  await page.getByRole("button", { name: /Келесі тест чегі/ }).click();
  await expect(page.locator(".basket-proof")).toHaveCount(0);
  const remove = page.getByRole("button", { name: /^Алып тастау/ });
  while (await remove.count()) await remove.first().click();
  await expect(cards).toHaveCount(0);
  await page.getByLabel("Каталогтан қосу").selectOption("0");
  await expect(cards).toHaveCount(3);
  await expect(
    page.getByRole("button", { name: "Нақты чекпен салыстыру" }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Себетті толықтыру" }),
  ).toBeVisible();
});

test("local neural experiments use real checkpoints, threshold and source documents", async ({
  page,
}, info) => {
  await signIn(page);
  await page.goto("/seller/research");
  await expect(page.locator("#forecast")).toBeVisible();
  await expect(page.locator("#taraz-open-data, #feedback")).toHaveCount(0);
  await page
    .locator(".research-page")
    .getByRole("link", { name: "Риски бизнеса" })
    .click();
  await page.goto("/seller/deep-learning#plan");
  const lab = page.locator(".neural-lab");
  await expect(lab.getByRole("heading", { level: 1 })).toHaveText(
    "Студия продаж",
  );
  await expect(
    lab.getByRole("heading", { name: "Денежный план дня" }),
  ).toBeVisible();
  await lab.getByLabel("Цель поступлений за сегодня, ₸").fill("20000");
  await lab.getByLabel("План дополнительных продаж, ₸").fill("12000");
  await lab.getByLabel("Доля оплаты при продаже").selectOption("50");
  const receipts = Number(
    (
      await lab
        .locator(".neural-values")
        .first()
        .locator("strong")
        .nth(1)
        .innerText()
    )
      .replace(/[^0-9,]/g, "")
      .replace(",", "."),
  );
  const expected = Math.max(0, 20000 - receipts - 6000);
  const gap = await lab
    .getByText("До цели осталось", { exact: true })
    .locator("..")
    .locator("strong")
    .innerText();
  expect(Number(gap.replace(/[^0-9,]/g, "").replace(",", "."))).toBe(expected);
  await page.screenshot({
    path: info.outputPath("shop-plan.png"),
    fullPage: true,
  });
  await lab.getByRole("button", { name: "Ритм продаж", exact: true }).click();
  await expect(lab).toContainText(/Доступно дней|Дней обучения/);
  await lab.getByRole("button", { name: "Испытать модели" }).click();
  await lab.getByLabel("Горизонт").selectOption("30");
  await expect(lab.getByRole("row", { name: /LSTM/ })).toContainText(
    /12\s?825,92/,
  );
  await lab.getByText(/Дни с наибольшей ошибкой/).click();
  await expect(lab.locator("ol li")).toHaveCount(5);
  await lab.getByRole("button", { name: "Сценарий", exact: true }).click();
  await lab.getByLabel("Изменение продаж").selectOption("0");
  await expect(lab.locator(".neural-values strong").last()).toHaveText("0 £");
  await lab.getByLabel("Изменение продаж").selectOption("-25");
  await expect(lab.locator(".neural-values strong").last()).toHaveText(/[1-9]/);
  await lab.getByLabel("Модель", { exact: true }).selectOption("MLP");
  await expect(lab.locator(".neural-values strong").last()).toHaveText(/[1-9]/);
  await page.screenshot({
    path: info.outputPath("scenario.png"),
    fullPage: true,
  });
  await lab.getByRole("button", { name: "Память модели" }).click();
  await expect(lab.locator("ol li")).toHaveCount(4);
  await lab.getByRole("button", { name: "Необычные периоды" }).click();
  await expect(lab.locator(".neural-values strong").first()).toHaveText(
    "0 / 30",
  );
  await lab.getByLabel("Перцентиль валидации").selectOption("90");
  await expect(lab.locator(".neural-values strong").first()).toHaveText(
    /^[1-9]\d* \/ 30$/,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await expect(
    lab.getByRole("heading", { name: "Ерекше кезеңдер" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({
    path: info.outputPath("autoencoder-kk-mobile.png"),
    fullPage: true,
  });
  const download = page.waitForEvent("download");
  await lab.getByRole("link", { name: /Деректерді жүктеу/ }).click();
  expect((await download).suggestedFilename()).toBe("Qadam_UCI_738.xlsx");
  await page.goto("/seller/research#research-rag");
  await expect(page).toHaveURL(/deep-learning#research-rag/);
  await lab.getByRole("button", { name: /Валидацияда болашақ/ }).click();
  await lab.getByRole("button", { name: "Жауап алу" }).click();
  await expect(
    lab.getByRole("link", { name: /PDF 1[45]/ }).first(),
  ).toBeVisible({ timeout: 145000 });
});

test("seller describes a Kazakh plan to the local model and edits the proposed amounts", async ({
  page,
}) => {
  await signIn(page);
  await page.goto("/seller/deep-learning#plan");
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  const lab = page.locator(".neural-lab");
  await lab
    .getByLabel(/Жоспарды өз сөзіңізбен/)
    .fill("Бүгінгі мақсат 25 мың теңге. Қосымша сатылым жоспары 15 мың теңге.");
  await lab.getByRole("button", { name: "Жоспарды талдау" }).click();
  const apply = lab.getByRole("button", { name: "Есепке қолдану" });
  await expect(apply).toBeVisible({ timeout: 125000 });
  const goal = lab.getByLabel("Бүгінгі түсім мақсаты, ₸", { exact: true });
  await expect(goal).toHaveValue("");
  await apply.click();
  await expect(goal).toHaveValue("25000");
  await expect(lab.getByLabel("Қосымша сатылым жоспары, ₸")).toHaveValue(
    "15000",
  );
  await goal.fill("30000");
  await expect(
    lab.getByText("Мақсатқа жетпейді", { exact: true }),
  ).toBeVisible();
});

test("Conv1D compares local store history and held-out UCI sales", async ({
  page,
}, info) => {
  await signIn(page);
  const response = page.waitForResponse((r) =>
    r.url().includes("/deep-learning/week?source=shop"),
  );
  await page.goto("/seller/deep-learning#week");
  const data = await (await response).json();
  const panel = page.locator("#weekly-forecast");
  await expect(
    panel.getByRole("heading", { name: "Продажи на ближайшие семь дней" }),
  ).toBeVisible();
  expect(data.currency).toBe("KZT");
  if (data.state === "short") {
    await expect(panel.getByRole("status")).toContainText(
      data.available + " / 112",
    );
  } else if (data.state === "ready") {
    await expect(panel.getByRole("row").first()).toContainText("Conv1D");
  } else {
    expect(data.state).toBe("sparse");
    await expect(panel.getByRole("status")).toBeVisible();
  }
  const replay = page.waitForResponse((r) =>
    r.url().includes("/deep-learning/week?source=uci"),
  );
  await panel.getByRole("button", { name: "Проверить на данных UCI" }).click();
  const pub = await (await replay).json();
  expect(pub.validation_end).toBe("2011-11-08");
  await expect(panel.getByRole("row", { name: /2011-11-09/ })).toContainText(
    /63\s?535,71/,
  );
  await page.getByRole("button", { name: "KZ", exact: true }).click();
  await expect(
    panel.getByRole("heading", { name: /Тест аптасындағы қате/ }),
  ).toBeVisible();
  await expect(
    panel
      .locator("table")
      .nth(1)
      .getByRole("row", { name: /Conv1D/ }),
  ).toContainText(/13\s?043,74/);
  await panel.getByText("Модель қалай таңдалды?", { exact: true }).click();
  await expect(panel.locator("details")).toContainText("315");
  await page.setViewportSize({ width: 1366, height: 1800 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await panel.screenshot({ path: info.outputPath("conv1d-uci-kk.png") });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await panel.getByRole("button", { name: "Менің дүкенім" }).click();
  await expect(panel).not.toContainText("2011-11-09");
  await expect(panel).toContainText("KZT");
  console.log("Store history:", data.state, data.available, "days");
});
