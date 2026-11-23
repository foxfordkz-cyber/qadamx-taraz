import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

test("signed-in coursework demo runs GRU and grounded local generation", async ({
  page,
}) => {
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
  await page.goto("/seller/research#coursework-lab");
  const lab = page.locator("#coursework-lab");
  await lab.getByRole("button", { name: "30 дней", exact: true }).click();
  await expect(lab).toContainText(/14\s?245,04/);
  await lab.getByText("Сравнить по дням", { exact: true }).click();
  await expect(lab.getByRole("row")).toHaveCount(31);
  await lab.getByRole("button", { name: "Какие продажи за 2010-05?" }).click();
  await lab.getByRole("button", { name: "Получить ответ" }).click();
  await expect(lab.getByRole("status")).toContainText("Qwen3", {
    timeout: 90000,
  });
  await expect(
    lab.getByRole("link", { name: "UCI · 2010-05" }),
  ).toHaveAttribute("href", "https://doi.org/10.24432/C5CG6D");
  const download = page.waitForEvent("download");
  await lab.getByRole("link", { name: /Excel/ }).click();
  expect((await download).suggestedFilename()).toBe("Qadam_UCI_738.xlsx");
});
