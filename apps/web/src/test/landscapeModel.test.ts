import { describe, expect, it } from "vitest";
import { landscapeCells } from "../features/seller/analytics/landscapeModel";
import type { AnalyticsSnapshot } from "../features/seller/analytics/model";

const day = (date: string, sales: number) => ({
  date,
  sales_minor: sales,
  receipts_minor: sales / 2,
  sales_count: 1,
});

describe("sales landscape grid", () => {
  it("places days by week and Monday-first weekday with exact values", () => {
    // 2026-11-29 is a Sunday, 2026-11-30 a Monday.
    const snapshot = {
      daily: [
        day("2026-11-29", 700),
        day("2026-11-30", 100),
        day("2026-12-06", 900),
      ],
    } as unknown as AnalyticsSnapshot;
    const { cells, weeks } = landscapeCells(snapshot, "sales_minor");
    expect(weeks).toBe(2);
    expect(cells.map((c) => [c.week, c.weekday, c.value])).toEqual([
      [0, 6, 700],
      [1, 0, 100],
      [1, 6, 900],
    ]);
  });
  it("is empty without days", () => {
    expect(
      landscapeCells(
        { daily: [] } as unknown as AnalyticsSnapshot,
        "sales_minor",
      ),
    ).toEqual({ cells: [], weeks: 0 });
  });
});
