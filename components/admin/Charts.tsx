"use client";

import { useState } from "react";
import { formatCOP, formatNumber } from "@/lib/format";

const compact = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("es-CO", { maximumFractionDigits: 1 })} M` : n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n);

function niceMax(v: number) {
  if (v <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}

const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** Ingresos por día: columnas de una sola serie con tooltip y vista de tabla. */
export function RevenueColumns({ series }: { series: { day: string; revenue: number; orders: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const max = niceMax(Math.max(...series.map((s) => s.revenue), 0));
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const labelEvery = Math.max(1, Math.ceil(series.length / 6));
  const total = series.reduce((a, s) => a + s.revenue, 0);
  const empty = total === 0;

  return (
    <div>
      <div className="relative flex h-56 gap-3">
        <div className="relative w-12 shrink-0 text-right text-[11px] tabular-nums text-muted">
          {(empty ? [0] : ticks).map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / max) * 100}%`, transform: "translateY(50%)" }}>
              {compact(t)}
            </span>
          ))}
        </div>
        <div className="relative flex-1" onMouseLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-line" style={{ bottom: `${(t / max) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {series.map((s, i) => (
              <button
                key={s.day}
                type="button"
                onMouseEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                aria-label={`${dayLabel(s.day)}: ${formatCOP(s.revenue)}, ${s.orders} pedidos`}
                className="group flex h-full flex-1 items-end justify-center outline-none"
              >
                <span
                  className={`animate-grow-up block w-full max-w-6 rounded-t-[4px] transition-[height,background-color] duration-500 ${hover === i ? "bg-gold-dark" : "bg-gold"} ${s.revenue === 0 ? "opacity-0" : ""}`}
                  style={{ height: `${(s.revenue / max) * 100}%`, minHeight: s.revenue > 0 ? 3 : 0, animationDelay: `${Math.min(i * 12, 400)}ms` }}
                />
              </button>
            ))}
          </div>
          {empty && (
            <div className="absolute inset-0 grid place-items-center">
              <span className="rounded-full border border-line bg-paper px-4 py-1.5 text-sm text-muted">Sin ventas pagadas en este periodo</span>
            </div>
          )}
          {hover !== null && series[hover] && (
            <div
              className="animate-in fade-in-0 zoom-in-95 pointer-events-none absolute -top-2 duration-150 z-10 -translate-x-1/2 -translate-y-full rounded-xl border border-line bg-paper px-3 py-2 text-xs shadow-lg"
              style={{ left: `${((hover + 0.5) / series.length) * 100}%` }}
              role="tooltip"
            >
              <div className="font-medium">{dayLabel(series[hover].day)}</div>
              <div className="tabular-nums">{formatCOP(series[hover].revenue)}</div>
              <div className="text-muted">{series[hover].orders} {series[hover].orders === 1 ? "pedido" : "pedidos"}</div>
            </div>
          )}
        </div>
      </div>
      <div className="relative ml-[60px] mt-2 h-4 text-[10.5px] text-muted" aria-hidden>
        {series.map((s, i) =>
          i % labelEvery === 0 ? (
            <span key={s.day} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((i + 0.5) / series.length) * 100}%` }}>
              {dayLabel(s.day)}
            </span>
          ) : null,
        )}
      </div>
      <details className="mt-3 text-xs text-muted">
        <summary className="cursor-pointer select-none hover:text-ink">Ver como tabla</summary>
        <table className="mt-2 w-full max-w-md text-left">
          <thead>
            <tr className="border-b border-line">
              <th className="py-1 font-medium">Día</th>
              <th className="py-1 text-right font-medium">Pedidos</th>
              <th className="py-1 text-right font-medium">Ingresos</th>
            </tr>
          </thead>
          <tbody>
            {series.map((s) => (
              <tr key={s.day} className="border-b border-line/60">
                <td className="py-1">{dayLabel(s.day)}</td>
                <td className="py-1 text-right tabular-nums">{s.orders}</td>
                <td className="py-1 text-right tabular-nums">{formatCOP(s.revenue)}</td>
              </tr>
            ))}
            <tr>
              <td className="py-1 font-medium text-ink">Total</td>
              <td />
              <td className="py-1 text-right font-medium tabular-nums text-ink">{formatCOP(total)}</td>
            </tr>
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** Ranking horizontal de una sola serie (un número al final de cada barra). */
export function BarList({ items, format = "cop" }: { items: { label: string; sub?: string; value: number }[]; format?: "cop" | "units" }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  const fmt = (n: number) => (format === "cop" ? formatCOP(n) : formatNumber(n));
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label} className="group" title={`${it.label}: ${fmt(it.value)}`}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate">
              {it.label}
              {it.sub && <span className="ml-2 text-xs text-muted">{it.sub}</span>}
            </span>
            <span className="shrink-0 tabular-nums text-ink">{fmt(it.value)}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-sand">
            <div className="animate-grow-right h-full rounded-full bg-gold transition-[width,background-color] duration-700 group-hover:bg-gold-dark" style={{ width: `${(it.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
