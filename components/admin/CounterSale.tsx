"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { CheckCircle2, Minus, Plus, ScanBarcode, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { lookupCode, searchProducts } from "@/lib/actions/inventory";
import { createCounterSale, quoteCounterSale } from "@/lib/actions/orders-admin";
import { formatCOP, orderNumber } from "@/lib/format";
import type { Quote } from "@/lib/types";
import { useKeyboardWedge } from "@/hooks/useKeyboardWedge";
import { EmptyState, Panel, Spinner } from "./ui";

type Line = { productId: string; name: string; sku: string; price: number; stock: number; image: string | null; qty: number };
type Hit = { id: string; name: string; sku: string; stock: number; price: number; image: string | null };

export default function CounterSale() {
  const [lines, setLines] = useState<Line[]>([]);
  const [term, setTerm] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searching, startSearch] = useTransition();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, startQuote] = useTransition();
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", document_id: "" });
  const [method, setMethod] = useState<"efectivo_local" | "transferencia">("efectivo_local");
  const [coupon, setCoupon] = useState("");
  const [received, setReceived] = useState("");
  const [saving, startSave] = useTransition();
  const [done, setDone] = useState<{ id: string; number: number; total: number } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const add = useCallback((p: Hit) => {
    if (p.stock <= 0) return void toast.error(`${p.name} está agotado`);
    setLines((ls) => {
      const ex = ls.find((l) => l.productId === p.id);
      if (ex) {
        if (ex.qty >= p.stock) {
          toast.error(`Solo hay ${p.stock} unidades de ${p.name}`);
          return ls;
        }
        return ls.map((l) => (l.productId === p.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...ls, { productId: p.id, name: p.name, sku: p.sku, price: p.price, stock: p.stock, image: p.image, qty: 1 }];
    });
  }, []);

  const scan = useCallback(
    async (code: string) => {
      const res = await lookupCode(code);
      if (!res.ok) return void toast.error(res.error);
      if (!res.data) return void toast.error(`El código ${code} no está asociado a ningún producto`);
      add({ id: res.data.id, name: res.data.name, sku: res.data.sku, stock: res.data.stock, price: res.data.price, image: res.data.image });
      toast.success(`${res.data.name} agregado`);
    },
    [add],
  );
  useKeyboardWedge(scan, { enabled: !done });

  // Búsqueda por nombre/SKU.
  useEffect(() => {
    const t = setTimeout(() => {
      startSearch(async () => {
        const res = await searchProducts(term);
        if (res.ok) setHits(res.data);
      });
    }, 200);
    return () => clearTimeout(t);
  }, [term]);

  // Cotización real (precios, stock y cupón) desde la base.
  useEffect(() => {
    if (!lines.length) return;
    const t = setTimeout(() => {
      startQuote(async () => {
        const res = await quoteCounterSale({ items: lines.map((l) => ({ productId: l.productId, qty: l.qty })), coupon });
        if (res.ok) setQuote(res.data);
        else toast.error(res.error);
      });
    }, 150);
    return () => clearTimeout(t);
  }, [lines, coupon]);

  const total = lines.length ? (quote?.total ?? 0) : 0;
  const change = Number(received) ? Number(received) - total : 0;
  const issues = lines.length ? (quote?.issues ?? []) : [];

  if (done) {
    return (
      <div className="animate-fade-up mx-auto max-w-lg rounded-3xl border border-line bg-paper p-10 text-center">
        <CheckCircle2 className="mx-auto size-14 text-success" />
        <h2 className="mt-4 font-serif text-3xl">Venta registrada</h2>
        <p className="mt-2 text-muted">
          {orderNumber(done.number)} por <span className="font-medium text-ink">{formatCOP(done.total)}</span>. El inventario ya se descontó.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Button asChild variant="outline"><Link href={`/panel/pedidos/${done.id}`}>Ver detalle</Link></Button>
          <Button
            onClick={() => {
              setDone(null);
              setLines([]);
              setQuote(null);
              setCustomer({ name: "", email: "", phone: "", document_id: "" });
              setCoupon("");
              setReceived("");
            }}
          >
            Nueva venta
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
      <div className="space-y-6">
        <Panel title="Agregar productos" description="Escanea con el lector USB o la cámara del escáner, o busca por nombre o SKU.">
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault();
              const t = term.trim();
              if (/^[0-9A-Za-z.\-]{4,64}$/.test(t) && !hits.some((h) => h.sku === t.toUpperCase())) {
                scan(t);
                setTerm("");
              } else if (hits[0]) {
                add(hits[0]);
                setTerm("");
              }
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input ref={searchRef} value={term} onChange={(e) => setTerm(e.target.value)} placeholder="Nombre, SKU o código de barras + Enter" className="h-11 pl-9" autoFocus />
            {searching && <Spinner className="absolute right-3 top-3.5 text-gold" />}
          </form>
          <ul className="mt-3 grid max-h-80 gap-2 overflow-y-auto sm:grid-cols-2">
            {hits.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  disabled={h.stock <= 0}
                  onClick={() => add(h)}
                  className="press flex w-full items-center gap-3 rounded-xl border border-line p-2 text-left hover:border-gold hover:bg-blush disabled:opacity-50"
                >
                  <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {h.image && <Image src={h.image} alt="" fill sizes="44px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-medium">{h.name}</div>
                    <div className="text-xs text-muted">{formatCOP(h.price)} · {h.stock > 0 ? `${h.stock} und.` : "Agotado"}</div>
                  </div>
                  <Plus className="size-4 text-gold" />
                </button>
              </li>
            ))}
          </ul>
        </Panel>

        <Panel title="Cliente (opcional)" description="Sin correo, la venta queda a nombre de “Cliente de mostrador”.">
          <div className="grid gap-3 sm:grid-cols-2">
            <Input placeholder="Nombre" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} aria-label="Nombre del cliente" />
            <Input placeholder="Cédula / NIT" value={customer.document_id} onChange={(e) => setCustomer({ ...customer, document_id: e.target.value })} aria-label="Documento" />
            <Input placeholder="Correo" type="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} aria-label="Correo" />
            <Input placeholder="Celular" inputMode="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} aria-label="Celular" />
          </div>
        </Panel>
      </div>

      <Panel title="Ticket" className="h-fit xl:sticky xl:top-6" bodyClassName="">
        {lines.length === 0 ? (
          <EmptyState icon={<ScanBarcode />} title="Ticket vacío" description="Escanea un código o elige un producto para empezar." />
        ) : (
          <ul className="divide-y divide-line">
            {lines.map((l) => {
              const issue = issues.find((i) => i.product_id === l.productId);
              return (
                <li key={l.productId} className="animate-fade-in flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-medium">{l.name}</div>
                    <div className="text-xs text-muted">{formatCOP(l.price)} · {l.sku}</div>
                    {issue && <div className="text-xs text-danger">{issue.message}</div>}
                  </div>
                  <div className="flex items-center rounded-full border border-line">
                    <button type="button" className="press grid size-8 place-items-center rounded-full disabled:opacity-30" aria-label="Restar" disabled={l.qty <= 1} onClick={() => setLines((ls) => ls.map((x) => (x.productId === l.productId ? { ...x, qty: x.qty - 1 } : x)))}><Minus className="size-3.5" /></button>
                    <span className="w-7 text-center text-sm tabular-nums">{l.qty}</span>
                    <button type="button" className="press grid size-8 place-items-center rounded-full disabled:opacity-30" aria-label="Sumar" disabled={l.qty >= l.stock} onClick={() => setLines((ls) => ls.map((x) => (x.productId === l.productId ? { ...x, qty: x.qty + 1 } : x)))}><Plus className="size-3.5" /></button>
                  </div>
                  <span className="w-24 text-right text-sm tabular-nums">{formatCOP(l.price * l.qty)}</span>
                  <button type="button" className="press grid size-8 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger" aria-label={`Quitar ${l.name}`} onClick={() => setLines((ls) => ls.filter((x) => x.productId !== l.productId))}><Trash2 className="size-4" /></button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="space-y-4 border-t border-line p-5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="pos-method">Medio de pago</Label>
              <select id="pos-method" value={method} onChange={(e) => setMethod(e.target.value as typeof method)} className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-gold">
                <option value="efectivo_local">Efectivo / datáfono</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pos-coupon">Cupón</Label>
              <Input id="pos-coupon" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="Opcional" />
            </div>
          </div>
          {coupon && quote?.coupon_error && <p className="text-xs text-danger">{quote.coupon_error}</p>}
          <dl className={`space-y-1.5 text-sm transition-opacity ${quoting ? "opacity-60" : ""}`}>
            <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="tabular-nums">{formatCOP(lines.length ? (quote?.subtotal ?? 0) : 0)}</dd></div>
            {lines.length > 0 && (quote?.discount ?? 0) > 0 && <div className="flex justify-between text-gold-dark"><dt>Descuento</dt><dd className="tabular-nums">−{formatCOP(quote?.discount ?? 0)}</dd></div>}
            <div className="flex justify-between border-t border-line pt-2 font-serif text-2xl"><dt>Total</dt><dd className="tabular-nums">{formatCOP(total)}</dd></div>
          </dl>
          {method === "efectivo_local" && (
            <div className="grid grid-cols-2 items-end gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="received">Recibido</Label>
                <Input id="received" inputMode="numeric" value={received} onChange={(e) => setReceived(e.target.value.replace(/\D/g, ""))} placeholder="Efectivo" />
              </div>
              <div className="rounded-xl bg-cream px-3 py-2 text-sm">
                <div className="text-xs text-muted">Cambio</div>
                <div className={`font-medium tabular-nums ${change < 0 ? "text-danger" : ""}`}>{received ? formatCOP(change) : "—"}</div>
              </div>
            </div>
          )}
          <Button
            variant="gold"
            className="h-12 w-full text-base"
            disabled={!lines.length || saving || quoting || issues.length > 0 || (Boolean(coupon) && Boolean(quote?.coupon_error))}
            onClick={() =>
              startSave(async () => {
                const res = await createCounterSale({
                  customer,
                  paymentMethod: method,
                  coupon: quote?.coupon ? coupon : "",
                  items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
                });
                if (!res.ok) return void toast.error(res.error);
                toast.success("Venta registrada");
                setDone(res.data);
              })
            }
          >
            {saving && <Spinner />} Cobrar {formatCOP(total)}
          </Button>
        </div>
      </Panel>
    </div>
  );
}
