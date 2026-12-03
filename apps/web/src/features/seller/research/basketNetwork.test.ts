import { it, expect } from "vitest";
import { catalog, examples, metrics, recommend } from "./basketNetwork";

it("replays the Python ranking for each held-out receipt", () => {
  for (const sample of examples) {
    expect(recommend(sample.visible)).toEqual(sample.expected);
    expect(recommend([...sample.visible].reverse())).toEqual(sample.expected);
    expect(recommend([...sample.visible, sample.visible[0]])).toEqual(
      sample.expected,
    );
    expect(sample.hidden.every((id) => !sample.visible.includes(id))).toBe(
      true,
    );
  }
});

it("recomputes for a changed basket and excludes already selected products", () => {
  expect(recommend([])).toEqual([]);
  const initial = examples[0].visible;
  const first = recommend(initial);
  const added = [...initial, first[0]];
  const next = recommend(added);
  expect(next).toHaveLength(3);
  expect(next).not.toEqual(first);
  expect(next.every((id) => !added.includes(id) && catalog[id])).toBe(true);
  expect(metrics.test).toBeGreaterThan(0);
});
