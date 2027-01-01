import type { IndicatorMeta } from "@/lib/data";

const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

export default function MethodNote({ meta }: { meta: IndicatorMeta }) {
  return (
    <details className="group rounded-lg border border-line bg-bg p-3 text-sm">
      <summary className="cursor-pointer font-medium marker:text-muted">O que esse número mede?</summary>
      <div className="mt-2 space-y-2 text-muted">
        <p>{meta.definicao}</p>
        {meta.tipo === "razao" ? (
          <p>
            <strong className="text-fg">Conta:</strong> {meta.numerador}, dividido por {meta.denominador.toLowerCase()}
            {meta.fator === 1000 ? ", vezes mil" : ", vezes 100"}.
          </p>
        ) : (
          <p>
            <strong className="text-fg">Origem:</strong> {meta.numerador}.
          </p>
        )}
        <p className="text-fg">{meta.ressalva}</p>
        <p>Município sem dado aparece hachurado no mapa. Zero só aparece quando a fonte mediu zero.</p>
      </div>
    </details>
  );
}

export function SourceLine({ meta, importedAt }: { meta: IndicatorMeta; importedAt: string }) {
  return (
    <p className="text-xs leading-relaxed text-muted">
      Fonte: {meta.fonte.instituicao}, {meta.fonte.pesquisa},{" "}
      <a href={meta.fonte.url} target="_blank" rel="noreferrer" className="text-blue underline underline-offset-2">
        tabela {meta.fonte.tabela}
      </a>
      {meta.fonte.extra ? `, ${meta.fonte.extra}` : ""}. Referência {meta.ano}. Dados importados em {dateFmt.format(new Date(importedAt))}.
    </p>
  );
}
