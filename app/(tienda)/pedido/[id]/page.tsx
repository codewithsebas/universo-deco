import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getOrderForCustomer, syncWompiReturn } from "@/lib/orders";
import { getStoreInfo } from "@/lib/catalog";
import { checkoutUrl, wompiConfigured } from "@/lib/payments/wompi";
import { ORDER_STATUS, PAYMENT_STATUS, formatCOP, formatDateTime, orderNumber, prettyNote } from "@/lib/format";
import { ArrowIcon, CheckIcon, StoreIcon, TruckIcon } from "@/components/Icons";
import ClearCartOnMount from "@/components/ClearCartOnMount";
import { siteOrigin } from "@/lib/site";

export const metadata: Metadata = { title: "Tu pedido", robots: { index: false } };

export default function PedidoPage({ params, searchParams }: PageProps<"/pedido/[id]">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] max-w-3xl animate-pulse px-5 py-16" aria-busy="true" />}>
      <OrderView params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderView({ params, searchParams }: Pick<PageProps<"/pedido/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  const tx = typeof sp.id === "string" ? sp.id : null;
  if (tx && wompiConfigured()) await syncWompiReturn(id, tx);

  const [order, store] = await Promise.all([getOrderForCustomer(id), getStoreInfo()]);
  if (!order) notFound();

  const paid = order.payment_status === "aprobado";
  const cancelled = order.status === "cancelado";
  const awaitingGateway = order.payment_method === "wompi" && order.payment_status === "pendiente" && !cancelled;
  const retryUrl =
    awaitingGateway && wompiConfigured() && !tx
      ? checkoutUrl({
          reference: order.id,
          amount: order.total,
          redirectUrl: `${await siteOrigin()}/pedido/${order.id}`,
          email: order.customer_email || undefined,
          fullName: order.customer_name,
        })
      : null;
  const events = [...order.order_events].sort((a, b) => a.created_at.localeCompare(b.created_at));

  const headline = cancelled
    ? "Tu pedido fue cancelado"
    : paid
      ? "¡Gracias por tu compra!"
      : awaitingGateway
        ? "Estamos esperando la confirmación del pago"
        : "¡Recibimos tu pedido!";

  return (
    <div className="mx-auto max-w-3xl px-5 py-14 lg:py-20">
      {!cancelled && (order.payment_method !== "wompi" || paid) && <ClearCartOnMount />}
      <div className="animate-fade-up text-center">
        <span className={`mx-auto grid size-16 place-items-center rounded-full text-white ${cancelled ? "bg-danger" : paid ? "bg-success" : "bg-gold"}`}>
          <CheckIcon className="size-8" />
        </span>
        <h1 className="mt-6 font-serif text-4xl sm:text-5xl">{headline}</h1>
        <p className="mt-3 text-muted">
          Pedido <span className="font-semibold text-ink">{orderNumber(order.number)}</span> · {formatDateTime(order.created_at)}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
          <span className="rounded-full border border-line bg-paper px-3 py-1">{ORDER_STATUS[order.status].label}</span>
          <span className="rounded-full border border-line bg-paper px-3 py-1">Pago: {PAYMENT_STATUS[order.payment_status].label}</span>
        </div>
      </div>

      {awaitingGateway && (
        <div className="mt-8 rounded-2xl border border-gold/40 bg-blush p-5 text-sm">
          <p>
            Si ya pagaste, la confirmación puede tardar unos minutos. Recarga esta página para ver el estado actualizado.
          </p>
          {retryUrl && (
            <a href={retryUrl} className="press mt-4 inline-flex rounded-full bg-gold px-6 py-3 font-medium text-white hover:bg-gold-dark">
              Completar el pago
            </a>
          )}
        </div>
      )}

      {order.payment_method === "transferencia" && !paid && !cancelled && order.payment_methods?.instructions && (
        <div className="mt-8 rounded-2xl border border-line bg-paper p-5 text-sm">
          <div className="font-semibold">Datos para la transferencia</div>
          <p className="mt-2 whitespace-pre-line text-muted">{order.payment_methods.instructions}</p>
          <p className="mt-2 text-muted">
            Total a transferir: <span className="font-semibold text-ink">{formatCOP(order.total)}</span>. Usa {orderNumber(order.number)} como referencia.
          </p>
        </div>
      )}

      <section className="mt-8 rounded-3xl border border-line bg-paper p-6">
        <ul className="divide-y divide-line">
          {order.order_items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-3">
              <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <div className="font-medium">{i.product_name}</div>
                <div className="text-xs text-muted">{[`Cant. ${i.quantity}`, i.color, i.size].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="text-sm tabular-nums">{formatCOP(i.unit_price * i.quantity)}</div>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatCOP(order.subtotal)}</dd></div>
          {order.discount > 0 && <div className="flex justify-between text-gold-dark"><dt>Descuento ({order.coupon_code})</dt><dd>−{formatCOP(order.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Envío</dt><dd>{order.shipping === 0 ? "Gratis" : formatCOP(order.shipping)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-base font-semibold"><dt>Total</dt><dd>{formatCOP(order.total)}</dd></div>
        </dl>
      </section>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <section className="rounded-2xl border border-line bg-paper p-5 text-sm">
          <div className="flex items-center gap-2 font-semibold">
            {order.delivery_method === "envio" ? <TruckIcon className="size-5 text-gold" /> : <StoreIcon className="size-5 text-gold" />}
            {order.delivery_method === "envio" ? "Envío a domicilio" : "Recoger en el local"}
          </div>
          <p className="mt-2 text-muted">
            {order.delivery_method === "envio"
              ? [order.shipping_address, order.shipping_address2, order.shipping_neighborhood, order.shipping_city].filter(Boolean).join(", ")
              : [store.address, store.city].filter(Boolean).join(", ") || "Te avisaremos cuando esté listo."}
          </p>
          {order.tracking_code && <p className="mt-2">Guía: <span className="font-medium">{order.tracking_code}</span></p>}
        </section>
        <section className="rounded-2xl border border-line bg-paper p-5 text-sm">
          <div className="font-semibold">Seguimiento</div>
          <ol className="mt-3 space-y-2">
            {events.map((e, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" />
                <span>
                  {e.status ? ORDER_STATUS[e.status].label : prettyNote(e.note)}
                  <span className="block text-xs text-muted">{formatDateTime(e.created_at)}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <p className="mt-8 text-center text-sm text-muted">
        Guarda este enlace para consultar tu pedido. Te escribiremos a {order.customer_email || "tu celular"} con cualquier novedad.
      </p>
      <div className="mt-6 text-center">
        <Link href="/tienda" className="press inline-flex items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-medium text-white hover:bg-gold">
          Seguir comprando <ArrowIcon />
        </Link>
      </div>
    </div>
  );
}
