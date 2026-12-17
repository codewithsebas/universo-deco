import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { listTransactions, PAGE_SIZE, paymentMethods } from "@/lib/admin-data";
import { wompiStatus } from "@/lib/payments/wompi";
import { siteOrigin } from "@/lib/site";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS, formatCOP, formatDateTime, orderNumber } from "@/lib/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, PageHeader, Pagination, Panel, StatusBadge } from "@/components/admin/ui";
import { FilterBar } from "@/components/admin/Filters";
import PaymentMethodCard from "@/components/admin/PaymentMethodCard";

export const metadata: Metadata = { title: "Métodos de pago" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function PagosPage({ searchParams }: PageProps<"/panel/pagos">) {
  const sp = await searchParams;
  await requireStaff("pagos");
  const [methods, tx, origin] = await Promise.all([paymentMethods(), listTransactions(sp), siteOrigin()]);
  const wompi = wompiStatus();
  const link = (n: number) => {
    const u = new URLSearchParams(Object.entries(sp).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])));
    u.set("page", String(n));
    return `/panel/pagos?${u}`;
  };

  return (
    <>
      <PageHeader title="Métodos de pago" description="Configura qué medios ve el cliente en el checkout y consulta cada transacción." />
      <div className="grid gap-4 xl:grid-cols-3">
        {methods.map((m) => {
          if (m.code !== "wompi" && m.code !== "transferencia" && m.code !== "efectivo_local") return null;
          const blocked = m.code === "wompi" && !wompi.configured ? "missing" : m.code === "transferencia" && m.instructions.length < 10 ? "missing" : undefined;
          return (
            <PaymentMethodCard key={m.code} method={{ code: m.code, name: m.name, description: m.description, instructions: m.instructions, enabled: m.enabled }} blocked={blocked}>
              {m.code === "wompi" && (
                <div className="mt-4 space-y-2 rounded-xl bg-cream p-3 text-xs text-muted">
                  {wompi.configured ? (
                    <p>Credenciales cargadas · ambiente <span className="font-medium text-ink">{wompi.environment ?? "desconocido"}</span>.</p>
                  ) : (
                    <p className="text-danger">Faltan variables en el servidor: <span className="font-mono">{wompi.missing.join(", ")}</span>. Se obtienen en el dashboard de Wompi (Desarrolladores → Secretos para integración técnica).</p>
                  )}
                  <p>URL de eventos para configurar en Wompi: <span className="break-all font-mono text-ink">{origin}/api/webhooks/wompi</span></p>
                </div>
              )}
              {m.code === "efectivo_local" && <p className="mt-4 rounded-xl bg-cream p-3 text-xs text-muted">Solo se ofrece cuando el cliente elige recoger en el local. Registra el pago desde el pedido al recibirlo.</p>}
            </PaymentMethodCard>
          );
        })}
      </div>

      <Panel title="Transacciones" className="mt-6" bodyClassName="">
        <FilterBar search={false} selects={[{ name: "estado", label: "Todos los estados", options: Object.entries(PAYMENT_STATUS).map(([value, v]) => ({ value, label: v.label })) }]} />
        {tx.rows.length === 0 ? (
          <EmptyState icon={<CreditCard />} title="Sin transacciones" description="Aquí aparecen los pagos de Wompi y los registrados manualmente." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Fecha</TableHead>
                <TableHead>Pedido</TableHead>
                <TableHead>Origen</TableHead>
                <TableHead className="hidden lg:table-cell">Referencia</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Monto</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tx.rows.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="text-xs text-muted">{formatDateTime(t.created_at)}</TableCell>
                  <TableCell>
                    {t.orders && <Link href={`/panel/pedidos/${t.orders.id}`} className="font-medium hover:text-gold-dark">{orderNumber(t.orders.number)}</Link>}
                    <div className="text-xs text-muted">{t.orders?.customer_name}</div>
                  </TableCell>
                  <TableCell className="text-sm">{t.provider === "wompi" ? `Wompi${t.method ? ` · ${t.method}` : ""}` : PAYMENT_METHOD_LABEL[t.method] ?? "Manual"}</TableCell>
                  <TableCell className="hidden max-w-48 truncate font-mono text-xs text-muted lg:table-cell">{t.provider_reference ?? "—"}</TableCell>
                  <TableCell><StatusBadge tone={PAYMENT_STATUS[t.status].tone}>{PAYMENT_STATUS[t.status].label}</StatusBadge></TableCell>
                  <TableCell className="text-right tabular-nums">{formatCOP(t.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <Pagination page={tx.page} pageSize={PAGE_SIZE} total={tx.total} href={link} />
      </Panel>
    </>
  );
}
