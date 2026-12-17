import type { Metadata } from "next";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { listOrders, one, orderCounts, PAGE_SIZE } from "@/lib/admin-data";
import { ORDER_STATUS, PAYMENT_METHOD_LABEL, PAYMENT_STATUS, formatCOP, formatDateTime, orderNumber } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Pagination, StatusBadge } from "@/components/admin/ui";
import { FilterBar } from "@/components/admin/Filters";
import type { OrderStatus } from "@/lib/database.types";

export const metadata: Metadata = { title: "Pedidos" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

const QUICK: { status: OrderStatus | ""; label: string }[] = [
  { status: "", label: "Todos" },
  { status: "pendiente", label: "Esperando pago" },
  { status: "pagado", label: "Por preparar" },
  { status: "preparando", label: "En preparación" },
  { status: "listo_recoger", label: "Para recoger" },
  { status: "enviado", label: "Enviados" },
];

export default async function PedidosPage({ searchParams }: PageProps<"/panel/pedidos">) {
  const sp = await searchParams;
  await requireStaff("pedidos");
  const [{ rows, total, page }, counts] = await Promise.all([listOrders(sp), orderCounts()]);
  const active = one(sp, "estado");
  const link = (patch: Record<string, string | null>) => {
    const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    for (const [k, v] of Object.entries(patch)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    return `/panel/pedidos?${u}`;
  };

  return (
    <>
      <PageHeader title="Pedidos" description="Pedidos de la tienda online y ventas de mostrador." />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {QUICK.map((qf) => (
          <Link
            key={qf.label}
            href={link({ estado: qf.status || null, page: null })}
            className={`press inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-1.5 text-sm ${active === qf.status ? "border-ink bg-ink text-white" : "border-line bg-paper hover:border-ink/40"}`}
          >
            {qf.label}
            {qf.status && counts[qf.status] ? <span className={`rounded-full px-1.5 text-xs ${active === qf.status ? "bg-white/20" : "bg-gold-soft/60 text-gold-dark"}`}>{counts[qf.status]}</span> : null}
          </Link>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        <FilterBar
          placeholder="Buscar por número, cliente o correo"
          selects={[
            { name: "pago", label: "Cualquier pago", options: Object.entries(PAYMENT_STATUS).map(([value, v]) => ({ value, label: v.label })) },
            { name: "canal", label: "Todos los canales", options: [{ value: "web", label: "Tienda online" }, { value: "mostrador", label: "Mostrador" }] },
          ]}
        />
        {rows.length === 0 ? (
          <EmptyState icon={<ShoppingBag />} title="No hay pedidos" description="Prueba con otros filtros." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Pedido</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden lg:table-cell">Fecha</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden md:table-cell">Pago</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => (
                <TableRow key={o.id} className="group">
                  <TableCell>
                    <Link href={`/panel/pedidos/${o.id}`} className="font-medium group-hover:text-gold-dark">{orderNumber(o.number)}</Link>
                    <div className="text-xs text-muted">{o.channel === "mostrador" ? "Mostrador" : o.delivery_method === "envio" ? "Envío" : "Recoge en local"}</div>
                  </TableCell>
                  <TableCell className="max-w-48">
                    <div className="truncate">{o.customer_name}</div>
                    <div className="truncate text-xs text-muted">{o.customer_email}</div>
                  </TableCell>
                  <TableCell className="hidden text-xs text-muted lg:table-cell">{formatDateTime(o.created_at)}</TableCell>
                  <TableCell><StatusBadge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</StatusBadge></TableCell>
                  <TableCell className="hidden md:table-cell">
                    <StatusBadge tone={PAYMENT_STATUS[o.payment_status].tone} dot={false}>{PAYMENT_STATUS[o.payment_status].label}</StatusBadge>
                    <div className="mt-1 text-xs text-muted">{PAYMENT_METHOD_LABEL[o.payment_method] ?? o.payment_method}</div>
                  </TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCOP(o.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} href={(n) => link({ page: String(n) })} />
      </div>
    </>
  );
}
