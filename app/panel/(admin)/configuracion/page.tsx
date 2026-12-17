import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { storeSettings } from "@/lib/admin-data";
import SettingsForm from "@/components/admin/SettingsForm";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Configuración" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function ConfiguracionPage() {
  await requireStaff("configuracion");
  const s = await storeSettings();
  const settings = {
    store_name: s.store_name, legal_name: s.legal_name, tax_id: s.tax_id, email: s.email, phone: s.phone, whatsapp: s.whatsapp,
    address: s.address, city: s.city, hours: s.hours, shipping_flat: s.shipping_flat, free_shipping_from: s.free_shipping_from,
    pickup_ready_hours: s.pickup_ready_hours, default_low_stock: s.default_low_stock, announcement: s.announcement,
    instagram_url: s.instagram_url, facebook_url: s.facebook_url,
  };
  return (
    <>
      <PageHeader title="Configuración" description="Datos de la tienda, del local y parámetros de envío." />
      <SettingsForm initial={settings} />
    </>
  );
}
