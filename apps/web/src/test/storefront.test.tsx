/** Seller storefront: publish the shop to a venue and keep the catalog, through the API. */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parsePrice } from "../features/seller/storefront/text";
import { defaultFetch, ids, json, renderQa } from "./qa-fixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const venue = "e4b1e55f-44a2-5296-a4e0-864a85173eff";
const flour = "30000000-0000-4000-8000-000000000001";

function setup() {
  const calls: { method: string; path: string; body: unknown }[] = [];
  let catalog = [
    {
      id: flour,
      business_id: ids.shopA,
      name: "Мука",
      price_minor: 420000,
      available: true,
      is_demo: false,
      name_i18n: null,
    },
  ];
  const fetcher = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input));
    const method = init?.method ?? "GET";
    const body = init?.body ? JSON.parse(String(init.body)) : null;
    if (method !== "GET") calls.push({ method, path: url.pathname, body });
    if (url.pathname.endsWith("/venues"))
      return json({
        items: [
          {
            id: venue,
            slug: "mart",
            name: "MART",
            name_i18n: { ru: "MART", kk: "MART" },
          },
        ],
        next_cursor: null,
      });
    if (url.pathname.endsWith(`/businesses/${ids.shopA}/storefront`))
      return json({
        business_id: ids.shopA,
        published: method === "PUT" ? body.published : false,
        venue_id: method === "PUT" ? body.venue_id : null,
        slug: method === "PUT" ? "qa-mart-100000" : "private-100000",
        public_path:
          method === "PUT" && body.published ? "/shops/qa-mart-100000" : null,
        description: method === "PUT" ? body.description : "",
      });
    if (url.pathname.endsWith(`/businesses/${ids.shopA}/catalog`))
      return json({ id: ids.shopA, catalog });
    const item = url.pathname.match(/\/catalog\/([0-9a-f-]+)$/)?.[1];
    if (item && method === "PUT") {
      const row = {
        ...body,
        id: item,
        business_id: ids.shopA,
        is_demo: false,
        name_i18n: null,
      };
      catalog = [...catalog.filter((r) => r.id !== item), row];
      return json(row, 201);
    }
    if (item && method === "DELETE") {
      catalog = catalog.filter((r) => r.id !== item);
      return new Response(null, { status: 204 });
    }
    return defaultFetch(input, init);
  });
  renderQa({ route: `/seller/catalog?business_id=${ids.shopA}`, fetcher });
  return { calls };
}

describe("Витрина и каталог продавца", () => {
  it("publishes the shop to the chosen venue with a description", async () => {
    const { calls } = setup();
    const venueSelect = await screen.findByLabelText("Где вы торгуете");
    await screen.findByRole("option", { name: "MART" });
    expect(screen.getByText("Не опубликовано")).toBeInTheDocument();
    await userEvent.selectOptions(venueSelect, venue);
    await userEvent.type(
      screen.getByLabelText("Описание для покупателей"),
      "Ряд 3",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Опубликовать на карте" }),
    );
    await waitFor(() =>
      expect(screen.getByText("Опубликовано")).toBeInTheDocument(),
    );
    expect(calls).toContainEqual({
      method: "PUT",
      path: `/api/v1/businesses/${ids.shopA}/storefront`,
      body: { venue_id: venue, published: true, description: "Ряд 3" },
    });
    expect(
      screen.getByRole("link", { name: /Открыть мою страницу/ }),
    ).toHaveAttribute("href", "/shops/qa-mart-100000");
    expect(
      screen.getByText(/Продажи, долги и клиенты остаются закрытыми/),
    ).toBeInTheDocument();
  });

  it("adds, edits availability and removes catalog items", async () => {
    const { calls } = setup();
    expect(await screen.findByText("Мука")).toBeInTheDocument();
    const editor = screen
      .getByRole("heading", { name: "Добавить товар" })
      .closest("article")!;
    await userEvent.type(within(editor).getByLabelText("Название"), "Сахар");
    await userEvent.type(within(editor).getByLabelText(/Цена/), "abc");
    await userEvent.click(
      within(editor).getByRole("button", { name: "Добавить" }),
    );
    expect(
      within(editor).getByText(/Цена — число в тенге/),
    ).toBeInTheDocument();
    expect(calls).toEqual([]);

    await userEvent.clear(within(editor).getByLabelText(/Цена/));
    await userEvent.type(within(editor).getByLabelText(/Цена/), "1 500,50");
    await userEvent.click(
      within(editor).getByRole("button", { name: "Добавить" }),
    );
    expect(await screen.findByText("Сахар")).toBeInTheDocument();
    const added = calls.find((c) => c.method === "PUT")!;
    expect(added.path).toMatch(/\/catalog\/[0-9a-f-]{36}$/);
    expect(added.body).toEqual({
      name: "Сахар",
      price_minor: 150050,
      available: true,
    });

    await userEvent.click(
      screen.getAllByRole("button", { name: "Нет в наличии" })[0],
    );
    await waitFor(() =>
      expect(calls).toContainEqual({
        method: "PUT",
        path: `/api/v1/businesses/${ids.shopA}/catalog/${flour}`,
        body: { name: "Мука", price_minor: 420000, available: false },
      }),
    );

    vi.spyOn(window, "confirm").mockReturnValue(true);
    await userEvent.click(
      screen.getByRole("button", { name: "Удалить товар: Мука" }),
    );
    await waitFor(() =>
      expect(screen.queryByText("Мука")).not.toBeInTheDocument(),
    );
    expect(calls.at(-1)).toMatchObject({
      method: "DELETE",
      path: `/api/v1/businesses/${ids.shopA}/catalog/${flour}`,
    });
  });

  it("reads prices in tenge into tiyn", () => {
    expect(parsePrice("1500")).toBe(150000);
    expect(parsePrice("1 500,5")).toBe(150050);
    expect(parsePrice("4 200 ₸")).toBe(420000);
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("-5")).toBeUndefined();
    expect(parsePrice("1,234")).toBeUndefined();
  });
});
