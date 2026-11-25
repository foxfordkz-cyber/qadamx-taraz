import { describe, expect, it } from "vitest";
import { riskScenario } from "./riskScenario";

const plan = {
  cash: "10000",
  sales: "40000",
  fixed: "12000",
  variable: "20000",
  collected: "5000",
};
describe("seven-day risk scenario", () => {
  it("keeps profitability distinct from cash and excludes collections from revenue", () => {
    const v = riskScenario(plan, 50, 20)!;
    expect(v.stressedSales).toBe(3200000);
    expect(v.receipts).toBe(1600000);
    expect(v.profit).toBe(400000);
    expect(v.endCash).toBe(300000);
    expect(v.withoutCollection).toBe(-200000);
    expect(v.breakEven).toBe(2400000);
  });
  it("shows a cash deficit at zero immediate payments", () => {
    expect(riskScenario(plan, 0, 20)?.gap).toBe(1300000);
  });
  it("does not calculate break-even for a non-positive margin", () => {
    expect(
      riskScenario({ ...plan, variable: "45000" }, 100, 0)?.breakEven,
    ).toBeNull();
  });
  it.each(["", "-1", "abc", "1.001"])(
    "rejects invalid or missing input %s",
    (cash) => {
      expect(riskScenario({ ...plan, cash }, 100, 20)).toBeNull();
    },
  );
  it("handles all zero amounts without an implied missing cost", () => {
    expect(
      riskScenario(
        { cash: "0", sales: "0", fixed: "0", variable: "0", collected: "0" },
        100,
        20,
      )?.endCash,
    ).toBe(0);
  });
  it("rounds partial tiyn conservatively", () => {
    const v = riskScenario(
      {
        cash: "0",
        sales: "0.03",
        fixed: "0",
        variable: "0.01",
        collected: "0",
      },
      50,
      10,
    )!;
    expect(v.stressedSales).toBe(2);
    expect(v.receipts).toBe(1);
    expect(v.endCash).toBe(0);
  });
});
