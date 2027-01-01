import type { Boletim, IndicatorMeta, Municipio } from "@/lib/data";
import { formatInt, formatValue, pct, type Entry, type Ranking } from "@/lib/indicator";
import { colorFor } from "@/lib/scale";

type Props = {
  m: Municipio;
  entry: Entry | undefined;
  meta: IndicatorMeta;
  populacao: number | null | undefined;
  boletim: Boletim[string] | undefined;
  ranking: Ranking | undefined;
  mediana: number | null;
  slot: "a" | "b";
  onRemove: () => void;
  slotLabel: string;
};

const conceitoIfgf = (v: number) => (v > 0.8 ? "Excelência" : v > 0.6 ? "Boa gestão" : v > 0.4 ? "Em dificuldade" : "Crítica");
const conceitoCor = (v: number) => (v > 0.8 ? "bg-[#E3F5E1] text-[#0E4D0A]" : v > 0.6 ? "bg-primary-light text-primary-dark" : v > 0.4 ? "bg-warn-bg text-[#5C4500]" : "bg-[#FDE0DB] text-[#8A1400]");

export default function CityCard({ m, entry, meta, populacao, boletim, ranking, mediana, slot, onRemove, slotLabel }: Props) {
  const v = pct(entry, meta.fator);
  const dec = meta.decimais ?? 1;
  const counts = Array.isArray(entry) ? entry : null;
  const acima = v !== null && mediana !== null && v !== mediana ? (meta.invertida ? v < mediana : v > mediana) : null;
  return (
    <section
      aria-label={`${slotLabel}: ${m.nome} - ${m.uf}`}
      className={`rounded-md border border-line border-t-4 bg-surface shadow-[0_1px_4px_rgba(51,51,51,0.1)] ${slot === "a" ? "border-t-a" : "border-t-b"}`}
    >
      <div className="flex items-start justify-between gap-2 px-4 pt-3">
        <div className="min-w-0">
          <p className={`text-[11px] font-bold uppercase tracking-wider ${slot === "a" ? "text-a" : "text-b"}`}>{slotLabel}</p>
          <h3 className="text-lg font-bold leading-tight text-primary-darker">
            {m.nome} <span className="ml-1 rounded bg-surface-2 px-1.5 py-0.5 align-middle text-xs font-semibold text-muted">{m.uf}</span>
          </h3>
        </div>
        <button
          type="button"
          onClick={onRemove}
          className="-mr-1 rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-fg"
          aria-label={`Remover ${m.nome} - ${m.uf}`}
        >
          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4">
            <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className="px-4 pb-3 pt-2">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="inline-block h-4 w-4 rounded-sm ring-1 ring-black/10" style={{ background: colorFor(v, meta) }} />
          <span className="text-4xl font-extrabold tracking-tight text-fg" data-testid={`pct-${m.codigo}`}>
            {formatValue(v, meta.unidade, dec)}
          </span>
        </div>
        {counts && v !== null ? (
          <p className="mt-1 text-xs text-muted">
            {formatInt(counts[0])} de {formatInt(counts[1])} {meta.rotulo_universo}
          </p>
        ) : v === null ? (
          <p className="mt-1 text-xs text-muted">Sem dado publicado para este município.</p>
        ) : null}

        {ranking && (
          <ul className="mt-3 flex flex-wrap gap-1.5 text-xs" aria-label="Posição no ranking">
            <li className="rounded-full bg-primary-light px-2.5 py-1 font-semibold text-primary-dark">
              {formatInt(ranking.pos)}º de {formatInt(ranking.total)} no Brasil
            </li>
            <li className="rounded-full bg-surface-2 px-2.5 py-1 font-semibold text-fg">
              {formatInt(ranking.posUf)}º de {formatInt(ranking.totalUf)} em {m.uf}
            </li>
          </ul>
        )}
        {acima !== null && mediana !== null && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <span aria-hidden className={acima ? "text-[#168821]" : "text-danger"}>
              {acima ? "▲" : "▼"}
            </span>
            {acima ? "Melhor" : "Pior"} que a mediana dos municípios ({formatValue(mediana, meta.unidade, dec)})
          </p>
        )}
      </div>

      <dl className="divide-y divide-line border-t border-line text-xs">
        {populacao != null && (
          <div className="flex justify-between gap-2 px-4 py-2">
            <dt className="text-muted">População (Censo 2022)</dt>
            <dd className="font-semibold">{formatInt(populacao)}</dd>
          </div>
        )}
        {boletim?.[0] != null && (
          <div className="flex justify-between gap-2 px-4 py-2">
            <dt className="text-muted">IDEB 2025, anos iniciais</dt>
            <dd className="font-semibold">{formatValue(boletim[0], "")}</dd>
          </div>
        )}
        {boletim?.[1] != null && (
          <div className="flex justify-between gap-2 px-4 py-2">
            <dt className="text-muted">IDEB 2025, anos finais</dt>
            <dd className="font-semibold">{formatValue(boletim[1], "")}</dd>
          </div>
        )}
        {boletim?.[2] != null && (
          <div className="flex items-center justify-between gap-2 px-4 py-2">
            <dt className="text-muted">Gestão fiscal (IFGF 2024)</dt>
            <dd className="flex items-center gap-2 font-semibold">
              {formatValue(boletim[2], "", 2)}
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${conceitoCor(boletim[2])}`}>{conceitoIfgf(boletim[2])}</span>
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
