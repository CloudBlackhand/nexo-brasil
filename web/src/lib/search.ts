import type { Municipio } from "./data";

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const UFS = new Set([
  "ac", "al", "am", "ap", "ba", "ce", "df", "es", "go", "ma", "mg", "ms", "mt", "pa", "pb",
  "pe", "pi", "pr", "rj", "rn", "ro", "rr", "rs", "sc", "se", "sp", "to",
]);

function splitUf(q: string): { text: string; uf: string | null } {
  const m = q.match(/^(.*?)[\s,/-]+([a-z]{2})$/);
  if (m && UFS.has(m[2]) && m[1].trim()) return { text: m[1].trim(), uf: m[2].toUpperCase() };
  return { text: q, uf: null };
}

function rank(name: string, q: string): number {
  if (name === q) return 0;
  if (name.startsWith(q)) return 1;
  if (name.split(/[\s'-]+/).some((w) => w.startsWith(q))) return 2;
  if (name.includes(q)) return 3;
  return -1;
}

export function search(index: Municipio[], query: string, limit = 8): Municipio[] {
  const { text, uf } = splitUf(normalize(query).replace(/[()]/g, ""));
  if (!text) return [];
  const hits: [number, Municipio][] = [];
  for (const m of index) {
    if (uf && m.uf !== uf) continue;
    const r = rank(m.norm, text);
    if (r >= 0) hits.push([r, m]);
  }
  hits.sort((a, b) => a[0] - b[0] || a[1].norm.localeCompare(b[1].norm) || a[1].uf.localeCompare(b[1].uf));
  return hits.slice(0, limit).map((h) => h[1]);
}

export function label(m: Pick<Municipio, "nome" | "uf">): string {
  return `${m.nome} - ${m.uf}`;
}
