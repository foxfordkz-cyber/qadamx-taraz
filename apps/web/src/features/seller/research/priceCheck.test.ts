import { describe, expect, it } from "vitest";
import { priceCheck } from "./priceCheck";

describe("priceCheck", () => {
  it("flags a discount that sells below cost", () => {
    const r = priceCheck({ cost: "900", price: "1000", units: "10" }, 20, 10)!;
    expect(r.sold).toBe(80000);
    expect(r.unitProfit).toBe(-10000);
    expect(r.weekProfit).toBe(-100000);
    expect(r.loss).toBe(true);
    expect(r.maxDiscount).toBe(10);
  });
  it("computes the minimum shelf price for the target margin", () => {
    const r = priceCheck({ cost: "900", price: "1200", units: "5" }, 0, 25)!;
    expect(r.unitProfit).toBe(30000);
    expect(r.marginPercent).toBe(25);
    expect(r.minPrice).toBe(120000);
    expect(r.loss).toBe(false);
    expect(r.thin).toBe(false);
  });
  it("marks a positive but thin margin", () => {
    const r = priceCheck({ cost: "950", price: "1000", units: "1" }, 0, 20)!;
    expect(r.loss).toBe(false);
    expect(r.thin).toBe(true);
  });
  it("rejects invalid input instead of guessing", () => {
    expect(
      priceCheck({ cost: "-1", price: "10", units: "1" }, 0, 10),
    ).toBeNull();
    expect(priceCheck({ cost: "1", price: "0", units: "1" }, 0, 10)).toBeNull();
    expect(
      priceCheck({ cost: "1", price: "10", units: "x" }, 0, 10),
    ).toBeNull();
    expect(
      priceCheck({ cost: "1", price: "10", units: "1" }, 95, 10),
    ).toBeNull();
  });
});
