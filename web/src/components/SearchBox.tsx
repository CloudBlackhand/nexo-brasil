"use client";

import { useId, useMemo, useState } from "react";
import type { Municipio } from "@/lib/data";
import { label, search } from "@/lib/search";

type Props = {
  index: Municipio[];
  label: string;
  placeholder: string;
  accent: "a" | "b";
  onSelect: (m: Municipio) => void;
  exclude?: string | null;
  onFocus?: () => void;
};

export default function SearchBox({ index, label: fieldLabel, placeholder, accent, onSelect, exclude, onFocus }: Props) {
  const id = useId();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => search(index, q).filter((m) => m.codigo !== exclude), [index, q, exclude]);
  const expanded = open && q.trim().length > 0;

  const choose = (m: Municipio) => {
    onSelect(m);
    setQ("");
    setOpen(false);
    setActive(0);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && expanded && results[active]) {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const ring = accent === "a" ? "focus:border-a focus:ring-a/30" : "focus:border-b focus:ring-b/30";

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="mb-1 block text-sm font-semibold text-fg">
        {fieldLabel}
      </label>
      <svg aria-hidden viewBox="0 0 20 20" className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-muted">
        <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="2" fill="none" />
        <path d="M13 13l4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <input
        id={`${id}-input`}
        type="text"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={`${id}-list`}
        aria-autocomplete="list"
        aria-activedescendant={expanded && results[active] ? `${id}-opt-${results[active].codigo}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          setActive(0);
        }}
        onFocus={() => {
          setOpen(true);
          onFocus?.();
        }}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        className={`h-10 w-full rounded-md border border-[#888] bg-surface pl-9 pr-3 text-sm text-fg placeholder:italic placeholder:text-muted focus:outline-none focus:ring-4 ${ring}`}
      />
      {expanded && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={`Sugestões para ${fieldLabel}`}
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-md border border-line bg-surface py-1 shadow-[0_4px_12px_rgba(51,51,51,0.2)]"
        >
          {results.length === 0 ? (
            <li className="px-3 py-2 text-sm text-muted" role="option" aria-selected={false} aria-disabled>
              Nenhum município encontrado
            </li>
          ) : (
            results.map((m, i) => (
              <li
                key={m.codigo}
                id={`${id}-opt-${m.codigo}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault();
                  choose(m);
                }}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer justify-between px-3 py-2 text-sm ${i === active ? "bg-primary-light text-primary-darker" : ""}`}
              >
                <span>{m.nome}</span>
                <span className="text-xs font-semibold text-muted">{m.uf}</span>
                <span className="sr-only">{label(m)}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
