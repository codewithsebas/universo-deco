import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Boxes, ScanBarcode } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { inventoryValue, listInventory, listMovements, lowStock, one, PAGE_SIZE, staffNames } from "@/lib/admin-data";
import { MOVEMENT_TYPE, formatCOP, formatDateTime, formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Pagination, StatCard, StatusBadge } from "@/components/admin/ui";
import { FilterBar } from "@/components/admin/Filters";
import StockAdjust from "@/components/admin/StockAdjust";

export const metadata: Metadata = { title: "Inventario" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function InventarioPage({ searchParams }: PageProps<"/panel/inventario">) {
  const sp = await searchParams;
  await requireStaff("inventario");
  const tab = one(sp, "vista") === "movimientos" ? "movimientos" : "existencias";
  const [value, low, names] = await Promise.all([inventoryValue(), lowStock(500), staffNames()]);
  const stock = tab === "existencias" ? await listInventory(sp) : null;
  const moves = tab === "movimientos" ? await listMovements(sp) : null;
  const link = (patch: Record<string, string | null>) => {
    const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    for (const [k, v] of Object.entries(patch)) {
      if (v) u.set(k, v);
      else u.delete(k);
    }
    return `/panel/inventario?${u}`;
  };

  return (
    <>
      <PageHeader
        title="Inventario"
        description="Un solo inventario para la tienda online y el local. Cada cambio queda registrado."
        actions={<Button asChild variant="outline"><Link href="/panel/escaner"><ScanBarcode /> Abrir escáner</Link></Button>}
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Unidades en stock" value={formatNumber(value.units)} />
        <StatCard label="Valor a precio de venta" value={formatCOP(value.retail)} />
        <StatCard label="Valor al costo" value={formatCOP(value.cost)} hint={value.withoutCost ? `${value.withoutCost} productos sin costo registrado` : undefined} tone={value.withoutCost ? "warn" : undefined} />
        <StatCard label="Alertas de stock" value={formatNumber(low.length)} hint={`${low.filter((l) => l.stock === 0).length} agotados`} tone={low.length ? "danger" : "ok"} />
      </div>

      <div className="mt-6 flex gap-1 rounded-full border border-line bg-paper p-1 text-sm w-fit">
        {(["existencias", "movimientos"] as const).map((t) => (
          <Link key={t} href={link({ vista: t === "existencias" ? null : t, page: null, q: null, filtro: null, tipo: null })} className={`press rounded-full px-4 py-1.5 ${tab === t ? "bg-ink text-white" : "text-muted hover:text-ink"}`}>
            {t === "existencias" ? "Existencias" : "Movimientos"}
          </Link>
        ))}
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-paper">
        {stock && (
          <>
            <FilterBar
              placeholder="Buscar por nombre o SKU"
              selects={[{ name: "filtro", label: "Todas las existencias", options: [{ value: "bajo", label: "Stock bajo" }, { value: "agotados", label: "Agotados" }] }]}
            />
            {stock.rows.length === 0 ? (
              <EmptyState icon={<Boxes />} title="Sin resultados" description="No hay productos con ese filtro." />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead className="text-right">Existencias</TableHead>
                    <TableHead className="hidden text-right md:table-cell">Mínimo</TableHead>
                    <TableHead className="hidden text-right lg:table-cell">Valor</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {stock.rows.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-sand">
                            {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="40px" className="object-cover" />}
                          </div>
                          <div className="min-w-0">
                            <Link href={`/panel/productos/${p.id}`} className="truncate font-medium hover:text-gold-dark">{p.name}</Link>
                            <div className="text-xs text-muted">{p.sku} · {p.categories?.name}{!p.is_active && " · oculto"}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <StatusBadge tone={p.stock === 0 ? "danger" : p.stock <= p.low_stock_threshold ? "warn" : "ok"}>
                          {p.stock === 0 ? "Agotado" : `${p.stock} und.`}
                        </StatusBadge>
                      </TableCell>
                      <TableCell className="hidden text-right text-muted md:table-cell">{p.low_stock_threshold}</TableCell>
                      <TableCell className="hidden text-right tabular-nums lg:table-cell">{formatCOP(p.stock * p.price)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button asChild variant="ghost" size="sm"><Link href={link({ vista: "movimientos", producto: p.id, page: null })}>Historial</Link></Button>
                          <StockAdjust product={{ id: p.id, name: p.name, stock: p.stock }} />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <Pagination page={stock.page} pageSize={PAGE_SIZE} total={stock.total} href={(n) => link({ page: String(n) })} />
          </>
        )}

        {moves && (
          <>
            <FilterBar
              placeholder="Buscar producto"
              selects={[{ name: "tipo", label: "Todos los tipos", options: Object.entries(MOVEMENT_TYPE).map(([value, label]) => ({ value, label })) }]}
            >
              {one(sp, "producto") && <Link href={link({ producto: null, page: null })} className="text-sm text-gold-dark hover:underline">Ver todos los productos</Link>}
            </FilterBar>
            {moves.rows.length === 0 ? (
              <EmptyState title="Sin movimientos" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Producto</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Saldo</TableHead>
                    <TableHead className="hidden lg:table-cell">Detalle</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {moves.rows.map((m) => (
                    <TableRow key={m.id}>
                      <TableCell className="text-xs text-muted">{formatDateTime(m.created_at)}</TableCell>
                      <TableCell className="max-w-56 truncate">{m.products?.name}</TableCell>
                      <TableCell><StatusBadge tone={m.type === "venta" ? "info" : m.quantity > 0 ? "ok" : "muted"} dot={false}>{MOVEMENT_TYPE[m.type]}</StatusBadge></TableCell>
                      <TableCell className={`text-right font-medium tabular-nums ${m.quantity > 0 ? "text-success" : "text-danger"}`}>{m.quantity > 0 ? `+${m.quantity}` : m.quantity}</TableCell>
                      <TableCell className="text-right tabular-nums text-muted">{m.stock_before} → <span className="text-ink">{m.stock_after}</span></TableCell>
                      <TableCell className="hidden max-w-72 truncate text-xs text-muted lg:table-cell">
                        {m.order_id ? <Link href={`/panel/pedidos/${m.order_id}`} className="text-gold-dark hover:underline">{m.reason}</Link> : m.reason}
                        {m.created_by && <span> · {names[m.created_by] ?? "Equipo"}</span>}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
            <Pagination page={moves.page} pageSize={PAGE_SIZE} total={moves.total} href={(n) => link({ page: String(n) })} />
          </>
        )}
      </div>
    </>
  );
}
