"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useStickyBar } from "@/hooks/useStickyBar";
import { formatCOP } from "@/lib/format";
import { placeOrder } from "@/lib/actions/store";
import { CITIES, DELIVERY_NOTES, checkoutSchema, fieldErrors } from "@/lib/validation";
import type { CheckoutPaymentMethod, StoreInfo } from "@/lib/types";
import { useCart } from "./CartProvider";
import { findLine, SummarySkeleton } from "./CartView";
import Steps from "./Steps";
import { METHOD_LOGOS, PaymentLogoRow } from "./PaymentLogos";
import { ArrowIcon, ShieldIcon, StoreIcon, TruckIcon } from "./Icons";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Ajustes de marca sobre los campos de shadcn (Input, Select, Textarea).
const input =
  "min-h-12 rounded-xl border-line bg-paper px-4 py-3 text-sm shadow-none aria-[invalid=true]:border-danger aria-[invalid=true]:bg-danger/5";

type Note = (typeof DELIVERY_NOTES)[number];

function Field({ error, children }: { error?: string; children: React.ReactNode }) {
  return (
    <div>
      {children}
      {error && (
        <p className="animate-fade-in mt-1 text-xs text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function CheckoutView({ methods, store }: { methods: CheckoutPaymentMethod[]; store: StoreInfo }) {
  const router = useRouter();
  const { ready, lines, count, quote, quoting, coupon, delivery, setDelivery, clear } = useCart();
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", document_id: "" });
  const [shipping, setShipping] = useState({ city: "", neighborhood: "", address: "", address2: "" });
  const [notesPicked, setNotesPicked] = useState<Note[]>([]);
  const [notes, setNotes] = useState("");
  const [pay, setPay] = useState<CheckoutPaymentMethod["code"] | "">("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, start] = useTransition();
  const { ref: summaryRef, show: showBar } = useStickyBar();

  const available = methods.filter((m) => m.code !== "efectivo_local" || delivery === "local");
  const selected = available.find((m) => m.code === pay) ?? available[0];

  if (!ready) {
    return <div className="mx-auto h-[60vh] max-w-7xl animate-pulse px-5 py-10" aria-busy="true" />;
  }

  if (lines.length === 0) {
    return (
      <div className="animate-fade-up mx-auto max-w-2xl px-5 py-24 text-center">
        <h1 className="font-serif text-4xl">No hay productos para pagar</h1>
        <p className="mt-2 text-muted">Agrega productos a tu carrito para continuar.</p>
        <Link href="/tienda" className="press mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
          Ir a la tienda <ArrowIcon />
        </Link>
      </div>
    );
  }

  const issues = quote?.issues ?? [];
  const canPay = Boolean(quote) && issues.length === 0 && Boolean(selected) && !quoting && !submitting;

  const submit = () => {
    setFormError("");
    const payload = {
      customer,
      delivery,
      shipping: { ...shipping, notes: notesPicked },
      paymentMethod: selected?.code ?? "",
      coupon: quote?.coupon?.code ?? "",
      notes,
      items: lines,
    };
    const parsed = checkoutSchema.safeParse(payload);
    if (!parsed.success) {
      const fe = fieldErrors(parsed.error);
      setErrors(fe);
      setFormError("Revisa los datos marcados.");
      document.querySelector<HTMLElement>(`[name="${Object.keys(fe)[0]}"]`)?.focus();
      return;
    }
    setErrors({});
    start(async () => {
      const res = await placeOrder(payload);
      if (!res.ok) {
        setFormError(res.error);
        if (res.fieldErrors) setErrors(res.fieldErrors);
        return;
      }
      if (res.data.redirect.startsWith("http")) {
        // Pasarela de pago: el carrito se vacía cuando el pago se confirma.
        window.location.assign(res.data.redirect);
        return;
      }
      clear();
      router.push(res.data.redirect);
    });
  };

  return (
    <form
      className="mx-auto max-w-7xl px-5 py-6 sm:py-10 lg:px-8 lg:py-14"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-3xl bg-sand px-5 py-6 sm:gap-6 sm:px-10 sm:py-8">
        <div>
          <h1 className="font-serif text-[34px] leading-tight sm:text-5xl">Finalizar compra</h1>
          <p className="mt-1 flex items-center gap-2 text-sm text-muted">
            <ShieldIcon className="size-4 text-gold" /> Pago seguro y encriptado
          </p>
        </div>
        <Steps current={2} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-4 sm:space-y-5">
          <section className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
            <h2 className="font-serif text-[22px] sm:text-2xl">Tus datos</h2>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field error={errors["customer.name"]}>
                <Input name="customer.name" aria-label="Nombre completo" aria-invalid={Boolean(errors["customer.name"])} placeholder="Nombre completo" className={input} autoComplete="name" value={customer.name} onChange={(e) => setCustomer({ ...customer, name: e.target.value })} />
              </Field>
              <Field error={errors["customer.phone"]}>
                <Input name="customer.phone" aria-label="Celular" aria-invalid={Boolean(errors["customer.phone"])} placeholder="Celular" inputMode="tel" className={input} autoComplete="tel" value={customer.phone} onChange={(e) => setCustomer({ ...customer, phone: e.target.value })} />
              </Field>
              <Field error={errors["customer.email"]}>
                <Input name="customer.email" aria-label="Correo electrónico" aria-invalid={Boolean(errors["customer.email"])} type="email" placeholder="Correo electrónico" className={input} autoComplete="email" value={customer.email} onChange={(e) => setCustomer({ ...customer, email: e.target.value })} />
              </Field>
              <Field error={errors["customer.document_id"]}>
                <Input name="customer.document_id" aria-label="Cédula o NIT (opcional)" placeholder="Cédula o NIT (opcional)" className={input} value={customer.document_id} onChange={(e) => setCustomer({ ...customer, document_id: e.target.value })} />
              </Field>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
            <h2 className="font-serif text-[22px] sm:text-2xl">¿Cómo quieres recibirlo?</h2>
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Método de entrega">
              {(
                [
                  {
                    id: "envio",
                    icon: TruckIcon,
                    title: "Envío a domicilio",
                    text: quote && quote.subtotal - quote.discount >= quote.free_shipping_from ? "Gratis para este pedido" : `${formatCOP(store.shippingFlat)} · 3 a 8 días hábiles`,
                  },
                  { id: "local", icon: StoreIcon, title: "Recoger en el local", text: `Gratis · listo en ${store.pickupReadyHours} horas` },
                ] as const
              ).map((o) => (
                <button
                  type="button"
                  role="radio"
                  aria-checked={delivery === o.id}
                  key={o.id}
                  onClick={() => setDelivery(o.id)}
                  className={`press flex items-start gap-3 rounded-xl border-2 p-4 text-left ${delivery === o.id ? "border-gold bg-blush" : "border-line hover:border-ink/30"}`}
                >
                  <o.icon className="size-6 shrink-0 text-gold" />
                  <span>
                    <span className="block text-sm font-semibold">{o.title}</span>
                    <span className="block text-xs text-muted">{o.text}</span>
                  </span>
                </button>
              ))}
            </div>

            {delivery === "envio" ? (
              <div key="envio" className="animate-fade-in mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field error={errors["shipping.city"]}>
                  <Select value={shipping.city || undefined} onValueChange={(v) => setShipping({ ...shipping, city: v })}>
                    <SelectTrigger name="shipping.city" aria-label="Ciudad" aria-invalid={Boolean(errors["shipping.city"])} className={`${input} h-auto! w-full`}>
                      <SelectValue placeholder="Ciudad" />
                    </SelectTrigger>
                    <SelectContent position="popper" className="max-h-72 rounded-xl">
                      {CITIES.map((c) => (
                        <SelectItem key={c} value={c} className="rounded-lg py-2">
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
                <Input aria-label="Barrio" placeholder="Barrio" className={input} value={shipping.neighborhood} onChange={(e) => setShipping({ ...shipping, neighborhood: e.target.value })} />
                <div className="sm:col-span-2">
                  <Field error={errors["shipping.address"]}>
                    <Input name="shipping.address" aria-label="Dirección" aria-invalid={Boolean(errors["shipping.address"])} placeholder="Dirección" className={input} autoComplete="street-address" value={shipping.address} onChange={(e) => setShipping({ ...shipping, address: e.target.value })} />
                  </Field>
                </div>
                <Input aria-label="Apartamento, torre, casa" placeholder="Apartamento, torre, casa (opcional)" className={`${input} sm:col-span-2`} value={shipping.address2} onChange={(e) => setShipping({ ...shipping, address2: e.target.value })} />
                <div className="sm:col-span-2">
                  <div className="mb-2 text-sm text-muted">Indicaciones para la entrega</div>
                  <div className="flex flex-wrap gap-2">
                    {DELIVERY_NOTES.map((n) => (
                      <button
                        type="button"
                        key={n}
                        aria-pressed={notesPicked.includes(n)}
                        onClick={() => setNotesPicked((p) => (p.includes(n) ? p.filter((x) => x !== n) : [...p, n]))}
                        className={`press inline-flex h-10 items-center rounded-full border px-3.5 text-xs ${notesPicked.includes(n) ? "border-ink bg-ink text-white" : "border-line bg-cream hover:border-ink/30"}`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div key="local" className="animate-fade-in mt-5 rounded-xl bg-cream p-4 text-sm">
                <div className="font-semibold">{[store.address, store.city].filter(Boolean).join(", ") || "Nuestro local"}</div>
                {store.hours && <div className="text-muted">{store.hours}</div>}
                <div className="mt-2 text-xs text-muted">Te avisamos por WhatsApp cuando tu pedido esté listo.</div>
              </div>
            )}
            <Textarea
              aria-label="Notas del pedido"
              placeholder="Notas para el pedido (opcional)"
              rows={2}
              maxLength={500}
              className={`${input} mt-3 resize-none`}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </section>

          <section className="rounded-2xl border border-line bg-paper p-5 sm:p-6">
            <h2 className="font-serif text-[22px] sm:text-2xl">Medio de pago</h2>
            {available.length === 0 ? (
              <p className="mt-4 rounded-xl bg-danger/5 p-4 text-sm text-danger">
                No hay medios de pago disponibles para esta forma de entrega. {delivery === "envio" ? "Prueba recogiendo en el local o " : ""}escríbenos por WhatsApp.
              </p>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-3" role="radiogroup" aria-label="Medio de pago">
                {available.map((m) => {
                  const active = selected?.code === m.code;
                  return (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={active}
                      key={m.code}
                      onClick={() => setPay(m.code)}
                      className={`press flex flex-col gap-3 rounded-xl border-2 p-4 text-left sm:flex-row sm:items-center sm:justify-between ${active ? "border-gold bg-blush" : "border-line hover:border-ink/30"}`}
                    >
                      <span className="flex items-start gap-3">
                        <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 transition ${active ? "border-gold" : "border-line"}`}>
                          <span className={`size-2.5 rounded-full bg-gold transition-transform ${active ? "scale-100" : "scale-0"}`} />
                        </span>
                        <span>
                          <span className="block font-semibold">{m.name}</span>
                          <span className="block text-xs text-muted">{m.description}</span>
                        </span>
                      </span>
                      <PaymentLogoRow size="sm" names={METHOD_LOGOS[m.code]} />
                    </button>
                  );
                })}
              </div>
            )}
            {errors.paymentMethod && <p className="mt-2 text-xs text-danger">{errors.paymentMethod}</p>}
            {selected?.code === "wompi" && (
              <p className="mt-4 text-xs text-muted">Al confirmar te llevaremos a la pasarela segura de Wompi para completar el pago con tarjeta, PSE, Nequi o Daviplata.</p>
            )}
            {selected?.code === "transferencia" && selected.instructions && (
              <p className="mt-4 whitespace-pre-line rounded-xl bg-cream p-3 text-xs text-muted">{selected.instructions}</p>
            )}
          </section>
        </div>

        <aside ref={summaryRef} className="h-fit rounded-3xl border border-line bg-blush p-5 sm:p-6 lg:sticky lg:top-28">
          <h2 className="font-serif text-[22px] sm:text-2xl">Tu pedido</h2>
          <ul className="mt-5 space-y-4 border-t border-line pt-5">
            {lines.map((l) => {
              const q = quote ? findLine(quote.lines, l.productId, l.color, l.size) : undefined;
              const issue = issues.find((i) => i.product_id === l.productId);
              return (
                <li key={`${l.productId}${l.color}${l.size}`} className="flex items-center gap-3">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {q?.image && <Image src={q.image} alt="" fill sizes="56px" className="object-cover" />}
                    <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-ink text-[10px] font-semibold text-white">{l.qty}</span>
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="truncate font-medium">{q?.name ?? "…"}</div>
                    <div className="text-xs text-muted">{[l.color, l.size].filter(Boolean).join(" · ")}</div>
                    {issue && <div className="text-xs text-danger">{issue.message}</div>}
                  </div>
                  <div className="text-sm tabular-nums">{q ? formatCOP(q.line_total) : ""}</div>
                </li>
              );
            })}
          </ul>
          <div className={`mt-5 border-t border-line pt-5 transition-opacity ${quoting ? "opacity-60" : ""}`}>
            {!quote ? (
              <SummarySkeleton />
            ) : (
              <dl className="space-y-2.5 text-sm">
                <div className="flex justify-between">
                  <dt className="text-muted">Subtotal ({count})</dt>
                  <dd className="tabular-nums">{formatCOP(quote.subtotal)}</dd>
                </div>
                {quote.discount > 0 && (
                  <div className="flex justify-between text-gold-dark">
                    <dt>Descuento ({quote.coupon?.code})</dt>
                    <dd className="tabular-nums">−{formatCOP(quote.discount)}</dd>
                  </div>
                )}
                {coupon && quote.coupon_error && <p className="text-xs text-danger">Cupón {coupon}: {quote.coupon_error}</p>}
                <div className="flex justify-between">
                  <dt className="text-muted">Envío</dt>
                  <dd className="tabular-nums">{quote.shipping === 0 ? "Gratis" : formatCOP(quote.shipping)}</dd>
                </div>
              </dl>
            )}
          </div>
          <div className="mt-5 flex items-baseline justify-between border-t border-line pt-5">
            <span className="font-serif text-xl">Total</span>
            <span className="text-2xl font-semibold tabular-nums">{quote ? formatCOP(quote.total) : "—"}</span>
          </div>
          {formError && (
            <p className="animate-fade-in mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
              {formError}
            </p>
          )}
          <button type="submit" disabled={!canPay} className="press mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gold py-4 font-medium text-white hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-60">
            {submitting && <span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden />}
            {submitting
              ? "Procesando…"
              : selected?.code === "wompi"
                ? `Pagar ${quote ? formatCOP(quote.total) : ""}`
                : "Confirmar pedido"}
          </button>
          {issues.length > 0 && (
            <Link href="/carrito" className="mt-3 block text-center text-sm text-danger underline-offset-4 hover:underline">
              Revisa los productos en tu carrito
            </Link>
          )}
          <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
            <ShieldIcon className="size-4 text-gold" /> Tus datos viajan encriptados
          </p>
        </aside>
      </div>

      {/* Total y botón de pago fijos abajo en móvil/tablet mientras el resumen no se ve */}
      <div
        className={`fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_-20px_rgba(0,0,0,.35)] backdrop-blur transition-transform duration-300 lg:hidden ${showBar ? "translate-y-0" : "pointer-events-none translate-y-full"}`}
        aria-hidden={!showBar}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="text-xs text-muted">Total a pagar</div>
            <div className="text-lg font-semibold tabular-nums">{quote ? formatCOP(quote.total) : "—"}</div>
          </div>
          <button type="submit" tabIndex={showBar ? 0 : -1} disabled={!canPay} className="press h-12 shrink-0 rounded-full bg-gold px-6 text-sm font-medium text-white hover:bg-gold-dark disabled:opacity-60">
            {submitting ? "Procesando…" : selected?.code === "wompi" ? "Pagar" : "Confirmar"}
          </button>
        </div>
      </div>
    </form>
  );
}
