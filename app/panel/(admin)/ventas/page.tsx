import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plus, ReceiptText } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { dateRange, listOrders, PAGE_SIZE, salesStats } from "@/lib/admin-data";
import { PAYMENT_METHOD_LABEL, formatCOP, formatDateTime, formatNumber, orderNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Pagination, StatCard } from "@/components/admin/ui";
import { DateRange, FilterBar } from "@/components/admin/Filters";

export const metadata: Metadata = { title: "Ventas" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function VentasPage({ searchParams }: PageProps<"/panel/ventas">) {
  const sp = await searchParams;
  await requireStaff("ventas");
  const range = await dateRange(sp, 30);
  const [{ rows, total, page }, stats] = await Promise.all([
    listOrders(sp, { paidOnly: true, startIso: range.startIso, endIso: range.endIso }),
    salesStats(range.startIso, range.endIso),
  ]);
  const web = stats.by_channel.find((c) => c.channel === "web");
  const pos = stats.by_channel.find((c) => c.channel === "mostrador");
  const link = (n: number) => {
    const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    u.set("page", String(n));
    return `/panel/ventas?${u}`;
  };

  return (
    <>
      <PageHeader
        title="Ventas"
        description="Operaciones con pago aprobado, de la tienda online y del mostrador."
        actions={
          <>
            <Button asChild variant="outline"><a href={`/panel/reportes/exportar?tipo=ventas&desde=${range.from}&hasta=${range.to}`}><Download /> CSV</a></Button>
            <Button asChild><Link href="/panel/ventas/nueva"><Plus /> Venta de mostrador</Link></Button>
          </>
        }
      />
      <div className="mb-4"><DateRange from={range.from} to={range.to} /></div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Ingresos" value={formatCOP(stats.revenue)} hint={`${formatNumber(stats.paid_orders)} ventas`} />
        <StatCard label="Ticket promedio" value={formatCOP(stats.avg_ticket)} />
        <StatCard label="Tienda online" value={formatCOP(web?.revenue ?? 0)} hint={`${web?.orders ?? 0} ventas`} />
        <StatCard label="Mostrador" value={formatCOP(pos?.revenue ?? 0)} hint={`${pos?.orders ?? 0} ventas`} />
      </div>
      <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-paper">
        <FilterBar
          placeholder="Buscar por número o cliente"
          selects={[{ name: "canal", label: "Todos los canales", options: [{ value: "web", label: "Tienda online" }, { value: "mostrador", label: "Mostrador" }] }]}
        />
        {rows.length === 0 ? (
          <EmptyState icon={<ReceiptText />} title="Sin ventas en este periodo" description="Cambia el rango de fechas o registra una venta de mostrador." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Venta</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Canal</TableHead>
                <TableHead className="hidden lg:table-cell">Medio</TableHead>
                <TableHead className="hidden md:table-cell">Fecha de pago</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => (
                <TableRow key={o.id}>
                  <TableCell><Link href={`/panel/pedidos/${o.id}`} className="font-medium hover:text-gold-dark">{orderNumber(o.number)}</Link></TableCell>
                  <TableCell className="max-w-48 truncate">{o.customer_name}</TableCell>
                  <TableCell className="hidden md:table-cell">{o.channel === "mostrador" ? "Mostrador" : "Tienda online"}</TableCell>
                  <TableCell className="hidden text-sm text-muted lg:table-cell">{PAYMENT_METHOD_LABEL[o.payment_method] ?? o.payment_method}</TableCell>
                  <TableCell className="hidden text-xs text-muted md:table-cell">{formatDateTime(o.paid_at ?? o.created_at)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCOP(o.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} href={link} />
      </div>
    </>
  );
}
