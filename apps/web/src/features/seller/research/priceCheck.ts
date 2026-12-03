import { toMinor } from "../../ledger/data";

export type PriceInputs = {
  cost: string; // purchase cost of one unit, ₸
  price: string; // shelf price of one unit, ₸
  units: string; // units expected to sell in 7 days
};

/**
 * Loss check for one product, in integer tiyn. Pure arithmetic on the seller's own
 * numbers: no model, nothing stored. `minPrice` is the lowest shelf price that still
 * keeps `targetMargin` percent after the discount.
 */
export function priceCheck(
  values: PriceInputs,
  discountPercent: number,
  targetMargin: number,
) {
  const cost = toMinor(values.cost);
  const price = toMinor(values.price);
  const units = /^\d{1,6}$/.test(values.units.trim())
    ? Number(values.units.trim())
    : null;
  if (
    cost === null ||
    price === null ||
    units === null ||
    price === 0 ||
    !Number.isInteger(discountPercent) ||
    discountPercent < 0 ||
    discountPercent > 90 ||
    !Number.isInteger(targetMargin) ||
    targetMargin < 0 ||
    targetMargin > 90
  )
    return null;
  const sold = Math.floor((price * (100 - discountPercent)) / 100);
  const unitProfit = sold - cost;
  const weekProfit = unitProfit * units;
  const marginPercent =
    sold > 0 ? Math.round((unitProfit * 1000) / sold) / 10 : 0;
  // Lowest shelf price p with p*(100-d)/100 - cost >= target% of p*(100-d)/100.
  const keep = (100 - discountPercent) * (100 - targetMargin);
  const minPrice = keep > 0 ? Math.ceil((cost * 10000) / keep) : null;
  const maxDiscount =
    price > cost ? Math.floor(((price - cost) * 100) / price) : 0;
  const result = {
    sold,
    unitProfit,
    weekProfit,
    marginPercent,
    minPrice,
    maxDiscount,
  };
  if (
    ![sold, unitProfit, weekProfit, cost * 10000].every(Number.isSafeInteger) ||
    (minPrice !== null && !Number.isSafeInteger(minPrice))
  )
    return null;
  return {
    ...result,
    loss: unitProfit < 0,
    thin: unitProfit >= 0 && marginPercent < targetMargin,
  };
}
