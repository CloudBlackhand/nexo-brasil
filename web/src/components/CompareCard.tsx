import type { IndicatorMeta, Municipio } from "@/lib/data";
import { diffPP, diffLabel, formatDiff, formatValue } from "@/lib/indicator";

type Props = { a: Municipio; b: Municipio; va: number | null; vb: number | null; meta: IndicatorMeta };

export default function CompareCard({ a, b, va, vb, meta }: Props) {
  const d = diffPP(va, vb);
  const rounded = d === null ? null : Math.round(d * 10) / 10;
  const magnitude = d === null ? "" : formatDiff(Math.abs(d), meta.unidade).replace("+", "");
  const sentence =
    rounded === null
      ? "Não dá para comparar porque falta o dado de uma das cidades."
      : rounded === 0
        ? `${a.nome} e ${b.nome} estão praticamente no mesmo nível.`
        : `${a.nome} está ${magnitude} ${rounded > 0 ? "acima" : "abaixo"} de ${b.nome}.`;

  return (
    <section aria-label="Comparação" className="rounded-lg border border-line bg-bg p-3" aria-live="polite">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Diferença</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums" data-testid="diff">
        {formatDiff(d, meta.unidade, meta.decimais ?? 1)}
      </p>
      <p className="mt-1 text-sm">{sentence}</p>
      <p className="mt-1 text-xs text-muted">Diferença em {diffLabel(meta.unidade)}, calculada antes do arredondamento dos valores.</p>
      <div className="mt-3 space-y-2" aria-hidden>
        {[
          { m: a, v: va, c: "bg-green" },
          { m: b, v: vb, c: "bg-blue" },
        ].map(({ m, v, c }) => {
          const width = v === null ? 0 : Math.min(100, (v / (meta.max ?? (meta.unidade === "‰" ? 40 : 100))) * 100);
          return (
            <div key={m.codigo}>
              <div className="flex justify-between text-xs text-muted">
                <span>
                  {m.nome} - {m.uf}
                </span>
                <span className="font-mono">{formatValue(v, meta.unidade, meta.decimais ?? 1)}</span>
              </div>
              <div className="mt-1 h-2 rounded bg-line">
                <div className={`h-2 rounded ${c}`} style={{ width: `${width}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
