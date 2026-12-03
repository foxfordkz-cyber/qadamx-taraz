import artifact from "./basket-model.json";

export const { catalog, examples, metrics } = artifact;
const [embedding, kernel, bias, head, intercept] = artifact.params as [
  number[][],
  number[][],
  number[],
  number[][],
  number[],
];

function dense(input: number[], weights: number[][], biases: number[]) {
  return biases.map((b, col) =>
    input.reduce((sum, value, row) => sum + value * weights[row][col], b),
  );
}

export function recommend(items: number[]) {
  const selected = [...new Set(items)].sort((a, b) => a - b);
  if (selected.length === 0) return [];
  const pooled = embedding[0].map(
    (_, dim) =>
      selected.reduce((sum, id) => sum + embedding[id][dim], 0) /
      selected.length,
  );
  const hidden = dense(pooled, kernel, bias).map((v) => Math.max(0, v));
  const scores = dense(hidden, head, intercept);
  return catalog
    .map((_, id) => id)
    .filter((id) => !selected.includes(id))
    .sort((a, b) => scores[b] - scores[a] || a - b)
    .slice(0, 3);
}
