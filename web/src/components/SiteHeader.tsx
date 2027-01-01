import Link from "next/link";
import type { ReactNode } from "react";

export function Logo() {
  return (
    <svg aria-hidden viewBox="0 0 32 32" className="h-8 w-8 shrink-0">
      <rect width="32" height="32" rx="6" fill="#1351B4" />
      <rect x="7" y="17" width="4" height="8" rx="1" fill="#fff" />
      <rect x="14" y="11" width="4" height="14" rx="1" fill="#fff" />
      <rect x="21" y="7" width="4" height="18" rx="1" fill="#FFCD07" />
    </svg>
  );
}

export default function SiteHeader({ children, current }: { children?: ReactNode; current: "painel" | "sobre" }) {
  return (
    <header className="shrink-0">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-surface focus:px-3 focus:py-2 focus:text-primary focus:shadow"
      >
        Ir para o conteúdo
      </a>
      <div className="bg-primary-darker text-white">
        <div className="flex items-center justify-between gap-4 px-4 py-1.5 text-xs md:px-6">
          <p className="truncate">
            <strong className="font-semibold">Projeto independente</strong>
            <span className="hidden sm:inline"> com dados públicos oficiais. Não é um site do governo.</span>
          </p>
          <p className="hidden shrink-0 text-white/80 md:block">Fontes: IBGE · INEP · FIRJAN</p>
        </div>
      </div>
      <div className="border-b border-line bg-surface shadow-[0_1px_6px_rgba(51,51,51,0.12)]">
        <div className="flex items-center justify-between gap-4 px-4 py-2.5 md:px-6 md:py-3">
          <Link href="/" className="flex min-w-0 items-center gap-3 rounded">
            <Logo />
            <span className="min-w-0">
              <span className="block whitespace-nowrap text-lg font-bold leading-tight text-primary-darker md:text-xl">
                Nexo <span className="text-primary">Brasil</span>
              </span>
              <span className="hidden text-xs font-medium text-muted sm:block">Painel de indicadores municipais</span>
            </span>
          </Link>
          <nav aria-label="Navegação principal" className="flex shrink-0 items-center gap-1 sm:gap-2 md:gap-4">
            {children}
            <Link
              href={current === "sobre" ? "/" : "/sobre"}
              aria-label={current === "sobre" ? "Voltar ao painel" : "Sobre os dados"}
              className="whitespace-nowrap rounded px-2 py-1.5 text-sm font-semibold text-primary hover:bg-primary-light md:px-3"
            >
              <span className="sm:hidden">{current === "sobre" ? "Painel" : "Sobre"}</span>
              <span className="hidden sm:inline">{current === "sobre" ? "Voltar ao painel" : "Sobre os dados"}</span>
            </Link>
          </nav>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-primary-darker text-white">
      <div className="mx-auto grid max-w-5xl gap-8 px-6 py-10 text-sm md:grid-cols-3">
        <div>
          <div className="flex items-center gap-3">
            <Logo />
            <span className="text-lg font-bold">Nexo Brasil</span>
          </div>
          <p className="mt-3 text-white/80">Painel independente de indicadores municipais, feito com dados públicos oficiais.</p>
        </div>
        <div>
          <p className="font-semibold uppercase tracking-wide text-white/70">Fontes</p>
          <ul className="mt-2 space-y-1 text-white/90">
            <li>IBGE: Censo 2022, Registro Civil, malha municipal</li>
            <li>INEP/MEC: IDEB 2025</li>
            <li>FIRJAN: Índice de Gestão Fiscal 2025</li>
          </ul>
        </div>
        <div>
          <p className="font-semibold uppercase tracking-wide text-white/70">Aviso</p>
          <p className="mt-2 text-white/90">
            Este site não tem vínculo com o IBGE, o INEP, a FIRJAN ou qualquer órgão de governo. Código sob licença MIT, dados das respectivas instituições.
          </p>
        </div>
      </div>
    </footer>
  );
}
