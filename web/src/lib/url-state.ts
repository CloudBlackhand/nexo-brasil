export const DEFAULT_INDICATOR = "agua-rede-geral";
export const DEFAULT_YEAR = 2022;
const INDICATORS: Record<string, number[]> = { [DEFAULT_INDICATOR]: [2022] };

export type AppState = { a: string | null; b: string | null; ind: string; ano: number };
export type ParsedState = AppState & { warnings: string[] };

type Params = URLSearchParams | Record<string, string | string[] | undefined>;

function read(p: Params, key: string): string | null {
  const v = p instanceof URLSearchParams ? p.get(key) : p[key];
  const s = Array.isArray(v) ? v[0] : v;
  return s ? s.trim() : null;
}

export function parseState(p: Params, validCodes?: Set<string>): ParsedState {
  const warnings: string[] = [];
  const code = (key: "a" | "b") => {
    const v = read(p, key);
    if (!v) return null;
    if (!/^\d{7}$/.test(v) || (validCodes && !validCodes.has(v))) {
      warnings.push(`O código de município "${v}" no link não foi encontrado e foi ignorado.`);
      return null;
    }
    return v;
  };
  const a = code("a");
  let b = code("b");
  if (a && b === a) b = null;

  let ind = read(p, "ind") ?? DEFAULT_INDICATOR;
  if (!INDICATORS[ind]) {
    warnings.push(`O indicador "${ind}" não existe, mostrando o indicador padrão.`);
    ind = DEFAULT_INDICATOR;
  }
  const anoRaw = read(p, "ano");
  let ano = anoRaw ? Number(anoRaw) : DEFAULT_YEAR;
  if (!INDICATORS[ind].includes(ano)) {
    warnings.push(`O ano "${anoRaw}" não está disponível, mostrando ${INDICATORS[ind].at(-1)}.`);
    ano = INDICATORS[ind].at(-1)!;
  }
  return { a: a ?? (b ? b : null), b: a ? b : null, ind, ano, warnings };
}

export function serializeState(s: AppState): string {
  const q = new URLSearchParams();
  if (s.a) q.set("a", s.a);
  if (s.b) q.set("b", s.b);
  q.set("ind", s.ind);
  q.set("ano", String(s.ano));
  return q.toString();
}
