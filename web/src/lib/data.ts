import type { Pair } from "./indicator";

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
  ano: number;
  nome: string;
  unidade: string;
  definicao: string;
  numerador: string;
  denominador: string;
  ressalva: string;
  arquivo: string;
  fonte: { instituicao: string; pesquisa: string; tabela: string; titulo: string; url: string; api: string };
};

export type Manifest = {
  projeto: string;
  importado_em: string;
  indicadores: IndicatorMeta[];
  malha: { instituicao: string; nome: string; url: string };
  arquivos: { path: string; bytes: number; gzip_bytes: number; sha256: string }[];
};

export type Values = Record<string, Pair>;

export const DATA_BASE = "/data";

export function toMunicipios(rows: RawMunicipio[]): Municipio[] {
  return rows.map(([codigo, nome, uf, norm, lon, lat]) => ({ codigo, nome, uf, norm, lon, lat }));
}

async function getJson<T>(path: string): Promise<T> {
  const r = await fetch(`${DATA_BASE}/${path}`);
  if (!r.ok) throw new Error(`falha ao carregar ${path}: ${r.status}`);
  return r.json() as Promise<T>;
}

export async function loadCore(): Promise<{ manifest: Manifest; municipios: Municipio[]; values: Values; meta: IndicatorMeta }> {
  const [manifest, rows] = await Promise.all([getJson<Manifest>("manifest.json"), getJson<RawMunicipio[]>("municipios.json")]);
  const meta = manifest.indicadores[0];
  const values = await getJson<Values>(meta.arquivo);
  return { manifest, municipios: toMunicipios(rows), values, meta };
}

export function loadTopo<T>(path: string): Promise<T> {
  return getJson<T>(path);
}
