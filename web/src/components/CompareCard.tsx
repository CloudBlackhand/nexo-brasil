import type { Municipio } from "@/lib/data";
import { diffPP, formatPP, formatPct } from "@/lib/indicator";

type Props = { a: Municipio; b: Municipio; va: number | null; vb: number | null };

export default function CompareCard({ a, b, va, vb }: Props) {
  const d = diffPP(va, vb);
  const rounded = d === null ? null : Math.round(d * 10) / 10;
  const sentence =
    rounded === null
      ? "Não dá para comparar porque falta o dado de uma das cidades."
      : rounded === 0
        ? `${a.nome} e ${b.nome} têm praticamente a mesma cobertura.`
        : `${a.nome} está ${formatPP(Math.abs(d!)).replace("+", "")} ${rounded > 0 ? "acima" : "abaixo"} de ${b.nome}.`;

  return (
    <section aria-label="Comparação" className="rounded-lg border border-line bg-bg p-3" aria-live="polite">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">Diferença</p>
      <p className="mt-1 font-mono text-2xl font-semibold tabular-nums" data-testid="diff">
        {formatPP(d)}
      </p>
      <p className="mt-1 text-sm">{sentence}</p>
      <div className="mt-3 space-y-2" aria-hidden>
        {[
          { m: a, v: va, c: "bg-green" },
          { m: b, v: vb, c: "bg-blue" },
        ].map(({ m, v, c }) => (
          <div key={m.codigo}>
            <div className="flex justify-between text-xs text-muted">
              <span>
                {m.nome} - {m.uf}
              </span>
              <span className="font-mono">{formatPct(v)}</span>
            </div>
            <div className="mt-1 h-2 rounded bg-line">
              <div className={`h-2 rounded ${c}`} style={{ width: `${v ?? 0}%` }} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
