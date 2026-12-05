import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../shared/i18n";
import { RegionalRetail } from "../features/seller/research/RegionalRetail";
import data from "../features/seller/research/zhambylRetail.json";

describe("real Zhambyl retail data is shown as official regional data", () => {
  it("states it is not shop data and links the official source", () => {
    render(
      <I18nProvider>
        <RegionalRetail />
      </I18nProvider>,
    );
    expect(screen.getByText(/Это не продажи вашего магазина/)).toBeVisible();
    expect(screen.getByRole("link", { name: /stat\.gov\.kz/ })).toHaveAttribute(
      "href",
      data.source.page,
    );
    expect(
      screen.getByText("Тот же месяц год назад с учётом роста"),
    ).toBeVisible();
    expect(screen.getByText("2.1 %")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
