export const COLORS: readonly string[] = ["#2A2F5A", "#2B4F8E", "#2F79B5", "#2AA3B8", "#1CC6A4", "#00E5A0"];
export const NO_DATA_COLOR = "#3A414D";
export const DEFAULT_BREAKS = [40, 60, 75, 85, 95];

export type ScaleConfig = { quebras: number[]; invertida?: boolean };

export function classify(v: number | null, quebras: readonly number[] = DEFAULT_BREAKS): number {
  if (v === null || !Number.isFinite(v)) return -1;
  let i = 0;
  while (i < quebras.length && v >= quebras[i]) i++;
  return i;
}

// distribui as classes pela rampa de 6 cores: 6 classes usam todas, 4 classes pulam o miolo
export function colorIndex(i: number, invertida = false, classes = COLORS.length): number {
  const spread = classes <= 1 ? 0 : Math.round((i * (COLORS.length - 1)) / (classes - 1));
  return invertida ? COLORS.length - 1 - spread : spread;
}

export function colorFor(v: number | null, cfg: ScaleConfig = { quebras: DEFAULT_BREAKS }): string {
  const i = classify(v, cfg.quebras);
  if (i < 0) return NO_DATA_COLOR;
  return COLORS[colorIndex(i, cfg.invertida, cfg.quebras.length + 1)];
}

export type LegendItem = { color: string; label: string; min: number; max: number };

const fmtEdge = (v: number, unidade: string) => `${String(v).replace(".", ",")}${unidade}`;

export function legend(cfg: ScaleConfig & { unidade?: string } = { quebras: DEFAULT_BREAKS }): LegendItem[] {
  const { quebras, invertida, unidade = "%" } = cfg;
  const classes = quebras.length + 1;
  const edges = [0, ...quebras, Infinity];
  return Array.from({ length: classes }, (_, i) => {
    const color = COLORS[colorIndex(i, invertida, classes)];
    const label =
      i === 0 ? `menos de ${fmtEdge(quebras[0], unidade)}` : i === classes - 1 ? `${fmtEdge(quebras[quebras.length - 1], unidade)} ou mais` : `${fmtEdge(quebras[i - 1], unidade)} a ${fmtEdge(quebras[i], unidade)}`;
    return { color, min: edges[i], max: edges[i + 1], label };
  });
}

export function stepExpression(cfg: ScaleConfig = { quebras: DEFAULT_BREAKS }, prop = "v"): unknown[] {
  const quebras = cfg.quebras;
  const classes = quebras.length + 1;
  const expr: unknown[] = ["step", ["get", prop], COLORS[colorIndex(0, cfg.invertida, classes)]];
  quebras.forEach((b, i) => expr.push(b, COLORS[colorIndex(i + 1, cfg.invertida, classes)]));
  return expr;
}
