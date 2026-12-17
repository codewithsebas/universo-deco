import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import CounterSale from "@/components/admin/CounterSale";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Venta de mostrador" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function NuevaVentaPage() {
  await requireStaff("ventas");
  return (
    <>
      <PageHeader title="Venta de mostrador" description="Registra una venta en el local. Descuenta el inventario y queda como pedido entregado." back={{ href: "/panel/ventas", label: "Ventas" }} />
      <CounterSale />
    </>
  );
}
