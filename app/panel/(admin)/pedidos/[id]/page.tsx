import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { getOrder, staffNames } from "@/lib/admin-data";
import { ORDER_STATUS, PAYMENT_METHOD_LABEL, PAYMENT_STATUS, formatCOP, formatDateTime, orderNumber, prettyNote } from "@/lib/format";
import { KeyValue, PageHeader, Panel, StatusBadge } from "@/components/admin/ui";
import OrderActions from "@/components/admin/OrderActions";

export const metadata: Metadata = { title: "Pedido" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function PedidoPage({ params }: PageProps<"/panel/pedidos/[id]">) {
  const { id } = await params;
  await requireStaff("pedidos");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [o, names] = await Promise.all([getOrder(id), staffNames()]);
  if (!o) notFound();
  const events = [...o.order_events].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const txs = [...o.payment_transactions].sort((a, b) => b.created_at.localeCompare(a.created_at));

  return (
    <>
      <PageHeader
        title={`Pedido ${orderNumber(o.number)}`}
        description={`${o.channel === "mostrador" ? "Venta de mostrador" : "Tienda online"} · ${formatDateTime(o.created_at)}`}
        back={{ href: "/panel/pedidos", label: "Pedidos" }}
        actions={
          <div className="flex gap-2">
            <StatusBadge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</StatusBadge>
            <StatusBadge tone={PAYMENT_STATUS[o.payment_status].tone} dot={false}>Pago {PAYMENT_STATUS[o.payment_status].label.toLowerCase()}</StatusBadge>
          </div>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-6">
          <Panel title="Productos" bodyClassName="">
            <ul className="divide-y divide-line">
              {o.order_items.map((i) => (
                <li key={i.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {i.image && <Image src={i.image} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    {i.product_id ? <Link href={`/panel/productos/${i.product_id}`} className="font-medium hover:text-gold-dark">{i.product_name}</Link> : <span className="font-medium">{i.product_name}</span>}
                    <div className="text-xs text-muted">{[i.sku, i.color, i.size].filter(Boolean).join(" · ")}</div>
                  </div>
                  <div className="text-right text-sm tabular-nums">
                    <div>{i.quantity} × {formatCOP(i.unit_price)}</div>
                    <div className="font-medium">{formatCOP(i.unit_price * i.quantity)}</div>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="border-t border-line px-5 py-3">
              <KeyValue label="Subtotal">{formatCOP(o.subtotal)}</KeyValue>
              {o.discount > 0 && <KeyValue label={`Descuento (${o.coupon_code})`}>−{formatCOP(o.discount)}</KeyValue>}
              <KeyValue label="Envío">{o.shipping ? formatCOP(o.shipping) : "Gratis"}</KeyValue>
              <div className="mt-1 flex justify-between border-t border-line pt-3 font-serif text-xl"><dt>Total</dt><dd className="tabular-nums">{formatCOP(o.total)}</dd></div>
            </dl>
          </Panel>

          <Panel title="Historial">
            <ol className="relative space-y-4 border-l border-line pl-5">
              {events.map((e) => (
                <li key={e.id} className="relative">
                  <span className={`absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-paper ${e.status ? "bg-gold" : "bg-line"}`} />
                  <div className="text-sm">
                    {e.status && <span className="font-medium">{ORDER_STATUS[e.status].label}</span>}
                    {e.status && e.note && " · "}
                    {prettyNote(e.note)}
                  </div>
                  <div className="text-xs text-muted">
                    {formatDateTime(e.created_at)}
                    {e.created_by ? ` · ${names[e.created_by] ?? "Equipo"}` : e.status === "pendiente" ? "" : " · Sistema"}
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="Transacciones de pago" bodyClassName="">
            {txs.length === 0 ? (
              <p className="px-5 py-4 text-sm text-muted">Sin transacciones registradas.</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {txs.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <span className="w-36 text-xs text-muted">{formatDateTime(t.created_at)}</span>
                    <span className="flex-1">{t.provider === "wompi" ? `Wompi · ${t.method || "—"}` : `Manual · ${PAYMENT_METHOD_LABEL[t.method] ?? t.method}`}{t.provider_reference && <span className="ml-2 font-mono text-xs text-muted">{t.provider_reference}</span>}</span>
                    <StatusBadge tone={PAYMENT_STATUS[t.status].tone}>{PAYMENT_STATUS[t.status].label}</StatusBadge>
                    <span className="w-28 text-right tabular-nums">{formatCOP(t.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <OrderActions order={{ id: o.id, status: o.status, payment_status: o.payment_status, payment_method: o.payment_method, delivery_method: o.delivery_method, total: o.total, tracking_code: o.tracking_code }} />
          <Panel title="Cliente">
            <div className="text-sm">
              <Link href={`/panel/clientes/${o.customer_id}`} className="font-medium hover:text-gold-dark">{o.customer_name}</Link>
              {o.customer_email && <div className="text-muted">{o.customer_email}</div>}
              {o.customer_phone && (
                <a href={`https://wa.me/${o.customer_phone.replace(/\D/g, "").replace(/^(?!57)(\d{10})$/, "57$1")}`} target="_blank" rel="noreferrer" className="text-gold-dark hover:underline">
                  {o.customer_phone} · WhatsApp
                </a>
              )}
            </div>
          </Panel>
          <Panel title="Entrega y pago">
            <dl className="divide-y divide-line">
              <KeyValue label="Entrega">{o.delivery_method === "envio" ? "Envío a domicilio" : "Recoge en el local"}</KeyValue>
              {o.delivery_method === "envio" && (
                <KeyValue label="Dirección">
                  <span className="font-normal">{[o.shipping_address, o.shipping_address2, o.shipping_neighborhood, o.shipping_city].filter(Boolean).join(", ")}</span>
                </KeyValue>
              )}
              {o.delivery_notes.length > 0 && <KeyValue label="Indicaciones">{o.delivery_notes.join(", ")}</KeyValue>}
              {o.tracking_code && <KeyValue label="Guía">{o.tracking_code}</KeyValue>}
              <KeyValue label="Medio de pago">{PAYMENT_METHOD_LABEL[o.payment_method] ?? o.payment_method}</KeyValue>
              {o.paid_at && <KeyValue label="Pagado">{formatDateTime(o.paid_at)}</KeyValue>}
            </dl>
            {o.notes && <p className="mt-3 rounded-xl bg-cream p-3 text-sm">“{o.notes}”</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
