import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { canEditCatalog } from "@/lib/permissions";
import { allCategories, storeSettings } from "@/lib/admin-data";
import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Nuevo producto" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function NuevoProductoPage({ searchParams }: PageProps<"/panel/productos/nuevo">) {
  const sp = await searchParams;
  const codigo = typeof sp.codigo === "string" && /^[0-9A-Za-z.\-]{4,64}$/.test(sp.codigo) ? sp.codigo : null;
  const staff = await requireStaff("productos");
  if (!canEditCatalog(staff.role)) redirect("/panel/productos");
  const [categories, settings] = await Promise.all([allCategories(), storeSettings()]);
  return (
    <>
      <PageHeader title="Nuevo producto" back={{ href: "/panel/productos", label: "Productos" }} />
      <ProductForm
        readOnly={false}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          name: "", slug: "", category_id: "", price: "", compare_at_price: "", cost: "", badge: "",
          short_description: "", description: "", colors: [], sizes: [], specs: [], dimensions: "", images: [],
          sku: "", low_stock_threshold: String(settings.default_low_stock), is_active: true, featured: false,
          initial_stock: "", barcodes: codigo ? [codigo] : [],
        }}
      />
    </>
  );
}
