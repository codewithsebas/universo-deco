import type { Metadata } from "next";
import { requireStaff } from "@/lib/auth";
import { allCategories } from "@/lib/admin-data";
import CategoryManager from "@/components/admin/CategoryManager";
import { PageHeader } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Categorías" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

export default async function CategoriasPage() {
  await requireStaff("categorias");
  const categories = await allCategories();
  return (
    <>
      <PageHeader title="Categorías" description="Organiza el catálogo y el menú de la tienda." />
      <CategoryManager
        categories={categories.map((c) => ({
          id: c.id, slug: c.slug, name: c.name, description: c.description, image_url: c.image_url,
          position: c.position, is_active: c.is_active, count: c.products[0]?.count ?? 0,
        }))}
      />
    </>
  );
}
