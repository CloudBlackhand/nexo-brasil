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
