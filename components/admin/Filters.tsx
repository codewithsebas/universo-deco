"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search } from "lucide-react";
import { Spinner } from "./ui";

function useUrlState() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();
  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    if (!("page" in patch)) next.delete("page");
    const qs = next.toString();
    start(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  };
  return { params, set, pending };
}

export function FilterBar({ placeholder = "Buscar…", selects = [], children, search = true }: {
  placeholder?: string;
  search?: boolean;
  selects?: { name: string; label: string; options: { value: string; label: string }[] }[];
  children?: React.ReactNode;
}) {
  const { params, set, pending } = useUrlState();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => {
      if ((params.get("q") ?? "") !== q.trim()) set({ q: q.trim() || null });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="flex flex-col gap-2 border-b border-line p-3 sm:flex-row sm:items-center">
      {search ? <label className="relative flex-1">
        <span className="sr-only">{placeholder}</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          className="h-10 w-full rounded-xl border border-line bg-cream pl-9 pr-9 text-sm outline-none transition focus:border-gold focus:bg-paper"
        />
        {pending && <Spinner className="absolute right-3 top-3 text-gold" />}
      </label> : <div className="flex-1">{pending && <Spinner className="text-gold" />}</div>}
      {selects.map((s) => (
        <label key={s.name} className="flex items-center">
          <span className="sr-only">{s.label}</span>
          <select
            value={params.get(s.name) ?? ""}
            onChange={(e) => set({ [s.name]: e.target.value || null })}
            className="h-10 rounded-xl border border-line bg-cream px-3 text-sm outline-none transition focus:border-gold"
          >
            <option value="">{s.label}</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
      ))}
      {children}
    </div>
  );
}

export function DateRange({ from, to }: { from: string; to: string }) {
  const { set, pending } = useUrlState();
  const presets = [
    { label: "Hoy", days: 0 },
    { label: "7 días", days: 6 },
    { label: "30 días", days: 29 },
    { label: "90 días", days: 89 },
  ];
  const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(d);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {presets.map((p) => (
        <button
          key={p.label}
          type="button"
          onClick={() => {
            const end = new Date();
            const start = new Date(end.getTime() - p.days * 86400000);
            set({ desde: ymd(start), hasta: ymd(end) });
          }}
          className="press rounded-full border border-line bg-paper px-3 py-1.5 text-xs hover:border-ink/40"
        >
          {p.label}
        </button>
      ))}
      <input type="date" value={from} max={to} onChange={(e) => e.target.value && set({ desde: e.target.value })} aria-label="Desde" className="h-9 rounded-xl border border-line bg-paper px-2 text-sm outline-none focus:border-gold" />
      <span className="text-muted">—</span>
      <input type="date" value={to} min={from} onChange={(e) => e.target.value && set({ hasta: e.target.value })} aria-label="Hasta" className="h-9 rounded-xl border border-line bg-paper px-2 text-sm outline-none focus:border-gold" />
      {pending && <Spinner className="text-gold" />}
    </div>
  );
}
