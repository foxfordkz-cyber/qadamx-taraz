/** 3D Taraz map: the venue choice, card and link work from the keyboard buttons; without
 * WebGL a plain list replaces the scene; the schematic layout never puts houses or trees
 * on a venue plot. The three.js scene itself is stubbed here and checked in the browser. */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "../shared/i18n";
import type { Venue, VenueAsset } from "../features/explore/types";
import type { TarazMapSceneProps } from "../features/explore/TarazMapScene";

const webgl = vi.hoisted(() => ({ on: true }));
vi.mock("../features/explore/webgl", () => ({ hasWebGL: () => webgl.on }));
vi.mock("../features/explore/TarazMapScene", () => ({
  default: (p: TarazMapSceneProps) => (
    <div data-testid="scene" data-night={String(p.night)}>
      {p.venues.map((v) => (
        <span
          key={v.slug}
          data-testid={`building-${v.slug}`}
          onClick={() => p.onSelect(v.slug)}
        />
      ))}
    </div>
  ),
}));
import { TarazMap } from "../features/explore/TarazMap";
import {
  BLOCKS,
  MAP_HALF,
  carAt,
  cityBuildings,
  cityCars,
  cityTrees,
  placeVenues,
} from "../features/explore/tarazLayout";

const asset = (slug: string, size: [number, number, number]): VenueAsset => ({
  slug,
  model_url: `/models/${slug}.glb`,
  poster_url: `/previews/${slug}.webp`,
  bounds_min: [-size[0] / 2, 0, -size[2] / 2],
  bounds_max: [size[0] / 2, size[1], size[2] / 2],
  camera_position: [2, 2, 2],
  camera_target: [0, 0, 0],
  camera_fov_degrees: 40,
  hotspots: [],
});
const venue = (
  slug: string,
  name: string,
  extra: Partial<Venue> = {},
): Venue => ({
  id: `${slug}-venue`,
  slug,
  name,
  address_label: "",
  geometry_status: "conceptual",
  is_demo: true,
  categories: ["food"],
  shop_count: 3,
  asset: asset(slug, [94, 8, 64]),
  ...extra,
});
const venues = [
  venue("mart", "MART", { asset: asset("mart", [198, 34, 94]), shop_count: 5 }),
  venue("kaikarmet", "Кайкармет"),
  venue("auyl-bereke", "Ауыл Береке", {
    asset: asset("auyl-bereke", [96, 16, 138]),
  }),
];

afterEach(() => {
  cleanup();
  webgl.on = true;
});

const show = (showList = false) =>
  render(
    <I18nProvider>
      <MemoryRouter>
        <TarazMap venues={venues} showList={showList} />
      </MemoryRouter>
    </I18nProvider>,
  );

describe("3D-схема Тараза", () => {
  it("opens a venue card from the keyboard buttons and closes it with Escape", async () => {
    show();
    expect(await screen.findByTestId("scene")).toBeInTheDocument();
    expect(
      screen.getByRole("region", {
        name: "Интерактивная 3D-схема пилотных площадок",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Это схема, а не карта/)).toBeInTheDocument();
    expect(
      screen.getByText("Нажмите на здание или выберите площадку"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /MART/ }));
    expect(screen.getByRole("button", { name: /MART/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      screen.getByRole("heading", { level: 3, name: "MART" }),
    ).toBeInTheDocument();
    expect(screen.getByText("01 / 03")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Смотреть точки/ }),
    ).toHaveAttribute("href", "/venues/mart");

    fireEvent.keyDown(screen.getByRole("link", { name: /Смотреть точки/ }), {
      key: "Escape",
    });
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Общий вид" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("selects a venue clicked in the scene and switches day and night", async () => {
    show();
    fireEvent.click(await screen.findByTestId("building-kaikarmet"));
    expect(
      screen.getByRole("heading", { level: 3, name: "Кайкармет" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Смотреть точки/ }),
    ).toHaveAttribute("href", "/venues/kaikarmet");
    fireEvent.click(screen.getByRole("button", { name: /Ночь/ }));
    expect(screen.getByRole("button", { name: /Ночь/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("scene")).toHaveAttribute("data-night", "true");
    fireEvent.click(screen.getByRole("button", { name: /День/ }));
    expect(screen.getByTestId("scene")).toHaveAttribute("data-night", "false");
  });

  it("shows a list of venue links instead of the scene without WebGL", () => {
    webgl.on = false;
    show();
    expect(screen.queryByTestId("scene")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("3D недоступно");
    const list = screen.getByRole("list", { name: "Список площадок" });
    expect(list.querySelectorAll("a")).toHaveLength(3);
    expect(screen.getByRole("link", { name: /Кайкармет/ })).toHaveAttribute(
      "href",
      "/venues/kaikarmet",
    );
    expect(screen.getByRole("link", { name: /MART.*5/ })).toBeInTheDocument();
    expect(screen.getByText(/Это схема, а не карта/)).toBeInTheDocument();
  });

  it("adds the list under the scene on /venues", async () => {
    show(true);
    expect(await screen.findByTestId("scene")).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "Список площадок" }),
    ).toBeInTheDocument();
  });
});

describe("Схема города", () => {
  const placements = placeVenues(venues);
  const onPlot = (x: number, z: number) =>
    placements.some(
      (p) => Math.abs(x - p.x) < p.w / 2 + 3 && Math.abs(z - p.z) < p.d / 2 + 3,
    );

  it("gives every venue its own block inside the map", () => {
    expect(placements.map((p) => p.slug)).toEqual([
      "mart",
      "kaikarmet",
      "auyl-bereke",
    ]);
    for (const p of placements) {
      const block = BLOCKS.find(
        (b) => Math.abs(p.x - b.x) < b.w / 2 && Math.abs(p.z - b.z) < b.d / 2,
      );
      expect(block).toBeDefined();
      // The plot slab is the model plus 3 units on each side.
      expect(p.w + 6).toBeLessThanOrEqual(block!.w + 1);
      expect(p.d + 6).toBeLessThanOrEqual(block!.d + 1);
    }
    const keys = new Set(placements.map((p) => `${p.x},${p.z}`));
    expect(keys.size).toBe(3);
  });

  it("keeps houses and trees off the venue plots", () => {
    const houses = cityBuildings(placements);
    expect(houses.length).toBeGreaterThan(20);
    expect(houses.filter((h) => onPlot(h.x, h.z))).toEqual([]);
    const trees = cityTrees(placements);
    expect(trees.length).toBeGreaterThan(50);
    expect(trees.filter((t) => onPlot(t.x, t.z))).toEqual([]);
  });

  it("keeps the traffic on the map", () => {
    for (const car of cityCars())
      for (const t of [0, 7, 100, 1000]) {
        const p = carAt(car, t);
        expect(Math.abs(p.x)).toBeLessThanOrEqual(MAP_HALF);
        expect(Math.abs(p.z)).toBeLessThanOrEqual(MAP_HALF);
      }
  });
});
