import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Package, Plus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { canEditCatalog } from "@/lib/permissions";
import { allCategories, listProducts, PAGE_SIZE } from "@/lib/admin-data";
import { formatCOP } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Pagination, StatusBadge } from "@/components/admin/ui";
import { FilterBar } from "@/components/admin/Filters";

export const metadata: Metadata = { title: "Productos" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function ProductosPage({ searchParams }: PageProps<"/panel/productos">) {
  const sp = await searchParams;
  const staff = await requireStaff("productos");
  const [{ rows, total, page }, categories] = await Promise.all([listProducts(sp), allCategories()]);
  const editable = canEditCatalog(staff.role);
  const qs = (p: number) => {
    const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    u.set("page", String(p));
    return `/panel/productos?${u}`;
  };

  return (
    <>
      <PageHeader
        title="Productos"
        description={`${total} ${total === 1 ? "producto" : "productos"} en el catálogo. El stock se gestiona desde Inventario o el escáner.`}
        actions={
          editable && (
            <Button asChild>
              <Link href="/panel/productos/nuevo"><Plus /> Nuevo producto</Link>
            </Button>
          )
        }
      />
      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        <FilterBar
          placeholder="Buscar por nombre o SKU"
          selects={[
            { name: "categoria", label: "Todas las categorías", options: categories.map((c) => ({ value: c.id, label: c.name })) },
            { name: "estado", label: "Todos los estados", options: [{ value: "activos", label: "Publicados" }, { value: "inactivos", label: "Ocultos" }, { value: "agotados", label: "Agotados" }] },
          ]}
        />
        {rows.length === 0 ? (
          <EmptyState icon={<Package />} title="No hay productos" description="Ajusta la búsqueda o crea un producto nuevo." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="hidden md:table-cell">Categoría</TableHead>
                <TableHead className="text-right">Precio</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead>Estado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id} className="group">
                  <TableCell>
                    <Link href={`/panel/productos/${p.id}`} className="flex items-center gap-3">
                      <div className="relative size-11 shrink-0 overflow-hidden rounded-lg bg-sand">
                        {p.images[0] && <Image src={p.images[0]} alt="" fill sizes="44px" className="object-cover transition duration-500 group-hover:scale-110" />}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-medium transition-colors group-hover:text-gold-dark">{p.name}</div>
                        <div className="text-xs text-muted">
                          {p.sku}
                          {p.product_barcodes[0] && <span className="ml-2 font-mono">{p.product_barcodes[0].code}</span>}
                        </div>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-muted md:table-cell">{p.categories?.name}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {formatCOP(p.price)}
                    {p.compare_at_price && <div className="text-xs text-muted line-through">{formatCOP(p.compare_at_price)}</div>}
                  </TableCell>
                  <TableCell className="text-right">
                    <StatusBadge tone={p.stock === 0 ? "danger" : p.stock <= p.low_stock_threshold ? "warn" : "ok"}>{p.stock}</StatusBadge>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      <StatusBadge tone={p.is_active ? "ok" : "muted"}>{p.is_active ? "Publicado" : "Oculto"}</StatusBadge>
                      {p.featured && <StatusBadge tone="warn" dot={false}>Destacado</StatusBadge>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} href={qs} />
      </div>
    </>
  );
}
