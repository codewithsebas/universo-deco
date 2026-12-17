import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { listCustomers, PAGE_SIZE } from "@/lib/admin-data";
import { formatCOP, formatDate } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Pagination } from "@/components/admin/ui";
import { FilterBar } from "@/components/admin/Filters";
import { NewCustomerButton } from "@/components/admin/CustomerForm";

export const metadata: Metadata = { title: "Clientes" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function ClientesPage({ searchParams }: PageProps<"/panel/clientes">) {
  const sp = await searchParams;
  await requireStaff("clientes");
  const { rows, total, page } = await listCustomers(sp);
  const link = (n: number) => {
    const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    u.set("page", String(n));
    return `/panel/clientes?${u}`;
  };
  return (
    <>
      <PageHeader title="Clientes" description={`${total} clientes registrados.`} actions={<NewCustomerButton />} />
      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        <FilterBar placeholder="Buscar por nombre, correo, celular o documento" />
        {rows.length === 0 ? (
          <EmptyState icon={<Users />} title="Sin clientes" description="Los clientes aparecen aquí cuando compran o cuando los registras." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden md:table-cell">Contacto</TableHead>
                <TableHead className="text-right">Pedidos</TableHead>
                <TableHead className="text-right">Total comprado</TableHead>
                <TableHead className="hidden lg:table-cell">Última compra</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.id} className="group">
                  <TableCell>
                    <Link href={`/panel/clientes/${c.id}`} className="flex items-center gap-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-sand font-serif text-gold-dark">{c.full_name.slice(0, 1).toUpperCase()}</span>
                      <span>
                        <span className="block font-medium group-hover:text-gold-dark">{c.full_name}</span>
                        <span className="block text-xs text-muted">{c.city || "—"}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden text-sm md:table-cell">
                    <div>{c.email ?? "Sin correo"}</div>
                    <div className="text-xs text-muted">{c.phone}</div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{c.ordersCount}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCOP(c.spent)}</TableCell>
                  <TableCell className="hidden text-xs text-muted lg:table-cell">{c.lastOrder ? formatDate(c.lastOrder) : "—"}</TableCell>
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
