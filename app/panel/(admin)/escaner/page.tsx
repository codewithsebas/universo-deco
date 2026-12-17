import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import Scanner from "@/components/admin/Scanner";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Escáner" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function EscanerPage() {
  const staff = await requireStaff("escaner");
  const warehouse = staff.role !== "ventas";
  return (
    <>
      <PageHeader
        title="Escáner de códigos"
        description="Usa la cámara del celular o computador, un lector USB/Bluetooth (modo teclado) o escribe el código. Cada movimiento actualiza el inventario de la tienda online al instante."
      />
      <Scanner canAdjustIn={warehouse} canAssign={warehouse} />
    </>
  );
}
