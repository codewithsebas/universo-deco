import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/supabase/admin";
import type { ProductRow } from "@/lib/database.types";
import { searchKey } from "@/lib/format";
import type { Badge, Category, CheckoutPaymentMethod, Color, Product, SortKey, Spec, StoreInfo } from "@/lib/types";
import { wompiConfigured } from "@/lib/payments/wompi";

// Etiquetas de caché: cualquier cambio en el panel las invalida.
export const TAGS = { catalog: "catalog", settings: "settings", payments: "payment-methods" } as const;

const PRODUCT_SELECT =
  "id, slug, name, price, compare_at_price, badge, short_description, description, colors, sizes, specs, dimensions, images, sku, stock, low_stock_threshold, featured, category_id, categories!inner(id, slug, name, is_active), product_barcodes(code, created_at)";

type ProductQueryRow = Pick<
  ProductRow,
  | "id" | "slug" | "name" | "price" | "compare_at_price" | "badge" | "short_description" | "description" | "colors"
  | "sizes" | "specs" | "dimensions" | "images" | "sku" | "stock" | "low_stock_threshold" | "featured" | "category_id"
> & {
  categories: { id: string; slug: string; name: string; is_active: boolean };
  product_barcodes: { code: string; created_at: string }[];
};

const BADGES: Badge[] = ["Nuevo", "Más vendido", "Oferta"];

function isColor(v: unknown): v is Color {
  return typeof v === "object" && v !== null && "name" in v && "hex" in v && typeof v.name === "string" && typeof v.hex === "string";
}
function isSpec(v: unknown): v is Spec {
  return typeof v === "object" && v !== null && "label" in v && "value" in v && typeof v.label === "string" && typeof v.value === "string";
}

export function toProduct(r: ProductQueryRow): Product {
  const codes = [...(r.product_barcodes ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: { id: r.categories.id, slug: r.categories.slug, name: r.categories.name },
    price: r.price,
    oldPrice: r.compare_at_price,
    badge: BADGES.find((b) => b === r.badge) ?? null,
    image: r.images[0] ?? null,
    gallery: r.images,
    short: r.short_description,
    description: r.description,
    colors: Array.isArray(r.colors) ? r.colors.filter(isColor) : [],
    sizes: r.sizes,
    specs: Array.isArray(r.specs) ? r.specs.filter(isSpec) : [],
    dimensions: r.dimensions,
    stock: r.stock,
    lowStockThreshold: r.low_stock_threshold,
    sku: r.sku,
    barcode: codes[0]?.code ?? null,
    featured: r.featured,
  };
}

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function getStoreInfo(): Promise<StoreInfo> {
  "use cache";
  cacheTag(TAGS.settings);
  cacheLife("hours");
  const { data: s, error } = await db().from("store_settings").select("*").eq("id", 1).maybeSingle();
  if (error) throw new Error(error.message);
  return {
    name: s?.store_name ?? "Universo Deco",
    email: s?.email ?? "",
    phone: s?.phone ?? "",
    whatsapp: s?.whatsapp ?? "",
    address: s?.address ?? "",
    city: s?.city ?? "",
    hours: s?.hours ?? "",
    shippingFlat: s?.shipping_flat ?? 0,
    freeShippingFrom: s?.free_shipping_from ?? 0,
    pickupReadyHours: s?.pickup_ready_hours ?? 24,
    announcement: s?.announcement ?? "",
    instagramUrl: s?.instagram_url ?? "",
    facebookUrl: s?.facebook_url ?? "",
  };
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const rows = check(
    await db()
      .from("categories")
      .select("id, slug, name, description, image_url, products(count)")
      .eq("is_active", true)
      .eq("products.is_active", true)
      .order("position")
      .order("name"),
  );
  return rows.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    description: c.description,
    image: c.image_url,
    productCount: c.products[0]?.count ?? 0,
  }));
}

export type CatalogFilters = {
  category?: string;
  q?: string;
  sort?: SortKey;
  min?: number;
  max?: number;
  inStock?: boolean;
  featured?: boolean;
  limit?: number;
  exclude?: string;
};

export async function getProducts(f: CatalogFilters = {}): Promise<Product[]> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  let q = db().from("products").select(PRODUCT_SELECT).eq("is_active", true).eq("categories.is_active", true);
  if (f.category) q = q.eq("categories.slug", f.category);
  if (f.q) {
    const term = searchKey(f.q).replace(/[%_,()]/g, " ").trim();
    if (term) {
      for (const word of term.split(/\s+/).slice(0, 5)) q = q.ilike("search_text", `%${word}%`);
    }
  }
  if (typeof f.min === "number") q = q.gte("price", f.min);
  if (typeof f.max === "number") q = q.lte("price", f.max);
  if (f.inStock) q = q.gt("stock", 0);
  if (f.featured) q = q.eq("featured", true);
  if (f.exclude) q = q.neq("id", f.exclude);
  switch (f.sort) {
    case "precio-asc":
      q = q.order("price", { ascending: true });
      break;
    case "precio-desc":
      q = q.order("price", { ascending: false });
      break;
    case "nombre":
      q = q.order("name", { ascending: true });
      break;
    case "nuevos":
      q = q.order("created_at", { ascending: false });
      break;
    default:
      q = q.order("featured", { ascending: false }).order("stock", { ascending: false }).order("name");
  }
  if (f.limit) q = q.limit(f.limit);
  return check(await q).map((r) => toProduct(r as ProductQueryRow));
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const row = check(
    await db().from("products").select(PRODUCT_SELECT).eq("slug", slug).eq("is_active", true).eq("categories.is_active", true).maybeSingle(),
  );
  return row ? toProduct(row as ProductQueryRow) : null;
}

export async function getRelated(product: Product, n = 4): Promise<Product[]> {
  const same = await getProducts({ category: product.category.slug, exclude: product.id, limit: n });
  if (same.length >= n) return same;
  const featured = await getProducts({ featured: true, exclude: product.id, limit: n * 2 });
  return [...same, ...featured.filter((p) => p.category.id !== product.category.id)].slice(0, n);
}

export async function getPriceBounds(): Promise<{ min: number; max: number }> {
  "use cache";
  cacheTag(TAGS.catalog);
  cacheLife("hours");
  const [lo, hi] = await Promise.all([
    db().from("products").select("price").eq("is_active", true).order("price").limit(1).maybeSingle(),
    db().from("products").select("price").eq("is_active", true).order("price", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return { min: lo.data?.price ?? 0, max: hi.data?.price ?? 0 };
}

/** Medios de pago que el cliente puede usar en la web (Wompi solo si tiene credenciales). */
export async function getCheckoutPaymentMethods(): Promise<CheckoutPaymentMethod[]> {
  "use cache";
  cacheTag(TAGS.payments);
  cacheLife("hours");
  const rows = check(await db().from("payment_methods").select("code, name, description, instructions, enabled").eq("enabled", true).order("position"));
  return rows
    .filter((m) => m.code !== "wompi" || wompiConfigured())
    .flatMap((m) =>
      m.code === "wompi" || m.code === "transferencia" || m.code === "efectivo_local"
        ? [{ code: m.code, name: m.name, description: m.description, instructions: m.instructions }]
        : [],
    );
}
