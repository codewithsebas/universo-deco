import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { canEditCatalog } from "@/lib/permissions";
import { allCategories, getProductForEdit } from "@/lib/admin-data";
import ProductForm from "@/components/admin/ProductForm";
import { PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import type { Color, Spec } from "@/lib/types";

export const metadata: Metadata = { title: "Editar producto" };
// Panel por sesión: la navegación puede esperar a los datos (se muestra loading.tsx).
export const instant = false;

const UUID = /^[0-9a-f-]{36}$/i;

export default async function EditarProductoPage({ params }: PageProps<"/panel/productos/[id]">) {
  const { id } = await params;
  const staff = await requireStaff("productos");
  if (!UUID.test(id)) notFound();
  const [p, categories] = await Promise.all([getProductForEdit(id), allCategories()]);
  if (!p) notFound();
  const colors = (Array.isArray(p.colors) ? p.colors : []) as Color[];
  const specs = (Array.isArray(p.specs) ? p.specs : []) as Spec[];
  const badge = p.badge === "Nuevo" || p.badge === "Más vendido" || p.badge === "Oferta" ? p.badge : "";

  return (
    <>
      <PageHeader
        title={p.name}
        description={`Ref. ${p.sku}`}
        back={{ href: "/panel/productos", label: "Productos" }}
        actions={
          p.is_active && (
            <Button asChild variant="outline">
              <Link href={`/producto/${p.slug}`} target="_blank">
                <ExternalLink /> Ver en la tienda
              </Link>
            </Button>
          )
        }
      />
      <ProductForm
        readOnly={!canEditCatalog(staff.role)}
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        initial={{
          id: p.id,
          name: p.name,
          slug: p.slug,
          category_id: p.category_id,
          price: String(p.price),
          compare_at_price: p.compare_at_price == null ? "" : String(p.compare_at_price),
          cost: p.cost == null ? "" : String(p.cost),
          badge,
          short_description: p.short_description,
          description: p.description,
          colors,
          sizes: p.sizes,
          specs,
          dimensions: p.dimensions,
          images: p.images,
          sku: p.sku,
          low_stock_threshold: String(p.low_stock_threshold),
          is_active: p.is_active,
          featured: p.featured,
          initial_stock: "",
          barcodes: [...p.product_barcodes].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((b) => b.code),
          stock: p.stock,
        }}
      />
    </>
  );
}
