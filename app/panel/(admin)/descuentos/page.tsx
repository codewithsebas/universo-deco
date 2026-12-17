import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { allCategories, listCoupons, nowMs } from "@/lib/admin-data";
import CouponManager from "@/components/admin/CouponManager";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Descuentos" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function DescuentosPage() {
  await requireStaff("descuentos");
  const [coupons, categories, now] = await Promise.all([listCoupons(), allCategories(), nowMs()]);
  return (
    <>
      <PageHeader
        title="Descuentos"
        description="Cupones con reglas de compra mínima, vigencia, límite de usos y categoría. Para promociones de producto usa el “precio anterior” en la ficha del producto."
      />
      <CouponManager coupons={coupons} categories={categories.map((c) => ({ id: c.id, name: c.name }))} now={now} />
    </>
  );
}
