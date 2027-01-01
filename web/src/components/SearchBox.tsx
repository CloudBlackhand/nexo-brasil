"use client";

import { useId, useMemo, useState } from "react";
import type { Municipio } from "@/lib/data";
import { label, search } from "@/lib/search";

type Props = {
  index: Municipio[];
  label: string;
  placeholder: string;
  accent: "green" | "blue";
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

  const ring = accent === "green" ? "focus:border-green" : "focus:border-blue";

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="mb-1 block text-xs font-medium uppercase tracking-wide text-muted">
        {fieldLabel}
      </label>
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
        className={`w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm text-fg placeholder:text-muted/70 focus:outline-none ${ring}`}
      />
      {expanded && (
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label={`Sugestões para ${fieldLabel}`}
          className="absolute z-30 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-line bg-surface-2 py-1 shadow-xl"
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
                className={`flex cursor-pointer justify-between px-3 py-2 text-sm ${i === active ? "bg-line" : ""}`}
              >
                <span>{m.nome}</span>
                <span className="font-mono text-xs text-muted">{m.uf}</span>
                <span className="sr-only">{label(m)}</span>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
