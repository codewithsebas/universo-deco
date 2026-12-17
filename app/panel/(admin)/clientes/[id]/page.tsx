import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Trash2 } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { getCustomer } from "@/lib/admin-data";
import { deleteCustomer } from "@/lib/actions/orders-admin";
import { ORDER_STATUS, formatCOP, formatDate, formatDateTime, orderNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/admin/ui";
import { CustomerEditor } from "@/components/admin/CustomerForm";
import { ConfirmAction } from "@/components/admin/ConfirmAction";

export const metadata: Metadata = { title: "Cliente" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function ClientePage({ params }: PageProps<"/panel/clientes/[id]">) {
  const { id } = await params;
  await requireStaff("clientes");
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const c = await getCustomer(id);
  if (!c) notFound();
  const orders = [...c.orders].sort((a, b) => b.created_at.localeCompare(a.created_at));
  const paid = orders.filter((o) => o.payment_status === "aprobado");
  const spent = paid.reduce((a, o) => a + o.total, 0);

  return (
    <>
      <PageHeader
        title={c.full_name}
        description={`Cliente desde ${formatDate(c.created_at)}`}
        back={{ href: "/panel/clientes", label: "Clientes" }}
        actions={
          orders.length === 0 && (
            <ConfirmAction
              trigger={<Button variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger"><Trash2 /> Eliminar</Button>}
              title="¿Eliminar este cliente?"
              description="Solo se pueden eliminar clientes sin pedidos. Esta acción no se puede deshacer."
              confirmLabel="Eliminar"
              action={deleteCustomer.bind(null, c.id)}
              success="Cliente eliminado"
              redirectTo="/panel/clientes"
            />
          )
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Total comprado" value={formatCOP(spent)} />
        <StatCard label="Pedidos" value={String(orders.length)} hint={`${paid.length} pagados`} />
        <StatCard label="Ticket promedio" value={formatCOP(paid.length ? Math.round(spent / paid.length) : 0)} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1.2fr]">
        <Panel title="Datos del cliente">
          <CustomerEditor initial={{ id: c.id, full_name: c.full_name, email: c.email ?? "", phone: c.phone, document_id: c.document_id, city: c.city, address: c.address, notes: c.notes }} />
        </Panel>
        <Panel title="Historial de compras" bodyClassName="">
          {orders.length === 0 ? (
            <EmptyState title="Sin compras todavía" />
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((o) => (
                <li key={o.id}>
                  <Link href={`/panel/pedidos/${o.id}`} className="flex items-center gap-3 px-5 py-3 text-sm transition-colors hover:bg-blush">
                    <span className="w-20 font-medium">{orderNumber(o.number)}</span>
                    <span className="flex-1 text-xs text-muted">{formatDateTime(o.created_at)} · {o.channel === "mostrador" ? "Mostrador" : "Web"}</span>
                    <StatusBadge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</StatusBadge>
                    <span className="w-28 text-right tabular-nums">{formatCOP(o.total)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
