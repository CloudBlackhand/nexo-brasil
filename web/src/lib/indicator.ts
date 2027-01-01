export type Pair = [num: number, den: number] | null;

export function pct(pair: Pair | undefined): number | null {
  if (!pair) return null;
  const [num, den] = pair;
  if (!Number.isFinite(num) || !Number.isFinite(den) || den <= 0 || num < 0 || num > den) return null;
  return (num / den) * 100;
}

export function diffPP(a: number | null, b: number | null): number | null {
  return a === null || b === null ? null : a - b;
}

const pctFmt = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const intFmt = new Intl.NumberFormat("pt-BR");

export function formatPct(v: number | null): string {
  return v === null ? "Sem dado" : `${pctFmt.format(v)}%`;
}

export function formatPP(v: number | null): string {
  if (v === null) return "Sem dado";
  const rounded = Math.round(v * 10) / 10;
  if (rounded === 0) return "0,0 p.p.";
  return `${rounded > 0 ? "+" : "−"}${pctFmt.format(Math.abs(rounded))} p.p.`;
}

export function formatInt(v: number): string {
  return intFmt.format(v);
}
