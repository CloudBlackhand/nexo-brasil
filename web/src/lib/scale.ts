export const BREAKS = [40, 60, 75, 85, 95] as const;
export const COLORS = ["#2A2F5A", "#2B4F8E", "#2F79B5", "#2AA3B8", "#1CC6A4", "#00E5A0"] as const;
export const NO_DATA_COLOR = "#3A414D";

export function classify(v: number | null): number {
  if (v === null || !Number.isFinite(v)) return -1;
  let i = 0;
  while (i < BREAKS.length && v >= BREAKS[i]) i++;
  return i;
}

export function colorFor(v: number | null): string {
  const i = classify(v);
  return i < 0 ? NO_DATA_COLOR : COLORS[i];
}

export type LegendItem = { color: string; label: string; min: number; max: number };

export function legend(): LegendItem[] {
  const edges = [0, ...BREAKS, 100];
  return COLORS.map((color, i) => ({
    color,
    min: edges[i],
    max: edges[i + 1],
    label: i === 0 ? `menos de ${edges[1]}%` : i === COLORS.length - 1 ? `${edges[i]}% ou mais` : `${edges[i]}% a ${edges[i + 1]}%`,
  }));
}

export function stepExpression(prop = "v"): unknown[] {
  const expr: unknown[] = ["step", ["get", prop], COLORS[0]];
  BREAKS.forEach((b, i) => expr.push(b, COLORS[i + 1]));
  return expr;
}
