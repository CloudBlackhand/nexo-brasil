import type { Entry } from "./indicator";

export type Municipio = {
  codigo: string;
  nome: string;
  uf: string;
  norm: string;
  lon: number | null;
  lat: number | null;
};

export type RawMunicipio = [string, string, string, string, number | null, number | null];

export type IndicatorMeta = {
  id: string;
  ano: string;
  nome: string;
  nome_curto: string;
  pergunta: string;
  unidade: string;
  fator: number;
  decimais?: number;
  max?: number;
  invertida: boolean;
  quebras: number[];
  rotulo_universo: string;
  definicao: string;
  numerador: string;
  denominador: string;
  ressalva: string;
  tipo: "razao" | "taxa";
  arquivo: string;
  fonte: { instituicao: string; pesquisa: string; tabela: string; titulo: string; url: string; api: string; extra?: string };
};

export type Manifest = {
  projeto: string;
  importado_em: string;
  indicadores: IndicatorMeta[];
  populacao: { arquivo: string; ano: number; fonte: { instituicao: string; pesquisa: string; tabela: string; url: string } };
  malha: { instituicao: string; nome: string; url: string };
  arquivos: { path: string; bytes: number; gzip_bytes: number; sha256: string }[];
};

export type Values = Record<string, Entry>;
export type Boletim = Record<string, [number | null, number | null, number | null]>;
export type Populacao = Record<string, number | null>;

export const DATA_BASE = "/data";

export function toMunicipios(rows: RawMunicipio[]): Municipio[] {
  return rows.map(([codigo, nome, uf, norm, lon, lat]) => ({ codigo, nome, uf, norm, lon, lat }));
}

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(`${DATA_BASE}/${path}`);
  if (!r.ok) throw new Error(`falha ao carregar ${path}: ${r.status}`);
  return r.json() as Promise<T>;
}

export async function loadCore(): Promise<{ manifest: Manifest; municipios: Municipio[]; populacao: Populacao; boletim: Boletim }> {
  const [manifest, rows, boletim] = await Promise.all([getJson<Manifest>("manifest.json"), getJson<RawMunicipio[]>("municipios.json"), getJson<Boletim>("boletim.json")]);
  const populacao = await getJson<Populacao>(manifest.populacao.arquivo);
  return { manifest, municipios: toMunicipios(rows), populacao, boletim };
}

export function loadValues(meta: IndicatorMeta): Promise<Values> {
  return getJson<Values>(meta.arquivo);
}

export function loadTopo<T>(path: string): Promise<T> {
  return getJson<T>(path);
}

export function indicatorById(manifest: Manifest, id: string): IndicatorMeta | undefined {
  return manifest.indicadores.find((i) => i.id === id);
}
