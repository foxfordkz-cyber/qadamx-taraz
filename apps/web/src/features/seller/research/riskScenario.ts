import { toMinor } from "../../ledger/data";

export type ScenarioInputs = {
  cash: string;
  sales: string;
  fixed: string;
  variable: string;
  collected: string;
};

/** A seven-day scenario in integer tiyn, based entirely on the seller's inputs. */
export function riskScenario(
  values: ScenarioInputs,
  paidPercent: number,
  dropPercent: number,
) {
  const amounts = Object.values(values).map(toMinor);
  if (
    amounts.some((v) => v === null) ||
    !Number.isInteger(paidPercent) ||
    paidPercent < 0 ||
    paidPercent > 100 ||
    !Number.isInteger(dropPercent) ||
    dropPercent < 0 ||
    dropPercent > 100
  )
    return null;
  const cash = toMinor(values.cash)!;
  const sales = toMinor(values.sales)!;
  const fixed = toMinor(values.fixed)!;
  const variable = toMinor(values.variable)!;
  const collected = toMinor(values.collected)!;
  const stressedSales = Math.floor((sales * (100 - dropPercent)) / 100);
  const stressedCost = Math.ceil((variable * (100 - dropPercent)) / 100);
  const receipts = Math.floor((stressedSales * paidPercent) / 100);
  const profit = stressedSales - stressedCost - fixed;
  const endCash = cash + receipts + collected - stressedCost - fixed;
  const withoutCollection = endCash - collected;
  const margin = sales - variable;
  const breakEven = margin > 0 ? Math.ceil((fixed * sales) / margin) : null;
  const result = {
    stressedSales,
    receipts,
    profit,
    endCash,
    withoutCollection,
    breakEven,
    gap: Math.max(0, -endCash),
  };
  if (
    !Object.values(result).every(
      (v) => v === null || Number.isSafeInteger(v),
    ) ||
    ![sales * 100, variable * 100, fixed * sales].every(Number.isSafeInteger)
  )
    return null;
  return result;
}
