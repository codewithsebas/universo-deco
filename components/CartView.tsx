"use client";

import { Input } from "@/components/ui/input";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useStickyBar } from "@/hooks/useStickyBar";
import { formatCOP } from "@/lib/format";
import type { Product, QuoteLine } from "@/lib/types";
import { useCart } from "./CartProvider";
import Steps from "./Steps";
import ProductCard from "./ProductCard";
import { PaymentLogoRow } from "./PaymentLogos";
import { ArrowIcon, BagIcon, CheckIcon, MinusIcon, PlusIcon, ShieldIcon, StoreIcon } from "./Icons";

export function findLine(lines: QuoteLine[], productId: string, color?: string, size?: string) {
  return lines.find((q) => q.product_id === productId && (q.color ?? "") === (color ?? "") && (q.size ?? "") === (size ?? ""));
}

export function SummarySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex justify-between">
          <div className="h-4 w-24 animate-pulse rounded bg-line" />
          <div className="h-4 w-20 animate-pulse rounded bg-line" />
        </div>
      ))}
    </div>
  );
}

export default function CartView({ suggestions }: { suggestions: Product[] }) {
  const { ready, lines, count, setQty, remove, keyOf, quote, quoting, quoteError, coupon, setCoupon, refreshQuote } = useCart();
  const [code, setCode] = useState("");
  const { ref: summaryRef, show: showBar } = useStickyBar();

  const subtotal = quote?.subtotal ?? 0;
  const discount = quote?.discount ?? 0;
  const freeFrom = quote?.free_shipping_from ?? 0;
  const missing = Math.max(0, freeFrom - (subtotal - discount));
  const issues = quote?.issues ?? [];
  const blocked = issues.length > 0 || !quote;
  const available = suggestions.filter((p) => !lines.some((l) => l.productId === p.id)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-5 py-6 sm:py-10 lg:px-8 lg:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-sand px-5 py-6 sm:gap-6 sm:px-10 sm:py-8">
        <div>
          <h1 className="font-serif text-[34px] leading-tight sm:text-5xl">Tu carrito</h1>
          <p className="mt-1 text-muted">
            {count} {count === 1 ? "producto" : "productos"}
          </p>
        </div>
        <Steps current={1} />
      </div>

      {!ready ? (
        <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]" aria-busy="true">
          <div className="h-48 animate-pulse rounded-2xl border border-line bg-paper" />
          <div className="h-72 animate-pulse rounded-3xl border border-line bg-blush" />
        </div>
      ) : lines.length === 0 ? (
        <div className="animate-fade-up py-24 text-center">
          <BagIcon className="mx-auto size-12 text-gold" />
          <h2 className="mt-4 font-serif text-3xl">Tu carrito está vacío</h2>
          <p className="mt-2 text-muted">Explora la tienda y agrega las piezas que te gusten.</p>
          <Link href="/tienda" className="press mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
            Ir a la tienda <ArrowIcon />
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="space-y-3 sm:space-y-4">
            {quoteError && (
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger" role="alert">
                {quoteError}
                <button onClick={refreshQuote} className="press shrink-0 rounded-full border border-danger/40 px-3 py-1 text-xs font-medium hover:bg-danger/10">
                  Reintentar
                </button>
              </div>
            )}
            {lines.map((l) => {
              const key = keyOf(l);
              const q = quote ? findLine(quote.lines, l.productId, l.color, l.size) : undefined;
              const issue = issues.find((i) => i.product_id === l.productId);
              if (quote && !q) {
                return (
                  <div key={key} className="flex items-center justify-between gap-4 rounded-2xl border border-danger/30 bg-paper p-4 text-sm">
                    <span className="text-danger">Este producto ya no está disponible.</span>
                    <button onClick={() => remove(key)} className="press rounded-full border border-line px-4 py-1.5 hover:border-ink">
                      Quitar
                    </button>
                  </div>
                );
              }
              if (!q) {
                return <div key={key} className="h-40 animate-pulse rounded-2xl border border-line bg-paper" aria-busy="true" />;
              }
              const low = q.stock > 0 && q.stock <= 3;
              return (
                <div key={key} className="animate-fade-in flex gap-3 rounded-2xl border border-line bg-paper p-3 transition-shadow hover:shadow-sm sm:gap-5 sm:p-5">
                  <Link href={`/producto/${l.slug}`} className="relative size-20 shrink-0 overflow-hidden rounded-xl bg-sand min-[400px]:size-24 sm:size-36">
                    {q.image && <Image src={q.image} alt={q.name} fill sizes="150px" className="object-cover transition duration-500 hover:scale-105" />}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                      <div className="min-w-0">
                        <Link href={`/producto/${l.slug}`} className="line-clamp-2 font-serif text-[17px] leading-tight transition-colors hover:text-gold sm:text-xl">
                          {q.name}
                        </Link>
                        <div className="mt-1 truncate text-sm text-muted">{[l.color, l.size].filter(Boolean).join(" · ")}</div>
                        <div className="truncate text-xs text-muted">Ref. {q.sku}</div>
                      </div>
                      <div className="sm:text-right">
                        <div className="font-semibold tabular-nums">{formatCOP(q.line_total)}</div>
                        {q.quantity > 1 && <div className="text-xs text-muted">{formatCOP(q.unit_price)} c/u</div>}
                      </div>
                    </div>
                    {issue ? (
                      <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-danger/10 px-2.5 py-1 text-xs text-danger">
                        <span className="size-1.5 rounded-full bg-danger" /> {issue.message}
                      </span>
                    ) : (
                      <span className={`mt-2 inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${low ? "bg-danger/10 text-danger" : "bg-success/10 text-success"}`}>
                        {low ? <span className="size-1.5 rounded-full bg-danger" /> : <CheckIcon className="size-3" />}
                        {low ? `Quedan ${q.stock}` : "Disponible"}
                      </span>
                    )}
                    <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3">
                      <div className="flex items-center rounded-full border border-line">
                        <button
                          className="press grid size-10 place-items-center rounded-full disabled:opacity-30"
                          disabled={l.qty <= 1}
                          onClick={() => setQty(key, l.qty - 1)}
                          aria-label="Restar una unidad"
                        >
                          <MinusIcon className="size-3.5" />
                        </button>
                        <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{l.qty}</span>
                        <button
                          className="press grid size-10 place-items-center rounded-full disabled:opacity-30"
                          disabled={l.qty >= q.stock}
                          onClick={() => setQty(key, Math.min(q.stock, l.qty + 1))}
                          aria-label="Sumar una unidad"
                        >
                          <PlusIcon className="size-3.5" />
                        </button>
                      </div>
                      {issue && q.stock > 0 && l.qty > q.stock && (
                        <button onClick={() => setQty(key, q.stock)} className="text-sm font-medium text-gold-dark underline-offset-4 hover:underline">
                          Ajustar a {q.stock}
                        </button>
                      )}
                      <button onClick={() => remove(key)} className="py-2 text-sm text-muted underline-offset-4 transition-colors hover:text-ink hover:underline">
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            <Link href="/tienda" className="inline-flex items-center gap-2 py-2 text-sm font-medium transition-colors hover:text-gold">
              ← Seguir comprando
            </Link>
          </div>

          <aside ref={summaryRef} className="h-fit rounded-3xl border border-line bg-blush p-5 sm:p-6 lg:sticky lg:top-28">
            <h2 className="font-serif text-2xl">Resumen del pedido</h2>
            <div className={`mt-5 border-t border-line pt-5 transition-opacity ${quoting ? "opacity-60" : ""}`}>
              {!quote ? (
                <SummarySkeleton />
              ) : (
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-muted">Subtotal ({count})</dt>
                    <dd className="tabular-nums">{formatCOP(subtotal)}</dd>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-gold-dark">
                      <dt>Descuento ({quote.coupon?.code})</dt>
                      <dd className="tabular-nums">−{formatCOP(discount)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <dt className="text-muted">Envío</dt>
                    <dd>{quote.coupon?.type === "envio_gratis" || missing === 0 ? "Gratis" : "Se calcula en el siguiente paso"}</dd>
                  </div>
                </dl>
              )}
            </div>

            {quote && missing > 0 && quote.coupon?.type !== "envio_gratis" && (
              <div className="mt-4 rounded-xl bg-paper p-3 text-xs text-muted">
                Te faltan <span className="font-semibold text-ink">{formatCOP(missing)}</span> para envío gratis.
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${Math.min(100, ((subtotal - discount) / freeFrom) * 100)}%` }} />
                </div>
              </div>
            )}

            {coupon && quote?.coupon ? (
              <div className="animate-fade-in mt-5 flex items-center justify-between rounded-full border border-gold bg-paper px-4 py-2.5 text-sm">
                <span className="flex items-center gap-2 font-medium">
                  <CheckIcon className="size-4 text-gold" /> {quote.coupon.code} aplicado
                </span>
                <button className="text-muted transition-colors hover:text-ink" onClick={() => setCoupon(null)}>
                  Quitar
                </button>
              </div>
            ) : (
              <form
                className="mt-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (code.trim()) setCoupon(code);
                }}
              >
                <div className="flex gap-2">
                  <label className="sr-only" htmlFor="coupon">Cupón de descuento</label>
                  <Input
                    id="coupon"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase())}
                    placeholder="Cupón de descuento"
                    maxLength={32}
                    aria-invalid={Boolean(coupon && quote?.coupon_error)}
                    className="h-11 min-w-0 flex-1 rounded-full border-line px-4 uppercase shadow-none placeholder:normal-case"
                  />
                  <button disabled={!code.trim() || quoting} className="press h-11 shrink-0 rounded-full bg-ink px-5 text-sm font-medium text-white hover:bg-gold disabled:opacity-50">
                    Aplicar
                  </button>
                </div>
                {coupon && quote?.coupon_error && (
                  <p className="mt-2 flex items-center justify-between text-xs text-danger" role="alert">
                    {quote.coupon_error}
                    <button type="button" onClick={() => setCoupon(null)} className="text-muted hover:text-ink">
                      Descartar
                    </button>
                  </p>
                )}
              </form>
            )}

            <div className="mt-6 flex items-baseline justify-between border-t border-line pt-5">
              <span className="font-serif text-xl">Total</span>
              <span className="text-2xl font-semibold tabular-nums">{quote ? formatCOP(subtotal - discount) : "—"}</span>
            </div>
            {blocked ? (
              <span aria-disabled className="mt-5 block cursor-not-allowed rounded-full bg-line py-4 text-center font-medium text-muted">
                {issues.length ? "Revisa los productos del carrito" : "Calculando…"}
              </span>
            ) : (
              <Link href="/checkout" className="press mt-5 block rounded-full bg-gold py-4 text-center font-medium text-white hover:bg-gold-dark">
                Continuar con la compra
              </Link>
            )}
            <ul className="mt-5 space-y-2 text-xs text-muted">
              <li className="flex items-center gap-2"><ShieldIcon className="size-4 text-gold" /> Pago seguro con PSE, Nequi o tarjeta</li>
              <li className="flex items-center gap-2"><StoreIcon className="size-4 text-gold" /> También puedes recoger en el local</li>
            </ul>
            <PaymentLogoRow size="sm" className="mt-4" names={["visa", "mastercard", "pse", "nequi", "daviplata"]} />
          </aside>
        </div>
      )}

      {/* Total y botón para continuar, fijos abajo en móvil/tablet mientras el resumen no se ve */}
      {lines.length > 0 && (
        <div
          className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(0,0,0,.35)] backdrop-blur transition-transform duration-300 lg:hidden ${showBar ? "translate-y-0" : "pointer-events-none translate-y-full"}`}
          aria-hidden={!showBar}
        >
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs text-muted">Total · {count} {count === 1 ? "producto" : "productos"}</div>
              <div className="text-lg font-semibold tabular-nums">{quote ? formatCOP(subtotal - discount) : "—"}</div>
            </div>
            {blocked ? (
              <span className="rounded-full bg-line px-5 py-3 text-sm font-medium text-muted">{issues.length ? "Revisa el carrito" : "Calculando…"}</span>
            ) : (
              <Link href="/checkout" tabIndex={showBar ? 0 : -1} className="press inline-flex h-12 items-center rounded-full bg-gold px-6 text-sm font-medium text-white hover:bg-gold-dark">
                Continuar
              </Link>
            )}
          </div>
        </div>
      )}

      {available.length > 0 && (
        <section className="mt-16">
          <h2 className="font-serif text-3xl">
            Complementa tu <span className="font-brand text-gold">pedido</span>
          </h2>
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {available.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
