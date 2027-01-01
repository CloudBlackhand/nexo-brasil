"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { indicatorById, loadCore, loadValues, type Boletim, type IndicatorMeta, type Manifest, type Municipio, type Populacao, type Values } from "@/lib/data";
import { pct, rankings } from "@/lib/indicator";
import { label } from "@/lib/search";
import { parseState, serializeState, type AppState } from "@/lib/url-state";
import AccessibleTable from "./AccessibleTable";
import CityCard from "./CityCard";
import CompareCard from "./CompareCard";
import Legend from "./Legend";
import MethodNote, { SourceLine } from "./MethodNote";
import SearchBox from "./SearchBox";
import SiteHeader from "./SiteHeader";

const MapView = dynamic(() => import("./MapView"), { ssr: false });

type Core = { manifest: Manifest; municipios: Municipio[]; populacao: Populacao; boletim: Boletim };
type Slot = "a" | "b";

const EMPTY_VALUES: Values = {};

const GROUPS: [string, string[]][] = [
  ["Saneamento", ["agua-rede-geral", "agua-canalizada", "esgoto", "lixo", "banheiro"]],
  ["Educação", ["superior-completo", "analfabetismo", "ideb-anos-iniciais"]],
  ["Saúde", ["mortalidade-infantil"]],
  ["Gestão pública", ["ifgf"]],
];

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <h2 id={id} className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-dark">
        <span aria-hidden className="h-3.5 w-1 rounded-full bg-primary" />
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function NexoApp() {
  const sp = useSearchParams();
  const [initialQuery] = useState(() => sp.toString());
  const [state, setState] = useState<AppState>(() => parseState(sp));
  const [core, setCore] = useState<Core | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [view, setView] = useState<"mapa" | "tabela">("mapa");
  const [sheetOpen, setSheetOpen] = useState(true);
  const [nextSlot, setNextSlot] = useState<Slot>("a");
  const [copied, setCopied] = useState<string | null>(null);
  const valuesCache = useRef(new Map<string, Values>());
  const [loaded, setLoaded] = useState<{ ind: string; values: Values } | null>(null);
  const [valuesError, setValuesError] = useState(false);
  const [retryTick, setRetryTick] = useState(0);
  const retriedFor = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCore()
      .then((c) => {
        if (cancelled) return;
        const inds = new Set(c.manifest.indicadores.map((i) => i.id));
        const parsed = parseState(new URLSearchParams(initialQuery), new Set(c.municipios.map((m) => m.codigo)), inds);
        setCore(c);
        setState({ a: parsed.a, b: parsed.b, ind: parsed.ind });
        setWarnings(parsed.warnings);
        setNextSlot(parsed.a ? "b" : "a");
      })
      .catch((e) => !cancelled && setLoadError(String(e)));
    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  const meta: IndicatorMeta | undefined = core ? indicatorById(core.manifest, state.ind) ?? core.manifest.indicadores[0] : undefined;

  useEffect(() => {
    if (!meta) return;
    const apply = (v: Values) => {
      retriedFor.current = null;
      setLoaded({ ind: meta.id, values: v });
      setValuesError(false);
    };
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cached = valuesCache.current.get(meta.id);
    (cached ? Promise.resolve(cached) : loadValues(meta))
      .then((v) => {
        valuesCache.current.set(meta.id, v);
        if (!cancelled) apply(v);
      })
      .catch(() => {
        if (cancelled) return;
        if (retriedFor.current !== meta.id) {
          retriedFor.current = meta.id;
          timer = setTimeout(() => setRetryTick((t) => t + 1), 2000);
        } else {
          setValuesError(true);
        }
      });
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [meta, retryTick]);

  useEffect(() => {
    if (!core) return;
    const q = serializeState(state);
    if (window.location.search.slice(1) !== q) window.history.replaceState(null, "", q ? `?${q}` : window.location.pathname);
  }, [state, core]);

  const byCode = useMemo(() => new Map((core?.municipios ?? []).map((m) => [m.codigo, m])), [core]);

  const setSlot = useCallback((slot: Slot, codigo: string | null) => {
    setState((s) => {
      const other = slot === "a" ? s.b : s.a;
      if (codigo && codigo === other) return s;
      return { ...s, [slot]: codigo };
    });
    if (codigo) setNextSlot(slot === "a" ? "b" : "a");
  }, []);

  const onPick = useCallback(
    (codigo: string) => {
      if (codigo === state.a || codigo === state.b) return;
      setSlot(!state.a ? "a" : !state.b ? "b" : nextSlot, codigo);
      setSheetOpen(true);
    },
    [state.a, state.b, nextSlot, setSlot],
  );

  const copyLink = async () => {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Link copiado. Quem abrir vai ver a mesma comparação.");
    } catch {
      setCopied(`Copie o link: ${url}`);
    }
    setTimeout(() => setCopied(null), 4000);
  };

  const a = state.a ? byCode.get(state.a) : undefined;
  const b = state.b ? byCode.get(state.b) : undefined;
  const values = loaded && meta && loaded.ind === meta.id ? loaded.values : null;
  const ready = !!(core && meta && values);
  const rank = useMemo(
    () => (values && meta ? rankings(values, (c) => byCode.get(c)?.uf, meta.fator, meta.invertida) : null),
    [values, meta, byCode],
  );

  const viewToggle = (
    <div role="group" aria-label="Forma de visualização" className="flex rounded-full border border-primary p-0.5">
      {(["mapa", "tabela"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => setView(v)}
          className={`rounded-full px-3 py-1 text-sm font-semibold capitalize transition-colors md:px-4 ${view === v ? "bg-primary text-white" : "text-primary hover:bg-primary-light"}`}
        >
          {v === "mapa" ? "Mapa" : "Tabela"}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden">
      <SiteHeader current="painel">{viewToggle}</SiteHeader>

      <div className="relative min-h-0 flex-1 md:flex">
        <aside
          aria-label="Painel de consulta"
          className={`absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-xl border-t border-line bg-bg shadow-[0_-4px_16px_rgba(51,51,51,0.18)] transition-[max-height] duration-300 md:static md:order-first md:max-h-none md:w-[420px] md:shrink-0 md:rounded-none md:border-r md:border-t-0 md:shadow-none ${
            sheetOpen ? "max-h-[55dvh]" : "max-h-[60px]"
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2.5 md:hidden">
            <span aria-hidden className="absolute left-1/2 top-1.5 h-1 w-10 -translate-x-1/2 rounded-full bg-line" />
            <p className="text-sm font-bold text-primary-darker">{meta?.nome_curto ?? "Painel"}</p>
            <button
              type="button"
              onClick={() => setSheetOpen((o) => !o)}
              aria-expanded={sheetOpen}
              aria-controls="painel-conteudo"
              className="rounded-full border border-primary px-3 py-1 text-xs font-semibold text-primary"
            >
              {sheetOpen ? "Recolher" : "Abrir painel"}
            </button>
          </div>

          <div id="painel-conteudo" className={`min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 md:px-5 ${sheetOpen ? "" : "hidden md:block"}`}>
            {warnings.length > 0 && (
              <div role="status" className="rounded-md border-l-4 border-warn-line bg-warn-bg p-3 text-sm">
                <p className="font-bold">Atenção</p>
                <ul className="mt-1 space-y-1">
                  {warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
                <button type="button" onClick={() => setWarnings([])} className="mt-2 font-semibold text-primary underline">
                  Fechar aviso
                </button>
              </div>
            )}

            {loadError && (
              <p role="alert" className="rounded-md border-l-4 border-danger bg-[#FDE0DB] p-3 text-sm">
                Não foi possível carregar os dados. Tente recarregar a página.
              </p>
            )}

            {!core && !loadError && (
              <p className="text-sm text-muted" role="status">
                Carregando dados…
              </p>
            )}

            {core && meta && (
              <>
                <Section title="Indicador" id="sec-indicador">
                  <div>
                    <label htmlFor="indicador" className="mb-1 block text-sm font-semibold">
                      Escolha o indicador
                    </label>
                    <div className="relative">
                      <select
                        id="indicador"
                        value={meta.id}
                        onChange={(e) => setState((s) => ({ ...s, ind: e.target.value }))}
                        className="h-10 w-full appearance-none rounded-md border border-[#888] bg-surface pl-3 pr-9 text-sm font-medium focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/30"
                      >
                        {GROUPS.map(([grupo, ids]) => (
                          <optgroup key={grupo} label={grupo}>
                            {ids
                              .map((id) => indicatorById(core.manifest, id))
                              .filter((x): x is IndicatorMeta => !!x)
                              .map((i) => (
                                <option key={i.id} value={i.id}>
                                  {i.nome_curto}
                                </option>
                              ))}
                          </optgroup>
                        ))}
                      </select>
                      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-primary">
                        <path d="M5 8l5 5 5-5" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  </div>
                  <div className="rounded-md border border-line bg-surface p-4 shadow-[0_1px_4px_rgba(51,51,51,0.1)]">
                    <h1 className="text-lg font-bold leading-snug text-primary-darker">{meta.pergunta}</h1>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                      <span className="rounded-full bg-primary-light px-2 py-0.5 text-primary-dark">{meta.fonte.instituicao}</span>
                      <span className="rounded-full bg-surface-2 px-2 py-0.5 text-fg">Referência {meta.ano}</span>
                    </div>
                    <div className="mt-3 md:hidden">
                      <Legend meta={meta} />
                    </div>
                  </div>
                </Section>

                {valuesError && (
                  <div role="alert" className="rounded-md border-l-4 border-danger bg-[#FDE0DB] p-3 text-sm">
                    <p>Não foi possível carregar esse indicador.</p>
                    <button
                      type="button"
                      onClick={() => {
                        retriedFor.current = null;
                        setValuesError(false);
                        setRetryTick((t) => t + 1);
                      }}
                      className="mt-1.5 font-semibold text-primary underline"
                    >
                      Tentar novamente
                    </button>
                  </div>
                )}

                {ready ? (
                  <Section title="Municípios" id="sec-municipios">
                    <div className="space-y-3">
                      {a ? (
                        <CityCard
                          m={a}
                          entry={values[a.codigo]}
                          meta={meta}
                          populacao={core.populacao[a.codigo]}
                          boletim={core.boletim[a.codigo]}
                          ranking={rank?.byCode.get(a.codigo)}
                          mediana={rank?.mediana ?? null}
                          slot="a"
                          slotLabel="Sua cidade"
                          onRemove={() => setSlot("a", null)}
                        />
                      ) : (
                        <SearchBox index={core.municipios} label="Sua cidade" placeholder="Digite o nome, ex: Campinas" accent="a" exclude={state.b} onSelect={(m) => setSlot("a", m.codigo)} />
                      )}
                      {b ? (
                        <CityCard
                          m={b}
                          entry={values[b.codigo]}
                          meta={meta}
                          populacao={core.populacao[b.codigo]}
                          boletim={core.boletim[b.codigo]}
                          ranking={rank?.byCode.get(b.codigo)}
                          mediana={rank?.mediana ?? null}
                          slot="b"
                          slotLabel="Comparar com"
                          onRemove={() => setSlot("b", null)}
                        />
                      ) : (
                        <SearchBox index={core.municipios} label="Comparar com" placeholder="Outra cidade, ex: Sumaré" accent="b" exclude={state.a} onSelect={(m) => setSlot("b", m.codigo)} />
                      )}
                      {!a && !b && <p className="text-xs text-muted">Você também pode clicar em um município no mapa.</p>}
                    </div>

                    {a && b && <CompareCard a={a} b={b} va={pct(values[a.codigo], meta.fator)} vb={pct(values[b.codigo], meta.fator)} meta={meta} />}

                    {(a || b) && (
                      <div>
                        <button
                          type="button"
                          onClick={copyLink}
                          className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark"
                        >
                          <svg aria-hidden viewBox="0 0 20 20" className="h-4 w-4">
                            <path d="M8 12l4-4M7 9l-2 2a3 3 0 004 4l2-2M13 11l2-2a3 3 0 00-4-4L9 7" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" />
                          </svg>
                          Copiar link {a && b ? "da comparação" : `de ${label((a ?? b)!)}`}
                        </button>
                        <p aria-live="polite" className="mt-1 min-h-4 break-all text-center text-xs text-muted">
                          {copied}
                        </p>
                      </div>
                    )}
                  </Section>
                ) : (
                  !valuesError && (
                    <p className="text-sm text-muted" role="status">
                      Carregando indicador…
                    </p>
                  )
                )}

                <Section title="Metodologia" id="sec-metodologia">
                  <MethodNote meta={meta} />
                  <SourceLine meta={meta} importedAt={core.manifest.importado_em} />
                </Section>
              </>
            )}
          </div>
        </aside>

        <main id="conteudo" className="absolute inset-0 md:relative md:flex-1">
          {core && meta && view === "mapa" && (
            <>
              <MapView values={values ?? EMPTY_VALUES} meta={meta} byCode={byCode} a={state.a} b={state.b} onPick={onPick} />
              <div className="pointer-events-none absolute bottom-8 left-4 z-10 hidden md:block">
                <div className="pointer-events-auto space-y-2">
                  {!values && !valuesError && (
                    <p role="status" className="rounded-md border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted shadow">
                      Carregando indicador…
                    </p>
                  )}
                  <Legend meta={meta} variant="overlay" />
                </div>
              </div>
            </>
          )}
          {ready && view === "tabela" && (
            <div className="absolute inset-0 overflow-hidden pb-[55dvh] md:pb-0">
              <AccessibleTable municipios={core.municipios} values={values} meta={meta} a={state.a} b={state.b} onSet={setSlot} />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
