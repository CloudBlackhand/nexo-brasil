import "server-only";
import municipiosRaw from "../../public/data/municipios.json";
import valuesRaw from "../../public/data/indicadores/agua-rede-geral-2022.json";
import { formatPct, pct, type Pair } from "./indicator";
import { label } from "./search";
import { parseState } from "./url-state";
import type { RawMunicipio } from "./data";

const byCode = new Map((municipiosRaw as RawMunicipio[]).map(([codigo, nome, uf]) => [codigo, { nome, uf }]));
const values = valuesRaw as unknown as Record<string, Pair>;

export function describeComparison(sp: Record<string, string | string[] | undefined>) {
  const s = parseState(sp, new Set(byCode.keys()));
  const cities = [s.a, s.b].filter((c): c is string => !!c).map((c) => ({ ...byCode.get(c)!, v: pct(values[c]) }));
  if (!cities.length) return null;
  const title = cities.map(label).join(" x ");
  const description = `${cities.map((c) => `${label(c)} ${formatPct(c.v)}`).join(", ")} dos domicílios com ligação à rede geral de água. Censo 2022, IBGE.`;
  return { title, description };
}
