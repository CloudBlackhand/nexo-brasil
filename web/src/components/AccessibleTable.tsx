"use client";

import { useMemo, useState } from "react";
import type { IndicatorMeta, Municipio, Values } from "@/lib/data";
import { formatInt, formatValue, pct } from "@/lib/indicator";
import { normalize } from "@/lib/search";

type SortKey = "nome" | "uf" | "v";
type Props = {
  municipios: Municipio[];
  values: Values;
  meta: IndicatorMeta;
  a: string | null;
  b: string | null;
  onSet: (slot: "a" | "b", codigo: string) => void;
};

const PAGE = 50;
const UFS = ["AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA", "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO"];

export default function AccessibleTable({ municipios, values, meta, a, b, onSet }: Props) {
  const [q, setQ] = useState("");
  const [uf, setUf] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "nome", dir: 1 });
  const [page, setPage] = useState(0);

  const rows = useMemo(() => {
    const nq = normalize(q);
    const list = municipios
      .filter((m) => (!uf || m.uf === uf) && (!nq || m.norm.includes(nq)))
      .map((m) => ({ m, v: pct(values[m.codigo], meta.fator) }));
    list.sort((x, y) => {
      if (sort.key === "v") {
        if (x.v === null) return 1;
        if (y.v === null) return -1;
        return (x.v - y.v) * sort.dir;
      }
      return x.m[sort.key === "nome" ? "norm" : "uf"].localeCompare(y.m[sort.key === "nome" ? "norm" : "uf"]) * sort.dir || x.m.norm.localeCompare(y.m.norm);
    });
    return list;
  }, [municipios, values, q, uf, sort, meta.fator]);

  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const current = Math.min(page, pages - 1);
  const slice = rows.slice(current * PAGE, current * PAGE + PAGE);

  const header = (key: SortKey, text: string, className = "") => {
    const activeSort = sort.key === key;
    return (
      <th scope="col" aria-sort={activeSort ? (sort.dir === 1 ? "ascending" : "descending") : "none"} className={`px-3 py-2 ${className}`}>
        <button
          type="button"
          className="font-semibold hover:underline"
          onClick={() => {
            setSort((s) => ({ key, dir: s.key === key ? ((-s.dir) as 1 | -1) : key === "v" ? -1 : 1 }));
            setPage(0);
          }}
        >
          {text}
          <span aria-hidden className="ml-1 text-white/70">
            {activeSort ? (sort.dir === 1 ? "↑" : "↓") : "↕"}
          </span>
        </button>
      </th>
    );
  };

  return (
    <div className="flex h-full flex-col gap-3 overflow-hidden bg-bg p-4 md:p-6">
      <div><h2 className="text-xl font-bold text-primary-darker">Tabela de municípios</h2><p className="text-sm text-muted">{meta.nome}, referência {meta.ano}</p></div>
      <div className="flex flex-wrap gap-3">
        <label className="flex flex-col text-sm font-semibold">
          Filtrar por nome
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            className="mt-1 h-10 rounded-md border border-[#888] bg-surface px-3 text-sm font-normal text-fg"
          />
        </label>
        <label className="flex flex-col text-sm font-semibold">
          UF
          <select
            value={uf}
            onChange={(e) => {
              setUf(e.target.value);
              setPage(0);
            }}
            className="mt-1 h-10 rounded-md border border-[#888] bg-surface px-3 text-sm font-normal text-fg"
          >
            <option value="">Todas</option>
            {UFS.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
        </label>
        <p className="self-end pb-2 text-sm text-muted" aria-live="polite">
          {formatInt(rows.length)} municípios
        </p>
      </div>
      <div className="min-h-0 flex-1 overflow-auto rounded-md border border-line bg-surface shadow-[0_1px_4px_rgba(51,51,51,0.1)]">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{meta.nome} por município, referência {meta.ano}. Cabeçalhos ordenam a tabela.</caption>
          <thead className="sticky top-0 bg-primary-darker text-xs text-white">
            <tr>
              {header("nome", "Município")}
              {header("uf", "UF")}
              {header("v", meta.nome_curto, "text-right")}
              <th scope="col" className="px-3 py-2 text-right font-semibold">
                Ações
              </th>
            </tr>
          </thead>
          <tbody>
            {slice.map(({ m, v }) => (
              <tr key={m.codigo} className={`border-t border-line even:bg-[#f8f8f8] hover:bg-primary-light/40 ${m.codigo === a ? "!bg-a/10" : m.codigo === b ? "!bg-b/10" : ""}`}>
                <th scope="row" className="px-3 py-1.5 font-normal">
                  {m.nome}
                </th>
                <td className="px-3 py-1.5 text-muted">{m.uf}</td>
                <td className="px-3 py-1.5 text-right font-semibold">{formatValue(v, meta.unidade, meta.decimais ?? 1)}</td>
                <td className="whitespace-nowrap px-3 py-1.5 text-right">
                  <button
                    type="button"
                    onClick={() => onSet("a", m.codigo)}
                    aria-pressed={m.codigo === a}
                    aria-label={`Escolher ${m.nome} - ${m.uf} como sua cidade`}
                    className="rounded-full border border-a px-2.5 py-0.5 text-xs font-semibold text-a hover:bg-a/10"
                  >
                    Sua cidade
                  </button>{" "}
                  <button
                    type="button"
                    onClick={() => onSet("b", m.codigo)}
                    aria-pressed={m.codigo === b}
                    aria-label={`Comparar com ${m.nome} - ${m.uf}`}
                    className="rounded-full border border-b px-2.5 py-0.5 text-xs font-semibold text-b hover:bg-b/10"
                  >
                    Comparar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav aria-label="Páginas da tabela" className="flex items-center gap-3 text-sm">
        <button type="button" disabled={current === 0} onClick={() => setPage(current - 1)} className="rounded-full border border-primary px-4 py-1 font-semibold text-primary hover:bg-primary-light disabled:border-line disabled:text-muted disabled:hover:bg-transparent">
          Anterior
        </button>
        <span className="text-muted">
          Página {current + 1} de {pages}
        </span>
        <button type="button" disabled={current >= pages - 1} onClick={() => setPage(current + 1)} className="rounded-full border border-primary px-4 py-1 font-semibold text-primary hover:bg-primary-light disabled:border-line disabled:text-muted disabled:hover:bg-transparent">
          Próxima
        </button>
      </nav>
    </div>
  );
}
