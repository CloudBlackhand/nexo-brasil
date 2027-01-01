import type { IndicatorMeta } from "@/lib/data";
import { NO_DATA_COLOR, legend } from "@/lib/scale";

export default function Legend({ meta }: { meta: IndicatorMeta }) {
  return (
    <figure aria-label="Legenda do mapa">
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-muted">
        {legend({ quebras: meta.quebras, invertida: meta.invertida, unidade: meta.unidade }).map((l) => (
          <li key={l.label} className="flex items-center gap-2">
            <span aria-hidden className="inline-block h-3 w-5 rounded-sm" style={{ background: l.color }} />
            <span className="font-mono">{l.label}</span>
          </li>
        ))}
        <li className="flex items-center gap-2">
          <span
            aria-hidden
            className="inline-block h-3 w-5 rounded-sm"
            style={{ background: `repeating-linear-gradient(45deg, ${NO_DATA_COLOR} 0 2px, transparent 2px 5px)`, border: `1px solid ${NO_DATA_COLOR}` }}
          />
          <span>sem dado</span>
        </li>
      </ul>
    </figure>
  );
}
