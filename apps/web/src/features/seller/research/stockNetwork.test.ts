import { describe, expect, it } from "vitest";
import {
  catalog,
  dates,
  methods,
  readUnits,
  report,
  selectedMethod,
  stockForecast,
} from "./stockNetwork";

describe("stock planning networks", () => {
  it.each(methods)("matches the exported Python holdout for %s", (method) => {
    let absolute = 0,
      loss = 0,
      covered = 0;
    for (const product of catalog) {
      for (let i = 0; i < dates.length; i++) {
        const [p50, p90] = stockForecast(product.weeks.slice(i, i + 8), method),
          actual = product.weeks[i + 8];
        expect(p90).toBeGreaterThanOrEqual(p50);
        absolute += Math.abs(actual - p50);
        const upperError = actual - p90;
        loss +=
          (0.5 * Math.abs(actual - p50) +
            Math.max(0.9 * upperError, -0.1 * upperError)) /
          2;
        if (actual <= p90) covered++;
      }
    }
    const count = catalog.length * dates.length;
    expect(count).toBe(report.testCount);
    expect(absolute / count).toBeCloseTo(report.test[method].mae, 8);
    expect(loss / count).toBeCloseTo(report.test[method].loss, 8);
    expect(covered).toBe(report.test[method].covered);
  });
  it("chooses the default on validation and rejects incomplete inputs", () => {
    expect(report.validation[selectedMethod].loss).toBe(
      Math.min(...methods.map((m) => report.validation[m].loss)),
    );
    expect(() => stockForecast([12], "mlp")).toThrow();
    for (const v of ["", "-1", "1.5", "1000001", "abc"])
      expect(readUnits(v)).toBeNull();
    expect(readUnits("0")).toBe(0);
    expect(readUnits("1000000")).toBe(1000000);
  });
});
