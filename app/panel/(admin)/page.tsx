import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, Boxes, ReceiptText, ShoppingBag, TrendingUp, Users } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { dateRange, listMovements, lowStock, orderCounts, recentOrders, salesStats, todayRange } from "@/lib/admin-data";
import { MOVEMENT_TYPE, ORDER_STATUS, formatCOP, formatDateTime, formatNumber, orderNumber } from "@/lib/format";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/admin/ui";
import { BarList, RevenueColumns } from "@/components/admin/Charts";
import { MODULES } from "@/lib/permissions";

export const metadata: Metadata = { title: "Dashboard" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function DashboardPage({ searchParams }: PageProps<"/panel">) {
  const sp = await searchParams;
  const staff = await requireStaff("dashboard");
  const range = await dateRange({}, 30);
  const today = await todayRange();
  const seeSales = can(staff.role, "pedidos") || can(staff.role, "reportes");

  const [stats, todayStats, counts, recent, low, moves] = await Promise.all([
    seeSales ? salesStats(range.startIso, range.endIso) : null,
    seeSales ? salesStats(today.startIso, today.endIso) : null,
    seeSales ? orderCounts() : null,
    seeSales ? recentOrders(6) : [],
    lowStock(8),
    listMovements({}, 8),
  ]);
  const recentList = recent ?? [];
  const denied = typeof sp["sin-permiso"] === "string" ? sp["sin-permiso"] : null;

  return (
    <>
      <PageHeader
        title={`Hola${staff.fullName ? `, ${staff.fullName.split(" ")[0]}` : ""}`}
        description="Así va Universo Deco en los últimos 30 días."
      />
      {denied && denied in MODULES && (
        <p className="animate-fade-in mb-6 rounded-2xl border border-gold/40 bg-blush px-4 py-3 text-sm">
          Tu rol no tiene acceso a {MODULES[denied as keyof typeof MODULES].label}.
        </p>
      )}

      {stats && todayStats && counts && (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Ingresos (30 días)" value={formatCOP(stats.revenue)} hint={`Hoy: ${formatCOP(todayStats.revenue)}`} icon={<TrendingUp className="size-5" />} />
            <StatCard label="Pedidos pagados" value={formatNumber(stats.paid_orders)} hint={`Ticket promedio ${formatCOP(stats.avg_ticket)}`} icon={<ReceiptText className="size-5" />} />
            <StatCard
              label="Por atender"
              value={formatNumber((counts.pendiente ?? 0) + (counts.pagado ?? 0) + (counts.preparando ?? 0) + (counts.listo_recoger ?? 0))}
              hint={`${counts.pendiente ?? 0} esperando pago · ${counts.pagado ?? 0} por preparar`}
              tone={(counts.pagado ?? 0) > 0 ? "warn" : undefined}
              icon={<ShoppingBag className="size-5" />}
            />
            <StatCard label="Clientes nuevos" value={formatNumber(stats.new_customers)} hint={`${formatNumber(stats.units)} unidades vendidas`} icon={<Users className="size-5" />} />
          </div>

          <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
            <Panel title="Ingresos por día" description="Pedidos con pago aprobado · últimos 30 días">
              <RevenueColumns series={stats.series} />
            </Panel>
            <Panel title="Más vendidos" description="Por ingresos en el periodo">
              {stats.top_products.length ? (
                <BarList items={stats.top_products.slice(0, 6).map((p) => ({ label: p.name, sub: `${p.units} und.`, value: p.revenue }))} />
              ) : (
                <EmptyState title="Aún no hay ventas" description="Los productos más vendidos aparecerán aquí." />
              )}
            </Panel>
          </div>
        </>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {seeSales && (
          <Panel
            title="Pedidos recientes"
            className="xl:col-span-2"
            bodyClassName=""
            actions={<Link href="/panel/pedidos" className="text-sm text-gold-dark hover:underline">Ver todos</Link>}
          >
            {recentList.length === 0 ? (
              <EmptyState icon={<ShoppingBag />} title="Sin pedidos todavía" description="Cuando lleguen pedidos de la tienda o ventas de mostrador aparecerán aquí." />
            ) : (
              <ul className="divide-y divide-line">
                {recentList.map((o) => (
                  <li key={o.id}>
                    <Link href={`/panel/pedidos/${o.id}`} className="flex items-center gap-4 px-5 py-3 text-sm transition-colors hover:bg-blush">
                      <span className="w-20 font-medium">{orderNumber(o.number)}</span>
                      <span className="min-w-0 flex-1 truncate">{o.customer_name}</span>
                      <span className="hidden text-xs text-muted sm:inline">{formatDateTime(o.created_at)}</span>
                      <StatusBadge tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</StatusBadge>
                      <span className="w-28 text-right tabular-nums">{formatCOP(o.total)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}

        <Panel
          title="Stock bajo"
          bodyClassName=""
          actions={can(staff.role, "inventario") ? <Link href="/panel/inventario?filtro=bajo" className="text-sm text-gold-dark hover:underline">Inventario</Link> : undefined}
        >
          {low.length === 0 ? (
            <EmptyState icon={<Boxes />} title="Todo en orden" description="Ningún producto está por debajo de su mínimo." />
          ) : (
            <ul className="divide-y divide-line">
              {low.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                  <div className="relative size-9 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="36px" className="object-cover" />}
                  </div>
                  <span className="min-w-0 flex-1 truncate">{p.name}</span>
                  <StatusBadge tone={p.stock === 0 ? "danger" : "warn"}>
                    {p.stock === 0 ? <><AlertTriangle className="size-3" /> Agotado</> : `${p.stock} und.`}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Actividad de inventario" className={seeSales ? "xl:col-span-3" : "xl:col-span-2"} bodyClassName="">
          {moves.rows.length === 0 ? (
            <EmptyState title="Sin movimientos" />
          ) : (
            <ul className="divide-y divide-line">
              {moves.rows.map((m) => (
                <li key={m.id} className="flex items-center gap-4 px-5 py-2.5 text-sm">
                  <span className="hidden w-36 shrink-0 text-xs text-muted sm:block">{formatDateTime(m.created_at)}</span>
                  <span className="min-w-0 flex-1 truncate">{m.products?.name}</span>
                  <span className="hidden text-xs text-muted md:block">{m.reason}</span>
                  <StatusBadge tone={m.quantity > 0 ? "ok" : "muted"} dot={false}>
                    {MOVEMENT_TYPE[m.type]} {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                  </StatusBadge>
                  <span className="w-16 text-right text-xs text-muted tabular-nums">Quedan {m.stock_after}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
