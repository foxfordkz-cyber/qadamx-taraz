import artifact from "./stock-models.json";

export type StockMethod = "mlp" | "rbf" | "baseline";
export const methods: StockMethod[] = ["mlp", "rbf", "baseline"];
export const { catalog, dates, report } = artifact;
export const selectedMethod = methods.find((m) => m === report.selected)!;
const mlp = artifact.models.mlp.weights as [
  number[][],
  number[],
  number[][],
  number[],
  number[][],
  number[],
];
const rbf = artifact.models.rbf.weights as [number[][], number[]];

function dense(inputs: number[], weights: number[][], bias: number[]) {
  return bias.map((b, j) =>
    inputs.reduce((out, value, i) => out + value * weights[i][j], b),
  );
}

export function stockForecast(
  history: number[],
  method: StockMethod,
): number[] {
  if (
    history.length !== 8 ||
    history.some((n) => !Number.isFinite(n) || n < 0)
  ) {
    throw new Error("Expected eight complete weekly sales totals");
  }
  if (method === "baseline") {
    const ordered = [...history].sort((a, b) => a - b);
    return [0.5, 0.9].map((q) => {
      const pos = q * (ordered.length - 1),
        lo = Math.floor(pos);
      return ordered[lo] + (pos - lo) * (ordered[lo + 1] - ordered[lo]);
    });
  }
  const scale = Math.max(
    1,
    history.reduce((a, b) => a + b, 0) / history.length,
  );
  const x = history.map((v) => Math.log1p(v / scale));
  let output: number[];
  if (method === "mlp") {
    const h1 = dense(x, mlp[0], mlp[1]).map((v) => Math.max(0, v));
    const h2 = dense(h1, mlp[2], mlp[3]).map((v) => Math.max(0, v));
    output = dense(h2, mlp[4], mlp[5]);
  } else {
    const { centers, width } = artifact.models.rbf;
    const features = centers.map((c) =>
      Math.exp(
        -x.reduce((sum, v, i) => sum + (v - c[i]) ** 2, 0) / (2 * width ** 2),
      ),
    );
    output = dense(features, rbf[0], rbf[1]);
  }
  return output.sort((a, b) => a - b).map((v) => Math.max(0, v) * scale);
}

export function readUnits(text: string): number | null {
  const raw = text.trim();
  if (!/^\d{1,7}$/.test(raw) || Number(raw) > 1_000_000) return null;
  return Number(raw);
}
