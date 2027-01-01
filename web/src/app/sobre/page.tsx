import type { Metadata } from "next";
import Link from "next/link";
import manifestRaw from "../../../public/data/manifest.json";
import SiteHeader, { SiteFooter } from "@/components/SiteHeader";
import type { IndicatorMeta, Manifest } from "@/lib/data";

export const metadata: Metadata = {
  title: "Sobre os dados | Nexo Brasil",
  description: "Metodologia, fontes e validação dos indicadores municipais do Nexo Brasil.",
};

const manifest = manifestRaw as unknown as Manifest;
const dateFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "America/Sao_Paulo" });

const GROUPS: [string, string[]][] = [
  ["Saneamento", ["agua-rede-geral", "agua-canalizada", "esgoto", "lixo", "banheiro"]],
  ["Educação", ["superior-completo", "analfabetismo", "ideb-anos-iniciais"]],
  ["Saúde", ["mortalidade-infantil"]],
  ["Gestão pública", ["ifgf"]],
];

function IndicatorCard({ i }: { i: IndicatorMeta }) {
  return (
    <article id={i.id} className="rounded-md border border-line bg-surface p-5 shadow-[0_1px_4px_rgba(51,51,51,0.1)]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="text-lg font-bold text-primary-darker">{i.nome}</h3>
        <span className="rounded-full bg-primary-light px-2.5 py-0.5 text-xs font-semibold text-primary-dark">{i.fonte.instituicao}</span>
      </div>
      <p className="mt-2 text-sm">{i.definicao}</p>
      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="font-semibold">{i.tipo === "razao" ? "Numerador" : "Origem"}</dt>
        <dd>{i.numerador}</dd>
        <dt className="font-semibold">{i.tipo === "razao" ? "Denominador" : "Escala"}</dt>
        <dd>{i.denominador}</dd>
        <dt className="font-semibold">Referência</dt>
        <dd>{i.ano}</dd>
        <dt className="font-semibold">Leitura</dt>
        <dd>{i.invertida ? "Menor é melhor" : "Maior é melhor"}</dd>
        <dt className="font-semibold">Fonte</dt>
        <dd>
          {i.fonte.pesquisa},{" "}
          <a href={i.fonte.url} target="_blank" rel="noreferrer" className="font-semibold text-primary underline underline-offset-2">
            {/^\d+$/.test(i.fonte.tabela) ? `tabela ${i.fonte.tabela}` : i.fonte.tabela}
          </a>
        </dd>
      </dl>
      <p className="mt-4 rounded border-l-4 border-warn-line bg-warn-bg px-3 py-2 text-sm">{i.ressalva}</p>
    </article>
  );
}

export default function SobrePage() {
  const byId = new Map(manifest.indicadores.map((i) => [i.id, i]));
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader current="sobre" />
      <main id="conteudo" className="flex-1">
        <div className="border-b border-line bg-surface">
          <div className="mx-auto max-w-5xl px-6 py-8">
            <nav aria-label="Trilha de navegação" className="text-sm">
              <ol className="flex items-center gap-2 text-muted">
                <li>
                  <Link href="/" className="font-semibold text-primary hover:underline">
                    Painel
                  </Link>
                </li>
                <li aria-hidden>›</li>
                <li aria-current="page">Sobre os dados</li>
              </ol>
            </nav>
            <h1 className="mt-3 text-3xl font-extrabold text-primary-darker">Sobre os dados</h1>
            <p className="mt-2 max-w-3xl text-base text-muted">
              Como cada indicador é calculado, de onde vêm os números e quais cuidados tomar ao comparar municípios. Dados importados em{" "}
              {dateFmt.format(new Date(manifest.importado_em))}.
            </p>
          </div>
        </div>

        <div className="mx-auto max-w-5xl space-y-12 px-6 py-10">
          <section aria-labelledby="como" className="grid gap-4 md:grid-cols-3">
            <h2 id="como" className="sr-only">
              Como funciona
            </h2>
            {[
              ["Fontes oficiais", "Todos os números vêm de publicações oficiais do IBGE, do INEP e da FIRJAN, baixados direto das fontes."],
              ["Validação automática", "Antes de publicar, o sistema confere somas, totais nacionais e correspondência de municípios. Se algo falha, nada é atualizado."],
              ["Sem dado não é zero", "Município sem informação aparece hachurado. Zero só aparece quando a fonte mediu zero de fato."],
            ].map(([t, d]) => (
              <div key={t} className="rounded-md border-t-4 border-primary bg-surface p-5 shadow-[0_1px_4px_rgba(51,51,51,0.1)]">
                <h3 className="font-bold text-primary-darker">{t}</h3>
                <p className="mt-2 text-sm">{d}</p>
              </div>
            ))}
          </section>

          {GROUPS.map(([grupo, ids]) => (
            <section key={grupo} aria-labelledby={`g-${grupo}`} className="space-y-4">
              <h2 id={`g-${grupo}`} className="flex items-center gap-3 text-2xl font-bold text-primary-darker">
                <span aria-hidden className="h-6 w-1.5 rounded-full bg-primary" />
                {grupo}
              </h2>
              <div className="grid gap-4">
                {ids
                  .map((id) => byId.get(id))
                  .filter((x): x is IndicatorMeta => !!x)
                  .map((i) => (
                    <IndicatorCard key={i.id} i={i} />
                  ))}
              </div>
            </section>
          ))}

          <section aria-labelledby="geo" className="space-y-3">
            <h2 id="geo" className="flex items-center gap-3 text-2xl font-bold text-primary-darker">
              <span aria-hidden className="h-6 w-1.5 rounded-full bg-primary" />
              Mapa e população
            </h2>
            <p className="text-sm">
              O mapa usa a {manifest.malha.nome} do {manifest.malha.instituicao}, simplificada para carregar rápido. A população vem do{" "}
              {manifest.populacao.fonte.pesquisa}, tabela {manifest.populacao.fonte.tabela}. O ranking de cada município considera só quem tem dado publicado no indicador.
            </p>
          </section>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
