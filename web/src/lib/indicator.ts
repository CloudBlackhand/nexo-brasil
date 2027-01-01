export type Entry = [num: number, den: number] | number | null;
export type Pair = [num: number, den: number] | null;

export function pct(entry: Entry | undefined, fator = 100): number | null {
  if (entry === null || entry === undefined) return null;
  if (typeof entry === "number") return Number.isFinite(entry) ? entry : null;
  const [num, den] = entry;
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0 || num < 0 || num > den) return null;
  return (num / den) * fator;
}

export function diffPP(a: number | null, b: number | null): number | null {
  return a === null || b === null ? null : a - b;
}

const numFmt = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const numFmt2 = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const intFmt = new Intl.NumberFormat("pt-BR");

const decFmt = (decimais: number) => (decimais === 2 ? numFmt2 : numFmt);

export function formatPct(v: number | null): string {
  return v === null ? "Sem dado" : `${numFmt.format(v)}%`;
}

export function formatValue(v: number | null, unidade = "%", decimais = 1): string {
  return v === null ? "Sem dado" : `${decFmt(decimais).format(v)}${unidade}`;
}

export function diffLabel(unidade: string): string {
  if (unidade === "‰") return "por mil";
  if (unidade === "") return "pontos";
  return "p.p.";
}

export function formatDiff(v: number | null, unidade = "%", decimais = 1): string {
  if (v === null) return "Sem dado";
  const rounded = Math.round(v * 10) / 10;
  const label = diffLabel(unidade);
  if (rounded === 0) return `0,0 ${label}`;
  return `${rounded > 0 ? "+" : "−"}${decFmt(decimais).format(Math.abs(rounded))} ${label}`;
}

export function formatPP(v: number | null): string {
  return formatDiff(v, "%");
}

export function formatInt(v: number): string {
  return intFmt.format(v);
}

export type Ranking = { pos: number; total: number; posUf: number; totalUf: number };
export type Rankings = { byCode: Map<string, Ranking>; mediana: number | null };

// posição 1 = melhor. Empates dividem a mesma posição (ranking olímpico).
export function rankings(values: Record<string, Entry>, ufOf: (codigo: string) => string | undefined, fator: number, invertida: boolean): Rankings {
  const list = Object.keys(values)
    .map((c) => ({ c, v: pct(values[c], fator), uf: ufOf(c) }))
    .filter((x): x is { c: string; v: number; uf: string } => x.v !== null && !!x.uf);
  const better = (x: number, y: number) => (invertida ? x - y : y - x);
  list.sort((x, y) => better(x.v, y.v));
  const byCode = new Map<string, Ranking>();
  const ufCount = new Map<string, number>();
  list.forEach((x) => ufCount.set(x.uf, (ufCount.get(x.uf) ?? 0) + 1));
  const ufSeen = new Map<string, { n: number; lastV: number; lastPos: number }>();
  let lastV = NaN;
  let lastPos = 0;
  list.forEach((x, i) => {
    const pos = x.v === lastV ? lastPos : i + 1;
    lastV = x.v;
    lastPos = pos;
    const s = ufSeen.get(x.uf) ?? { n: 0, lastV: NaN, lastPos: 0 };
    s.n += 1;
    const posUf = x.v === s.lastV ? s.lastPos : s.n;
    s.lastV = x.v;
    s.lastPos = posUf;
    ufSeen.set(x.uf, s);
    byCode.set(x.c, { pos, total: list.length, posUf, totalUf: ufCount.get(x.uf)! });
  });
  const sorted = list.map((x) => x.v).sort((a, b) => a - b);
  const n = sorted.length;
  const mediana = n === 0 ? null : n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2;
  return { byCode, mediana };
}
