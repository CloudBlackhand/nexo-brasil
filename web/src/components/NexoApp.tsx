"use client";

import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { loadCore, type IndicatorMeta, type Manifest, type Municipio, type Values } from "@/lib/data";
import { pct } from "@/lib/indicator";
import { label } from "@/lib/search";
import { parseState, serializeState, type AppState } from "@/lib/url-state";
import AccessibleTable from "./AccessibleTable";
import CityCard from "./CityCard";
import CompareCard from "./CompareCard";
import Legend from "./Legend";
import MethodNote, { SourceLine } from "./MethodNote";
import SearchBox from "./SearchBox";

const MapView = dynamic(() => import("./MapView"), { ssr: false });

type Core = { manifest: Manifest; municipios: Municipio[]; values: Values; meta: IndicatorMeta };
type Slot = "a" | "b";

export default function NexoApp() {
  const sp = useSearchParams();
  const [core, setCore] = useState<Core | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initialQuery] = useState(() => sp.toString());
  const [state, setState] = useState<AppState>(() => parseState(sp));
  const [warnings, setWarnings] = useState<string[]>([]);
  const [view, setView] = useState<"mapa" | "tabela">("mapa");
  const [sheetOpen, setSheetOpen] = useState(true);
  const [nextSlot, setNextSlot] = useState<Slot>("a");
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadCore()
      .then((c) => {
        if (cancelled) return;
        const parsed = parseState(new URLSearchParams(initialQuery), new Set(c.municipios.map((m) => m.codigo)));
        setCore(c);
        setState({ a: parsed.a, b: parsed.b, ind: parsed.ind, ano: parsed.ano });
        setWarnings(parsed.warnings);
        setNextSlot(parsed.a ? "b" : "a");
      })
      .catch((e) => !cancelled && setLoadError(String(e)));
    return () => {
      cancelled = true;
    };
  }, [initialQuery]);

  useEffect(() => {
    if (!core) return;
    const q = serializeState(state);
    if (window.location.search.slice(1) !== q) window.history.replaceState(null, "", `?${q}`);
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

  return (
    <div className="relative h-dvh w-full overflow-hidden">
      <main id="conteudo" className="absolute inset-0">
        {core && view === "mapa" && <MapView values={core.values} byCode={byCode} a={state.a} b={state.b} onPick={onPick} />}
        {core && view === "tabela" && (
          <div className="absolute inset-0 overflow-hidden pb-[52dvh] md:pb-0">
            <AccessibleTable municipios={core.municipios} values={core.values} a={state.a} b={state.b} onSet={setSlot} />
          </div>
        )}
      </main>

      <aside
        aria-label="Painel de consulta"
        className={`absolute inset-x-0 bottom-0 z-20 flex flex-col rounded-t-2xl border-t border-line bg-surface shadow-2xl transition-[max-height] duration-300 md:inset-y-3 md:left-3 md:right-auto md:w-[388px] md:max-h-none md:rounded-2xl md:border ${
          sheetOpen ? "max-h-[52dvh]" : "max-h-[76px]"
        }`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div>
            <p className="text-sm font-semibold">
              Nexo <span className="text-green">Brasil</span>
            </p>
            <p className="text-[11px] text-muted">Projeto independente. Não é um site oficial do IBGE.</p>
          </div>
          <button
            type="button"
            onClick={() => setSheetOpen((o) => !o)}
            aria-expanded={sheetOpen}
            aria-controls="painel-conteudo"
            className="rounded-lg border border-line px-3 py-1.5 text-xs md:hidden"
          >
            {sheetOpen ? "Recolher" : "Abrir painel"}
          </button>
        </div>

        <div id="painel-conteudo" className={`min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 ${sheetOpen ? "" : "hidden md:block"}`}>
          <h1 className="text-lg font-semibold leading-snug">Quantos domicílios da sua cidade têm ligação à rede geral de água? E na cidade ao lado?</h1>

          {warnings.length > 0 && (
            <div role="status" className="rounded-lg border border-yellow-500/40 bg-yellow-500/10 p-3 text-xs text-yellow-100">
              <ul className="space-y-1">
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
              <button type="button" onClick={() => setWarnings([])} className="mt-2 underline">
                Fechar aviso
              </button>
            </div>
          )}

          {loadError && (
            <p role="alert" className="text-sm text-red-300">
              Não foi possível carregar os dados. Tente recarregar a página.
            </p>
          )}

          {!core && !loadError && (
            <p className="text-sm text-muted" role="status">
              Carregando dados do Censo 2022…
            </p>
          )}

          {core && (
            <>
              <div className="rounded-lg border border-line bg-bg p-3">
                <p className="text-xs uppercase tracking-wide text-muted">Indicador</p>
                <p className="mt-0.5 text-sm font-medium">
                  {core.meta.nome}, <span className="font-mono">{core.meta.ano}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted">Dado: {core.meta.fonte.instituicao}</p>
                <div className="mt-3">
                  <Legend />
                </div>
              </div>

              <div className="space-y-2">
                {a ? (
                  <CityCard m={a} pair={core.values[a.codigo]} accent="green" slotLabel="Sua cidade" onRemove={() => setSlot("a", null)} />
                ) : (
                  <SearchBox index={core.municipios} label="Sua cidade" placeholder="Digite o nome, ex: Campinas" accent="green" exclude={state.b} onSelect={(m) => setSlot("a", m.codigo)} />
                )}
                {b ? (
                  <CityCard m={b} pair={core.values[b.codigo]} accent="blue" slotLabel="Comparar com" onRemove={() => setSlot("b", null)} />
                ) : (
                  <SearchBox index={core.municipios} label="Comparar com" placeholder="Outra cidade, ex: Sumaré" accent="blue" exclude={state.a} onSelect={(m) => setSlot("b", m.codigo)} />
                )}
                {!a && !b && <p className="text-xs text-muted">Você também pode clicar em um município no mapa.</p>}
              </div>

              {a && b && <CompareCard a={a} b={b} va={pct(core.values[a.codigo])} vb={pct(core.values[b.codigo])} />}

              {(a || b) && (
                <div>
                  <button type="button" onClick={copyLink} className="w-full rounded-lg bg-green px-3 py-2 text-sm font-semibold text-bg hover:brightness-110">
                    Copiar link {a && b ? "da comparação" : `de ${label((a ?? b)!)}`}
                  </button>
                  <p aria-live="polite" className="mt-1 min-h-4 break-all text-xs text-muted">
                    {copied}
                  </p>
                </div>
              )}

              <MethodNote meta={core.meta} />

              <button
                type="button"
                onClick={() => setView((v) => (v === "mapa" ? "tabela" : "mapa"))}
                aria-pressed={view === "tabela"}
                className="w-full rounded-lg border border-line px-3 py-2 text-sm hover:bg-line"
              >
                {view === "mapa" ? "Desativar mapa e ver tabela" : "Voltar para o mapa"}
              </button>

              <SourceLine meta={core.meta} importedAt={core.manifest.importado_em} />
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
