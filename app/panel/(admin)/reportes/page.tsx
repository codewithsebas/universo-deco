import type { Metadata } from "next";
import { Download } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { dateRange, inventoryValue, lowStock, salesStats } from "@/lib/admin-data";
import { PAYMENT_METHOD_LABEL, formatCOP, formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Panel, StatCard, StatusBadge } from "@/components/admin/ui";
import { DateRange } from "@/components/admin/Filters";
import { BarList, RevenueColumns } from "@/components/admin/Charts";

export const metadata: Metadata = { title: "Reportes" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function ReportesPage({ searchParams }: PageProps<"/panel/reportes">) {
  const sp = await searchParams;
  await requireStaff("reportes");
  const range = await dateRange(sp, 30);
  const [s, inv, low] = await Promise.all([salesStats(range.startIso, range.endIso), inventoryValue(), lowStock(500)]);
  const q = `desde=${range.from}&hasta=${range.to}`;

  return (
    <>
      <PageHeader
        title="Reportes"
        description="Ventas, productos e inventario con datos en vivo."
        actions={
          <>
            <Button asChild variant="outline" size="sm"><a href={`/panel/reportes/exportar?tipo=ventas&${q}`}><Download /> Ventas</a></Button>
            <Button asChild variant="outline" size="sm"><a href={`/panel/reportes/exportar?tipo=productos&${q}`}><Download /> Más vendidos</a></Button>
            <Button asChild variant="outline" size="sm"><a href="/panel/reportes/exportar?tipo=inventario"><Download /> Inventario</a></Button>
          </>
        }
      />
      <div className="mb-4"><DateRange from={range.from} to={range.to} /></div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Ingresos" value={formatCOP(s.revenue)} hint={`${formatNumber(s.paid_orders)} ventas pagadas`} />
        <StatCard label="Ticket promedio" value={formatCOP(s.avg_ticket)} hint={`${formatNumber(s.units)} unidades`} />
        <StatCard label="Descuentos otorgados" value={formatCOP(s.discounts)} />
        <StatCard label="Pedidos cancelados" value={formatNumber(s.cancelled)} hint={`de ${formatNumber(s.orders + s.cancelled)} pedidos creados`} tone={s.cancelled ? "warn" : undefined} />
      </div>

      <Panel title="Ingresos por día" description="Pedidos con pago aprobado" className="mt-6">
        <RevenueColumns series={s.series} />
      </Panel>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <Panel title="Productos más vendidos" bodyClassName="">
          {s.top_products.length === 0 ? (
            <EmptyState title="Sin ventas en el periodo" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Unidades</TableHead>
                  <TableHead className="text-right">Ingresos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {s.top_products.map((p, i) => (
                  <TableRow key={p.key}>
                    <TableCell className="text-muted">{i + 1}</TableCell>
                    <TableCell><div className="font-medium">{p.name}</div><div className="text-xs text-muted">{p.sku}</div></TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(p.units)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatCOP(p.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Panel>
        <div className="space-y-6">
          <Panel title="Por categoría">
            {s.by_category.length ? <BarList items={s.by_category.map((c) => ({ label: c.name, sub: `${c.units} und.`, value: c.revenue }))} /> : <p className="text-sm text-muted">Sin datos.</p>}
          </Panel>
          <Panel title="Por medio de pago">
            {s.by_payment.length ? <BarList items={s.by_payment.map((p) => ({ label: PAYMENT_METHOD_LABEL[p.code] ?? p.code, sub: `${p.orders} ventas`, value: p.revenue }))} /> : <p className="text-sm text-muted">Sin datos.</p>}
          </Panel>
          <Panel title="Por canal">
            {s.by_channel.length ? <BarList items={s.by_channel.map((c) => ({ label: c.channel === "web" ? "Tienda online" : "Mostrador", sub: `${c.orders} ventas`, value: c.revenue }))} /> : <p className="text-sm text-muted">Sin datos.</p>}
          </Panel>
        </div>
      </div>

      <h2 className="mt-10 font-serif text-2xl">Inventario</h2>
      <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Unidades" value={formatNumber(inv.units)} />
        <StatCard label="Valor a precio de venta" value={formatCOP(inv.retail)} />
        <StatCard label="Valor al costo" value={formatCOP(inv.cost)} hint={inv.withoutCost ? `${inv.withoutCost} productos sin costo` : undefined} tone={inv.withoutCost ? "warn" : undefined} />
        <StatCard label="Agotados / bajos" value={`${low.filter((l) => l.stock === 0).length} / ${low.filter((l) => l.stock > 0).length}`} tone={low.length ? "danger" : "ok"} />
      </div>
      {low.length > 0 && (
        <Panel title="Para reabastecer" className="mt-6" bodyClassName="">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="text-right">Existencias</TableHead>
                <TableHead className="text-right">Mínimo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {low.map((p) => (
                <TableRow key={p.id}>
                  <TableCell><div className="font-medium">{p.name}</div><div className="text-xs text-muted">{p.sku}</div></TableCell>
                  <TableCell className="text-right"><StatusBadge tone={p.stock === 0 ? "danger" : "warn"}>{p.stock}</StatusBadge></TableCell>
                  <TableCell className="text-right text-muted">{p.low_stock_threshold}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      )}
    </>
  );
}
