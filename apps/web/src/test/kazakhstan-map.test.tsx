import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { I18nProvider } from "../shared/i18n";
import { KazakhstanMap } from "../features/explore/KazakhstanMap";
import data from "../features/explore/kzRegions.json";

describe("Kazakhstan map shows real official numbers per region", () => {
  it("lists every region from the data with source and honest coverage note", () => {
    render(
      <MemoryRouter>
        <I18nProvider>
          <KazakhstanMap />
        </I18nProvider>
      </MemoryRouter>,
    );
    expect(
      screen.getByRole("heading", { name: /Казахстан: розничная торговля/ }),
    ).toBeVisible();
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(
      data.regions.length + 1,
    );
    // Almaty city has the highest value in the published file.
    const first = within(table).getAllByRole("row")[1];
    expect(within(first).getByText("г. Алматы")).toBeVisible();
    expect(screen.getByText(/не включены/)).toBeVisible();
    expect(screen.getByRole("link", { name: /stat\.gov\.kz/ })).toHaveAttribute(
      "href",
      data.page,
    );
  });

  it("covers regions across the country, not one city", () => {
    expect(data.regions.length).toBeGreaterThanOrEqual(15);
    const lons = data.regions.map((r) => r.lon);
    expect(Math.max(...lons) - Math.min(...lons)).toBeGreaterThan(25);
  });
});
