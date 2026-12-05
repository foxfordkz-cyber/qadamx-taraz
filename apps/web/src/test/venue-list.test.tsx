import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { VenueList } from "../features/explore/VenueList";
import { I18nProvider } from "../shared/i18n";
import type { Venue } from "../features/explore/types";

describe("venue list replaces the old Taraz 3D scheme", () => {
  it("links each venue to its page with the shop count", () => {
    const venues = [
      {
        id: "1",
        slug: "bereke",
        name: "Береке",
        name_kk: "Береке",
        shop_count: 4,
      },
    ] as unknown as Venue[];
    render(
      <MemoryRouter>
        <I18nProvider>
          <VenueList venues={venues} />
        </I18nProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: /Береке/ })).toHaveAttribute(
      "href",
      "/venues/bereke",
    );
    expect(screen.getByText(/4/)).toBeVisible();
  });
});
