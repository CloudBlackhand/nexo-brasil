import Link from "next/link";
import type { IndicatorMeta } from "@/lib/data";

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

export default function MethodNote({ meta }: { meta: IndicatorMeta }) {
  return (
    <details className="group rounded-md border border-line bg-surface text-sm">
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold text-primary hover:bg-primary-light/50 [&::-webkit-details-marker]:hidden">
        O que esse número mede?
        <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4 transition-transform group-open:rotate-180">
          <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="space-y-2 border-t border-line px-4 py-3">
        <p>{meta.definicao}</p>
        {meta.tipo === "razao" ? (
          <p>
            <strong>Conta:</strong> {meta.numerador}, dividido por {meta.denominador.toLowerCase()}
            {meta.fator === 1000 ? ", vezes mil" : ", vezes 100"}.
          </p>
        ) : (
          <p>
            <strong>Origem:</strong> {meta.numerador}.
          </p>
        )}
        <p className="rounded border-l-4 border-warn-line bg-warn-bg px-3 py-2 text-[13px]">{meta.ressalva}</p>
        <p className="text-muted">Município sem dado aparece hachurado no mapa. Zero só aparece quando a fonte mediu zero.</p>
      </div>
    </details>
  );
}

export function SourceLine({ meta, importedAt }: { meta: IndicatorMeta; importedAt: string }) {
  return (
    <p className="text-xs leading-relaxed text-muted">
      <strong className="text-fg">Fonte:</strong> {meta.fonte.instituicao}, {meta.fonte.pesquisa},{" "}
      <a href={meta.fonte.url} target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
        {/^\d+$/.test(meta.fonte.tabela) ? `tabela ${meta.fonte.tabela}` : meta.fonte.tabela}
      </a>
      {meta.fonte.extra ? `, ${meta.fonte.extra}` : ""}. Referência {meta.ano}. Dados importados em {dateFmt.format(new Date(importedAt))}.{" "}
      <Link href="/sobre" className="font-semibold text-primary underline underline-offset-2">
        Ver metodologia completa
      </Link>
    </p>
  );
}
