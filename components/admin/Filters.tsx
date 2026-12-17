"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { CalendarDays, Search, X } from "lucide-react";
import type { DateRange as DayRange } from "react-day-picker";
import { es } from "react-day-picker/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Spinner } from "./ui";

/** Radix Select no admite el valor vacío: se usa este marcador para "sin filtro". */
const ALL = "__todos__";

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
      {search ? (
        <label className="relative flex-1">
          <span className="sr-only">{placeholder}</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} className="h-10 bg-cream pl-9 pr-9 focus-visible:bg-paper" />
          {q && !pending && (
            <button type="button" onClick={() => setQ("")} className="animate-in fade-in-0 zoom-in-75 absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-sand hover:text-ink" aria-label="Limpiar búsqueda">
              <X className="size-3.5" />
            </button>
          )}
          {pending && <Spinner className="absolute right-3 top-3 text-ink" />}
        </label>
      ) : (
        <div className="flex-1">{pending && <Spinner className="text-ink" />}</div>
      )}
      {selects.map((s) => (
        <Select key={s.name} value={params.get(s.name) || ALL} onValueChange={(v) => set({ [s.name]: v === ALL ? null : v })}>
          <SelectTrigger aria-label={s.label} className="min-w-44 bg-cream data-[size=default]:h-10 data-[state=open]:bg-paper">
            <SelectValue placeholder={s.label} />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectItem value={ALL}>{s.label}</SelectItem>
            {s.options.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ))}
      {children}
    </div>
  );
}

const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(d);
const parseYmd = (v: string) => {
  const [y, m, d] = v.split("-").map(Number);
  return new Date(y, m - 1, d);
};
const localYmd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shortDate = new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short" });

const PRESETS = [
  { label: "Hoy", days: 0 },
  { label: "7 días", days: 6 },
  { label: "30 días", days: 29 },
  { label: "90 días", days: 89 },
];

export function DateRange({ from, to }: { from: string; to: string }) {
  const { set, pending } = useUrlState();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DayRange | undefined>();
  const [now] = useState(() => Date.now());
  const active = PRESETS.find((p) => to === ymd(new Date(now)) && ymd(new Date(now - p.days * 86400000)) === from)?.label ?? "";
  const range: DayRange = { from: parseYmd(from), to: parseYmd(to) };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={active}
        onValueChange={(label) => {
          const p = PRESETS.find((x) => x.label === label);
          if (!p) return;
          const end = new Date();
          set({ desde: ymd(new Date(end.getTime() - p.days * 86400000)), hasta: ymd(end) });
        }}
        className="rounded-full bg-paper"
      >
        {PRESETS.map((p) => (
          <ToggleGroupItem key={p.label} value={p.label} className="px-3 text-xs data-[state=on]:bg-ink data-[state=on]:text-white">
            {p.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <Popover
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) setDraft(range);
        }}
      >
        <PopoverTrigger asChild>
          <Button variant="outline" size="sm" className="bg-paper font-normal">
            <CalendarDays />
            <span className="tabular-nums">
              {shortDate.format(range.from!)} – {shortDate.format(range.to!)}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-auto rounded-2xl p-0">
          <Calendar
            mode="range"
            locale={es}
            numberOfMonths={2}
            defaultMonth={draft?.from}
            selected={draft}
            disabled={{ after: new Date() }}
            onSelect={(r) => {
              setDraft(r);
              if (r?.from && r.to && r.from.getTime() !== r.to.getTime()) {
                set({ desde: localYmd(r.from), hasta: localYmd(r.to) });
                setOpen(false);
              }
            }}
          />
        </PopoverContent>
      </Popover>
      {pending && <Spinner className="text-ink" />}
    </div>
  );
}
