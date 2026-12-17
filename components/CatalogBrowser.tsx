"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { SORTS, type SortKey } from "@/lib/types";
import { CloseIcon, SearchIcon } from "./Icons";

export const PRICE_RANGES = [
  { id: "0-500000", label: "Hasta $500.000" },
  { id: "500000-1500000", label: "$500.000 – $1.500.000" },
  { id: "1500000-3000000", label: "$1.500.000 – $3.000.000" },
  { id: "3000000-", label: "Más de $3.000.000" },
] as const;

export default function CatalogBrowser({ children, total }: { children: React.ReactNode; total: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    const qs = next.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };

  // Búsqueda mientras se escribe (con retardo).
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q.trim()) set({ q: q.trim() || null });
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const sort = (params.get("orden") as SortKey | null) ?? "relevancia";
  const price = params.get("precio");
  const inStock = params.get("disponibles") === "1";
  const hasFilters = Boolean(params.get("q") || price || inStock || params.get("orden"));

  const chip = (active: boolean) =>
    `press shrink-0 rounded-full border px-3.5 py-1.5 text-sm ${active ? "border-ink bg-ink text-white" : "border-line bg-paper text-ink/75 hover:border-ink/40"}`;

  return (
    <div>
      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Buscar en esta sección</span>
          <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar por nombre o referencia"
            className="w-full rounded-xl border border-transparent bg-cream py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-gold"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          <span className="shrink-0">Ordenar por</span>
          <select
            value={sort}
            onChange={(e) => set({ orden: e.target.value === "relevancia" ? null : e.target.value })}
            className="rounded-xl border border-line bg-cream px-3 py-2.5 text-sm text-ink outline-none transition focus:border-gold"
          >
            {Object.entries(SORTS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="no-scrollbar -mx-5 mt-3 flex items-center gap-2 overflow-x-auto px-5 lg:mx-0 lg:flex-wrap lg:px-0">
        {PRICE_RANGES.map((r) => (
          <button key={r.id} onClick={() => set({ precio: price === r.id ? null : r.id })} className={chip(price === r.id)} aria-pressed={price === r.id}>
            {r.label}
          </button>
        ))}
        <button onClick={() => set({ disponibles: inStock ? null : "1" })} className={chip(inStock)} aria-pressed={inStock}>
          Solo disponibles
        </button>
        {hasFilters && (
          <button
            onClick={() => {
              setQ("");
              start(() => router.replace(pathname, { scroll: false }));
            }}
            className="press inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-sm text-muted hover:text-ink"
          >
            <CloseIcon className="size-3.5" /> Limpiar filtros
          </button>
        )}
        <span className="ml-auto hidden shrink-0 text-sm text-muted lg:inline" aria-live="polite">
          {pending ? "Buscando…" : `${total} ${total === 1 ? "producto" : "productos"}`}
        </span>
      </div>

      <div className={`mt-8 transition-opacity duration-200 ${pending ? "pointer-events-none opacity-50" : ""}`} aria-busy={pending}>
        {children}
      </div>
    </div>
  );
}
