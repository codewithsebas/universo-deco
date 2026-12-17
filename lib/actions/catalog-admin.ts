"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { TAGS } from "@/lib/catalog";
import { ean13, slugify } from "@/lib/format";
import { AuthError, authorize } from "@/lib/auth";
import { canEditCatalog } from "@/lib/permissions";
import { userMessage, type ActionResult } from "@/lib/errors";
import { guarded, maybe, must, ok, UserError } from "./guard";

const money = z.coerce.number().int("Usa un valor entero").min(0, "No puede ser negativo").max(2_000_000_000);
const optionalMoney = z.preprocess((v) => (v === "" || v === null || v === undefined ? null : v), money.nullable());
const barcode = z.string().trim().regex(/^[0-9A-Za-z.\-]{4,64}$/, "Código no válido (4 a 64 caracteres, sin espacios)");

const productSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(2, "Escribe el nombre").max(140),
    slug: z.string().trim().max(80).optional().default(""),
    category_id: z.uuid("Elige una categoría"),
    price: money,
    compare_at_price: optionalMoney,
    cost: optionalMoney,
    badge: z.enum(["Nuevo", "Más vendido", "Oferta"]).nullable().default(null),
    short_description: z.string().trim().max(200).default(""),
    description: z.string().trim().max(4000).default(""),
    colors: z.array(z.object({ name: z.string().trim().min(1).max(40), hex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Color no válido") })).max(12).default([]),
    sizes: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
    specs: z.array(z.object({ label: z.string().trim().min(1).max(60), value: z.string().trim().min(1).max(200) })).max(20).default([]),
    dimensions: z.string().trim().max(200).default(""),
    images: z.array(z.url("URL de imagen no válida")).max(10).default([]),
    sku: z.string().trim().min(2, "Escribe la referencia").max(40).transform((s) => s.toUpperCase()),
    low_stock_threshold: z.coerce.number().int().min(0).max(10000),
    is_active: z.boolean(),
    featured: z.boolean(),
    initial_stock: z.coerce.number().int().min(0).max(100000).optional().default(0),
    barcodes: z.array(barcode).max(10).optional().default([]),
  })
  .refine((v) => v.compare_at_price === null || v.compare_at_price > v.price, {
    path: ["compare_at_price"],
    message: "El precio anterior debe ser mayor que el precio actual",
  });

export type ProductInput = z.input<typeof productSchema>;

async function catalogEditor() {
  const staff = await authorize("productos");
  if (!canEditCatalog(staff.role)) throw new AuthError("Tu rol solo puede consultar productos.");
  return staff;
}

export async function saveProduct(input: ProductInput): Promise<ActionResult<{ id: string }>> {
  return guarded("productos", productSchema, input, async (v, staff) => {
    await catalogEditor();
    const slug = slugify(v.slug || v.name);
    if (!slug) throw new UserError("No se pudo generar la URL del producto.");
    const row = {
      name: v.name,
      slug,
      category_id: v.category_id,
      price: v.price,
      compare_at_price: v.compare_at_price,
      cost: v.cost,
      badge: v.badge,
      short_description: v.short_description,
      description: v.description,
      colors: v.colors,
      sizes: v.sizes,
      specs: v.specs,
      dimensions: v.dimensions,
      images: v.images,
      sku: v.sku,
      low_stock_threshold: v.low_stock_threshold,
      is_active: v.is_active,
      featured: v.featured,
    };
    let id = "";
    if (v.id) {
      id = v.id;
      ok(await db().from("products").update(row).eq("id", id));
    } else {
      const created = must(await db().from("products").insert({ ...row, stock: 0 }).select("id").single());
      id = created.id;
      if (v.barcodes.length) {
        const res = await db().from("product_barcodes").insert(v.barcodes.map((code) => ({ code, product_id: created.id })));
        if (res.error) {
          await db().from("products").delete().eq("id", created.id);
          throw res.error;
        }
      }
      if (v.initial_stock > 0) {
        ok(await db().rpc("adjust_stock", { p_product: created.id, p_type: "inicial", p_quantity: v.initial_stock, p_reason: "Inventario inicial", p_user: staff.userId }));
      }
    }
    updateTag(TAGS.catalog);
    return { id };
  });
}

export async function deleteProduct(id: string): Promise<ActionResult<{ archived: boolean }>> {
  return guarded("productos", z.uuid(), id, async (pid) => {
    await catalogEditor();
    const { count } = await db().from("order_items").select("id", { count: "exact", head: true }).eq("product_id", pid);
    if ((count ?? 0) > 0) {
      // Tiene ventas: se archiva para conservar el historial.
      ok(await db().from("products").update({ is_active: false }).eq("id", pid));
      updateTag(TAGS.catalog);
      return { archived: true };
    }
    ok(await db().from("products").delete().eq("id", pid));
    updateTag(TAGS.catalog);
    return { archived: false };
  });
}

export async function setProductActive(input: { id: string; active: boolean }): Promise<ActionResult> {
  return guarded("productos", z.object({ id: z.uuid(), active: z.boolean() }), input, async (v) => {
    await catalogEditor();
    ok(await db().from("products").update({ is_active: v.active }).eq("id", v.id));
    updateTag(TAGS.catalog);
    return undefined;
  });
}

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

export async function uploadProductImage(form: FormData): Promise<ActionResult<{ url: string }>> {
  try {
    await catalogEditor();
    const file = form.get("file");
    if (!(file instanceof File)) return { ok: false, error: "Selecciona una imagen." };
    const ext = IMAGE_TYPES[file.type];
    if (!ext) return { ok: false, error: "Formato no permitido. Usa JPG, PNG, WebP o AVIF." };
    if (file.size > 5 * 1024 * 1024) return { ok: false, error: "La imagen supera 5 MB." };
    const path = `productos/${crypto.randomUUID()}.${ext}`;
    const up = await db().storage.from("productos").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    if (up.error) return { ok: false, error: "No se pudo subir la imagen." };
    const { data } = db().storage.from("productos").getPublicUrl(path);
    return { ok: true, data: { url: data.publicUrl } };
  } catch (e) {
    if (e instanceof AuthError) return { ok: false, error: e.message };
    return { ok: false, error: userMessage(e, "No se pudo subir la imagen.") };
  }
}

export async function addBarcode(input: { productId: string; code: string }): Promise<ActionResult> {
  return guarded("escaner", z.object({ productId: z.uuid(), code: barcode }), input, async (v, staff) => {
    if (staff.role === "ventas") throw new AuthError("Tu rol no puede asociar códigos.");
    const existing = maybe(await db().from("product_barcodes").select("product_id, products(name)").eq("code", v.code).maybeSingle());
    if (existing) {
      if (existing.product_id === v.productId) return undefined;
      throw new UserError(`Ese código ya pertenece a ${existing.products?.name ?? "otro producto"}.`);
    }
    ok(await db().from("product_barcodes").insert({ code: v.code, product_id: v.productId }));
    updateTag(TAGS.catalog);
    return undefined;
  });
}

export async function removeBarcode(code: string): Promise<ActionResult> {
  return guarded("productos", barcode, code, async (c) => {
    await catalogEditor();
    ok(await db().from("product_barcodes").delete().eq("code", c));
    updateTag(TAGS.catalog);
    return undefined;
  });
}

/** Genera un EAN-13 interno único (prefijo 2 = uso interno de la tienda). */
export async function generateBarcode(): Promise<ActionResult<{ code: string }>> {
  return guarded("productos", z.undefined(), undefined, async () => {
    for (let i = 0; i < 10; i++) {
      const base = "2" + String(Math.floor(Math.random() * 1e11)).padStart(11, "0");
      const code = ean13(base);
      const { data } = await db().from("product_barcodes").select("code").eq("code", code).maybeSingle();
      if (!data) return { code };
    }
    throw new UserError("No se pudo generar un código único. Intenta de nuevo.");
  });
}

// ---------- Categorías ----------
const categorySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(2, "Escribe el nombre").max(60),
  slug: z.string().trim().max(60).optional().default(""),
  description: z.string().trim().max(200).default(""),
  image_url: z.preprocess((v) => (v === "" ? null : v), z.url("URL no válida").nullable()).default(null),
  position: z.coerce.number().int().min(0).max(999),
  is_active: z.boolean(),
});
export type CategoryInput = z.input<typeof categorySchema>;

export async function saveCategory(input: CategoryInput): Promise<ActionResult<{ id: string }>> {
  return guarded("categorias", categorySchema, input, async (v) => {
    const row = { name: v.name, slug: slugify(v.slug || v.name), description: v.description, image_url: v.image_url, position: v.position, is_active: v.is_active };
    const id = v.id
      ? (must(await db().from("categories").update(row).eq("id", v.id).select("id").single())).id
      : (must(await db().from("categories").insert(row).select("id").single())).id;
    updateTag(TAGS.catalog);
    return { id };
  });
}

export async function deleteCategory(id: string): Promise<ActionResult> {
  return guarded("categorias", z.uuid(), id, async (cid) => {
    const { count } = await db().from("products").select("id", { count: "exact", head: true }).eq("category_id", cid);
    if ((count ?? 0) > 0) throw new UserError(`La categoría tiene ${count} productos. Muévelos a otra categoría antes de eliminarla.`);
    ok(await db().from("categories").delete().eq("id", cid));
    updateTag(TAGS.catalog);
    return undefined;
  });
}
