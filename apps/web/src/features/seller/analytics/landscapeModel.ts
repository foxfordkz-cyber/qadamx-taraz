import type { AnalyticsSnapshot } from "./model";

export type Cell = {
  date: string;
  week: number; // 0 = the oldest week of the period
  weekday: number; // 0 = Monday
  value: number;
  count: number;
};

/** Daily series as a weeks × weekdays grid (Monday-first); the same numbers as the chart. */
export function landscapeCells(
  snapshot: AnalyticsSnapshot,
  series: "sales_minor" | "receipts_minor",
): { cells: Cell[]; weeks: number } {
  const days = snapshot.daily;
  if (!days.length) return { cells: [], weeks: 0 };
  const weekdayOf = (date: string) =>
    (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;
  const firstOffset = weekdayOf(days[0].date);
  const cells = days.map((day, index) => ({
    date: day.date,
    week: Math.floor((index + firstOffset) / 7),
    weekday: weekdayOf(day.date),
    value: Math.max(0, day[series]),
    count: day.sales_count,
  }));
  return { cells, weeks: Math.max(...cells.map((c) => c.week)) + 1 };
}
