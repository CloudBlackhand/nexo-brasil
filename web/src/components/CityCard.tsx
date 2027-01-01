import type { Boletim, IndicatorMeta, Municipio } from "@/lib/data";
import { formatInt, formatValue, pct, type Entry } from "@/lib/indicator";
import { colorFor } from "@/lib/scale";

type Props = {
  m: Municipio;
  entry: Entry | undefined;
  meta: IndicatorMeta;
  populacao: number | null | undefined;
  boletim: Boletim[string] | undefined;
  accent: "green" | "blue";
  onRemove: () => void;
  slotLabel: string;
};

const conceitoIfgf = (v: number) => (v > 0.8 ? "excelência" : v > 0.6 ? "boa gestão" : v > 0.4 ? "em dificuldade" : "crítica");

export default function CityCard({ m, entry, meta, populacao, boletim, accent, onRemove, slotLabel }: Props) {
  const v = pct(entry, meta.fator);
  const border = accent === "green" ? "border-l-green" : "border-l-blue";
  const counts = Array.isArray(entry) ? entry : null;
  return (
    <section aria-label={`${slotLabel}: ${m.nome} - ${m.uf}`} className={`rounded-lg border border-line border-l-4 ${border} bg-bg p-3`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold leading-tight">
          {m.nome} <span className="font-mono text-sm font-normal text-muted">{m.uf}</span>
        </h3>
        <button type="button" onClick={onRemove} className="rounded px-1.5 text-muted hover:bg-line hover:text-fg" aria-label={`Remover ${m.nome} - ${m.uf}`}>
          ×
        </button>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span aria-hidden className="inline-block h-3 w-3 rounded-sm" style={{ background: colorFor(v, meta) }} />
        <span className="font-mono text-3xl font-semibold tabular-nums" data-testid={`pct-${m.codigo}`}>
          {formatValue(v, meta.unidade, meta.decimais ?? 1)}
        </span>
      </div>
      {counts && v !== null ? (
        <p className="mt-1 text-xs text-muted">
          <span className="font-mono">{formatInt(counts[0])}</span> de <span className="font-mono">{formatInt(counts[1])}</span> {meta.rotulo_universo}
        </p>
      ) : v === null ? (
        <p className="mt-1 text-xs text-muted">Não há dado publicado para o município nesse indicador.</p>
      ) : null}
      {populacao != null && (
        <p className="mt-1 text-xs text-muted">
          População: <span className="font-mono">{formatInt(populacao)}</span> (Censo 2022)
        </p>
      )}
      {boletim && (boletim[0] !== null || boletim[2] !== null) && (
        <dl className="mt-2 space-y-0.5 border-t border-line pt-2 text-xs text-muted">
          {boletim[0] !== null && (
            <div className="flex justify-between gap-2">
              <dt>
                IDEB 2025 anos iniciais{boletim[1] !== null ? ` / finais` : ""}
              </dt>
              <dd className="font-mono text-fg">
                {formatValue(boletim[0], "")}
                {boletim[1] !== null ? ` / ${formatValue(boletim[1], "")}` : ""}
              </dd>
            </div>
          )}
          {boletim[2] !== null && (
            <div className="flex justify-between gap-2">
              <dt>Gestão fiscal (IFGF 2024)</dt>
              <dd className="font-mono text-fg">
                {formatValue(boletim[2], "", 2)} <span className="font-sans text-muted">({conceitoIfgf(boletim[2])})</span>
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
