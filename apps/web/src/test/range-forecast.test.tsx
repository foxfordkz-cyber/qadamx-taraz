/** 7-day range forecast panel: shows the server's numbers and the short-history state. */
import { screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultFetch, ids, json, renderQa } from "./qa-fixtures";

afterEach(() => vi.unstubAllGlobals());

const week = Array.from({ length: 7 }, (_, i) => ({
  date: `2026-12-0${i + 4}`,
  forecast: 500000 + i * 1000,
  low: 400000,
  high: 620000,
}));

function setup(report: object) {
  const fetcher = vi.fn<typeof fetch>(async (input, init) =>
    new URL(String(input)).pathname.endsWith("/lab/deep-learning/range")
      ? json(report)
      : defaultFetch(input, init),
  );
  renderQa({
    route: `/seller/deep-learning?business_id=${ids.shopA}#week`,
    fetcher,
  });
}

describe("RangeForecast", () => {
  it("lists forecast, low and high and warns when the model is worse than last week", async () => {
    setup({
      state: "ready",
      currency: "KZT",
      available: 60,
      holdout_days: 14,
      margin: 120000,
      coverage: 0.8,
      mae: { mlp: 90000, last_week: 70000 },
      better_than_last_week: false,
      week,
    });
    expect(
      await screen.findByRole("heading", { name: "Прогноз с диапазоном" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("2026-12-04")).toBeInTheDocument();
    expect(screen.getAllByText(/4\s?000/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/6\s?200/).length).toBeGreaterThan(0);
    expect(
      await screen.findByText(/Модель не точнее повтора прошлой недели/),
    ).toBeInTheDocument();
  });

  it("shows how many days are missing for a short history", async () => {
    setup({ state: "short", currency: "KZT", available: 12, required: 28 });
    expect(await screen.findByText(/12 \/ 28/)).toBeInTheDocument();
  });
});
