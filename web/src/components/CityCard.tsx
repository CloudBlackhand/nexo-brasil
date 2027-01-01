import type { Municipio } from "@/lib/data";
import { formatInt, formatPct, pct, type Pair } from "@/lib/indicator";
import { colorFor } from "@/lib/scale";

type Props = { m: Municipio; pair: Pair | undefined; accent: "green" | "blue"; onRemove: () => void; slotLabel: string };

export default function CityCard({ m, pair, accent, onRemove, slotLabel }: Props) {
  const v = pct(pair);
  const border = accent === "green" ? "border-l-green" : "border-l-blue";
  return (
    <section aria-label={`${slotLabel}: ${m.nome} - ${m.uf}`} className={`rounded-lg border border-line border-l-4 ${border} bg-bg p-3`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold leading-tight">
          {m.nome} <span className="font-mono text-sm font-normal text-muted">{m.uf}</span>
        </h3>
        <button
          type="button"
          onClick={onRemove}
          className="rounded px-1.5 text-muted hover:bg-line hover:text-fg"
          aria-label={`Remover ${m.nome} - ${m.uf}`}
        >
          ×
        </button>
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span aria-hidden className="inline-block h-3 w-3 rounded-sm" style={{ background: colorFor(v) }} />
        <span className="font-mono text-3xl font-semibold tabular-nums" data-testid={`pct-${m.codigo}`}>
          {formatPct(v)}
        </span>
      </div>
      {pair && v !== null ? (
        <p className="mt-1 text-xs text-muted">
          <span className="font-mono">{formatInt(pair[0])}</span> de <span className="font-mono">{formatInt(pair[1])}</span> domicílios têm
          ligação à rede geral
        </p>
      ) : (
        <p className="mt-1 text-xs text-muted">O IBGE não publicou esse dado para o município, ou o total de domicílios é zero.</p>
      )}
    </section>
  );
}
