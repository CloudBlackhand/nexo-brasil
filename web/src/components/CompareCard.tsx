import type { IndicatorMeta, Municipio } from "@/lib/data";
import { diffLabel, diffPP, formatDiff, formatValue } from "@/lib/indicator";

type Props = { a: Municipio; b: Municipio; va: number | null; vb: number | null; meta: IndicatorMeta };

export default function CompareCard({ a, b, va, vb, meta }: Props) {
  const dec = meta.decimais ?? 1;
  const d = diffPP(va, vb);
  const rounded = d === null ? null : Math.round(d * 10) / 10;
  const magnitude = d === null ? "" : formatDiff(Math.abs(d), meta.unidade, dec).replace("+", "");
  const sentence =
    rounded === null
      ? "Não dá para comparar porque falta o dado de uma das cidades."
      : rounded === 0
        ? `${a.nome} e ${b.nome} estão praticamente no mesmo nível.`
        : `${a.nome} está ${magnitude} ${rounded > 0 ? "acima" : "abaixo"} de ${b.nome}.`;
  const scaleMax = meta.max ?? (meta.unidade === "‰" ? 40 : 100);

  return (
    <section aria-label="Comparação" className="rounded-md border border-line bg-surface shadow-[0_1px_4px_rgba(51,51,51,0.1)]" aria-live="polite">
      <div className="border-b border-line px-4 py-2.5">
        <h3 className="text-sm font-bold text-primary-darker">Comparação</h3>
      </div>
      <div className="px-4 py-3">
        <p className="text-3xl font-extrabold tracking-tight" data-testid="diff">
          {formatDiff(d, meta.unidade, dec)}
        </p>
        <p className="mt-1 text-sm">{sentence}</p>
        <div className="mt-4 space-y-3" aria-hidden>
          {[
            { m: a, v: va, c: "bg-a" },
            { m: b, v: vb, c: "bg-b" },
          ].map(({ m, v, c }) => (
            <div key={m.codigo}>
              <div className="flex justify-between text-xs">
                <span className="font-medium">
                  {m.nome} - {m.uf}
                </span>
                <span className="font-bold">{formatValue(v, meta.unidade, dec)}</span>
              </div>
              <div className="mt-1 h-2.5 rounded-full bg-surface-2">
                <div className={`h-2.5 rounded-full ${c}`} style={{ width: `${v === null ? 0 : Math.min(100, (v / scaleMax) * 100)}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] text-muted">Diferença em {diffLabel(meta.unidade)}, calculada antes do arredondamento.</p>
      </div>
    </section>
  );
}
