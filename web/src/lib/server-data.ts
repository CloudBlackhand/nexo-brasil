import "server-only";
import municipiosRaw from "../../public/data/municipios.json";
import manifestRaw from "../../public/data/manifest.json";
import aguaRede from "../../public/data/indicadores/agua-rede-geral.json";
import aguaCanalizada from "../../public/data/indicadores/agua-canalizada.json";
import esgoto from "../../public/data/indicadores/esgoto.json";
import lixo from "../../public/data/indicadores/lixo.json";
import banheiro from "../../public/data/indicadores/banheiro.json";
import superior from "../../public/data/indicadores/superior-completo.json";
import analfabetismo from "../../public/data/indicadores/analfabetismo.json";
import mortalidade from "../../public/data/indicadores/mortalidade-infantil.json";
import ideb from "../../public/data/indicadores/ideb-anos-iniciais.json";
import ifgf from "../../public/data/indicadores/ifgf.json";
import { formatValue, pct, type Entry } from "./indicator";
import { label } from "./search";
import { parseState, DEFAULT_INDICATOR } from "./url-state";
import type { Manifest, RawMunicipio, Values } from "./data";

const manifest = manifestRaw as Manifest;
const valuesByInd: Record<string, Record<string, Entry>> = {
  "agua-rede-geral": aguaRede as unknown as Values,
  "agua-canalizada": aguaCanalizada as unknown as Values,
  esgoto: esgoto as unknown as Values,
  lixo: lixo as unknown as Values,
  banheiro: banheiro as unknown as Values,
  "superior-completo": superior as unknown as Values,
  analfabetismo: analfabetismo as unknown as Values,
  "mortalidade-infantil": mortalidade as unknown as Values,
  "ideb-anos-iniciais": ideb as unknown as Values,
  ifgf: ifgf as unknown as Values,
};

const byCode = new Map((municipiosRaw as RawMunicipio[]).map(([codigo, nome, uf]) => [codigo, { nome, uf }]));
const indIds = new Set(manifest.indicadores.map((i) => i.id));

export function describeComparison(sp: Record<string, string | string[] | undefined>) {
  const s = parseState(sp, new Set(byCode.keys()), indIds);
  const meta = manifest.indicadores.find((i) => i.id === s.ind) ?? manifest.indicadores.find((i) => i.id === DEFAULT_INDICATOR)!;
  const values = valuesByInd[meta.id];
  const cities = [s.a, s.b]
    .filter((c): c is string => !!c)
    .map((c) => ({ ...byCode.get(c)!, v: pct(values?.[c], meta.fator) }))
    .filter((c) => c.nome);
  if (!cities.length) return null;
  const title = cities.map(label).join(" x ");
  const description = `${meta.nome}: ${cities.map((c) => `${label(c)} ${formatValue(c.v, meta.unidade, meta.decimais ?? 1)}`).join(", ")}. ${meta.fonte.pesquisa}, IBGE.`;
  return { title, description };
}
