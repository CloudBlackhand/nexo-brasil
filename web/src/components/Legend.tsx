import type { IndicatorMeta } from "@/lib/data";
import { NO_DATA_COLOR, legend } from "@/lib/scale";

function Swatch({ color }: { color: string }) {
  return <span aria-hidden className="inline-block h-3.5 w-6 shrink-0 rounded-sm ring-1 ring-black/10" style={{ background: color }} />;
}

function NoData() {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden
        className="inline-block h-3.5 w-6 shrink-0 rounded-sm ring-1 ring-black/10"
        style={{ background: `repeating-linear-gradient(45deg, ${NO_DATA_COLOR} 0 2px, #eee 2px 5px)` }}
      />
      <span>Sem dado</span>
    </li>
  );
}

export default function Legend({ meta, variant = "panel" }: { meta: IndicatorMeta; variant?: "panel" | "overlay" }) {
  const items = legend({ quebras: meta.quebras, invertida: meta.invertida, unidade: meta.unidade });

  if (variant === "overlay")
    return (
      <figure aria-label="Legenda do mapa" className="rounded-md border border-line bg-surface/95 p-3 text-xs shadow-[0_2px_8px_rgba(51,51,51,0.18)] backdrop-blur">
        <figcaption className="mb-2">
          <span className="block font-bold text-primary-darker">{meta.nome_curto}</span>
          <span className="text-muted">{meta.invertida ? "Menor é melhor" : "Maior é melhor"}</span>
        </figcaption>
        <ul className="space-y-1">
          {[...items].reverse().map((l) => (
            <li key={l.label} className="flex items-center gap-2">
              <Swatch color={l.color} />
              <span>{l.label}</span>
            </li>
          ))}
          <NoData />
        </ul>
      </figure>
    );

  return (
    <figure aria-label="Legenda do mapa">
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
        {items.map((l) => (
          <li key={l.label} className="flex items-center gap-2">
            <Swatch color={l.color} />
            <span>{l.label}</span>
          </li>
        ))}
        <NoData />
      </ul>
      <p className="mt-2 text-[11px] text-muted">
        {meta.invertida ? "Neste indicador, menor é melhor." : "Neste indicador, maior é melhor."} Vermelho indica pior situação, azul melhor.
      </p>
    </figure>
  );
}
