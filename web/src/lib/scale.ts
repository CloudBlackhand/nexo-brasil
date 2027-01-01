export const COLORS = ["#2A2F5A", "#2B4F8E", "#2F79B5", "#2AA3B8", "#1CC6A4", "#00E5A0"] as const;
export const NO_DATA_COLOR = "#3A414D";
export const DEFAULT_BREAKS = [40, 60, 75, 85, 95];

export type ScaleConfig = { quebras: number[]; invertida?: boolean };

export function classify(v: number | null, quebras: readonly number[] = DEFAULT_BREAKS): number {
  if (v === null || !Number.isFinite(v)) return -1;
  let i = 0;
  while (i < quebras.length && v >= quebras[i]) i++;
  return i;
}

export function colorIndex(i: number, invertida = false): number {
  return invertida ? COLORS.length - 1 - i : i;
}

export function colorFor(v: number | null, cfg: ScaleConfig = { quebras: DEFAULT_BREAKS }): string {
  const i = classify(v, cfg.quebras);
  if (i < 0) return NO_DATA_COLOR;
  return COLORS[colorIndex(i, cfg.invertida)];
}

export type LegendItem = { color: string; label: string; min: number; max: number };

const fmtEdge = (v: number, unidade: string) => `${String(v).replace(".", ",")}${unidade}`;

export function legend(cfg: ScaleConfig & { unidade?: string } = { quebras: DEFAULT_BREAKS }): LegendItem[] {
  const { quebras, invertida, unidade = "%" } = cfg;
  const edges = [0, ...quebras, quebras.length && quebras[quebras.length - 1] >= 100 ? 999 : 100];
  return COLORS.map((_, i) => {
    const color = COLORS[colorIndex(i, invertida)];
    const min = edges[i];
    const max = edges[i + 1];
    const label =
      i === 0 ? `menos de ${fmtEdge(edges[1], unidade)}` : i === COLORS.length - 1 ? `${fmtEdge(edges[i], unidade)} ou mais` : `${fmtEdge(edges[i], unidade)} a ${fmtEdge(edges[i + 1], unidade)}`;
    return { color, min, max, label };
  });
}

export function stepExpression(cfg: ScaleConfig = { quebras: DEFAULT_BREAKS }, prop = "v"): unknown[] {
  const quebras = cfg.quebras;
  const expr: unknown[] = ["step", ["get", prop], COLORS[colorIndex(0, cfg.invertida)]];
  quebras.forEach((b, i) => expr.push(b, COLORS[colorIndex(i + 1, cfg.invertida)]));
  return expr;
}
