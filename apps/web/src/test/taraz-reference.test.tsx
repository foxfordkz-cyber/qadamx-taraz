import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../shared/i18n";
import { TarazReference } from "../features/seller/research/TarazReference";

describe("official Taraz reference stays separate from the shop ledger", () => {
  it("shows historical scope, source and downloadable provenance without invented customer data", () => {
    render(
      <I18nProvider>
        <TarazReference />
      </I18nProvider>,
    );
    expect(screen.getByText(/не продажи, клиенты или долги/)).toBeVisible();
    expect(
      screen.getByText(/Жамбылская область · январь–апрель 2025/),
    ).toBeVisible();
    expect(screen.getByText("161,5 млрд ₸")).toBeVisible();
    expect(screen.getByText("Береке")).toBeVisible();
    expect(screen.getByText("Ауыл Береке")).toBeVisible();
    expect(
      screen.getByText(/Точная дата городских показателей не указана/),
    ).toBeVisible();
    expect(
      screen.getByRole("link", { name: /Источник городских данных/ }),
    ).toHaveAttribute(
      "href",
      "https://www.gov.kz/org/zhambyl-kasipkerlik/activities/67953",
    );
    expect(
      screen.getByRole("link", { name: /Официальный источник/ }),
    ).toHaveAttribute(
      "href",
      "https://www.gov.kz/org/zhambyl-kasipkerlik/press/news/details/1006056?lang=ru",
    );
    expect(
      screen.getByRole("link", { name: /Скачать данные/ }),
    ).toHaveAttribute("download", "taraz-open-data.json");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
