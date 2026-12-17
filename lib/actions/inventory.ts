"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { TAGS } from "@/lib/catalog";
import { AuthError } from "@/lib/auth";
import { guarded, maybe, must, UserError } from "./guard";
import type { ActionResult } from "@/lib/errors";

const adjustSchema = z.object({
  productId: z.uuid(),
  type: z.enum(["entrada", "salida", "ajuste"]),
  quantity: z.coerce.number().int().min(0).max(100000),
  reason: z.string().trim().max(200).default(""),
});

/**
 * entrada: suma `quantity`; salida: resta `quantity`; ajuste: fija el stock en `quantity` (conteo físico).
 * Todo pasa por adjust_stock (transacción con bloqueo de fila).
 */
export async function adjustStock(input: z.input<typeof adjustSchema>): Promise<ActionResult<{ stockBefore: number; stockAfter: number }>> {
  return guarded("escaner", adjustSchema, input, async (v, staff) => {
    if (staff.role === "ventas" && v.type !== "salida") throw new AuthError("Tu rol solo puede registrar salidas.");
    if (v.type !== "ajuste" && v.quantity === 0) throw new UserError("La cantidad debe ser mayor que cero.");
    if (v.type === "ajuste" && !v.reason) throw new UserError("Indica el motivo del ajuste.");
    const res = must(
      await db().rpc("adjust_stock", {
        p_product: v.productId,
        p_type: v.type,
        p_quantity: v.type === "salida" ? -v.quantity : v.quantity,
        p_reason: v.reason || (v.type === "entrada" ? "Entrada de mercancía" : "Salida de mercancía"),
        p_user: staff.userId,
        p_absolute: v.type === "ajuste",
      }),
    ) as { stock_before: number; stock_after: number };
    updateTag(TAGS.catalog);
    return { stockBefore: res.stock_before, stockAfter: res.stock_after };
  });
}

export type ScannedProduct = {
  id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  lowStockThreshold: number;
  isActive: boolean;
  image: string | null;
  category: string;
  codes: string[];
  matchedBy: "codigo" | "sku";
};

/** Busca por código de barras (o por SKU como respaldo). */
export async function lookupCode(raw: string): Promise<ActionResult<ScannedProduct | null>> {
  return guarded("escaner", z.string().trim().min(1).max(64), raw, async (code) => {
    const clean = code.replace(/\s+/g, "");
    const byCode = maybe(await db().from("product_barcodes").select("product_id").eq("code", clean).maybeSingle());
    let productId = byCode?.product_id ?? null;
    let matchedBy: ScannedProduct["matchedBy"] = "codigo";
    if (!productId) {
      const bySku = maybe(await db().from("products").select("id").eq("sku", clean.toUpperCase()).maybeSingle());
      productId = bySku?.id ?? null;
      matchedBy = "sku";
    }
    if (!productId) return null;
    const p = must(
      await db()
        .from("products")
        .select("id, name, sku, price, stock, low_stock_threshold, is_active, images, categories(name), product_barcodes(code, created_at)")
        .eq("id", productId)
        .single(),
    );
    return {
      id: p.id,
      name: p.name,
      sku: p.sku,
      price: p.price,
      stock: p.stock,
      lowStockThreshold: p.low_stock_threshold,
      isActive: p.is_active,
      image: p.images[0] ?? null,
      category: p.categories?.name ?? "",
      codes: [...p.product_barcodes].sort((a, b) => a.created_at.localeCompare(b.created_at)).map((b) => b.code),
      matchedBy,
    };
  });
}

export async function searchProducts(term: string): Promise<ActionResult<{ id: string; name: string; sku: string; stock: number; price: number; image: string | null }[]>> {
  return guarded("escaner", z.string().trim().max(60), term, async (q) => {
    const t = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[%_,()*:."'\\]/g, " ").trim();
    let query = db().from("products").select("id, name, sku, stock, price, images").order("name").limit(12);
    if (t) query = query.or(`search_text.ilike.%${t}%,sku.ilike.%${t}%`);
    return must(await query).map((p) => ({ id: p.id, name: p.name, sku: p.sku, stock: p.stock, price: p.price, image: p.images[0] ?? null }));
  });
}

export async function recentMovements(): Promise<ActionResult<{ id: number; type: string; quantity: number; stock_after: number; reason: string; created_at: string; name: string }[]>> {
  return guarded("escaner", z.undefined(), undefined, async () => {
    const rows = must(
      await db()
        .from("inventory_movements")
        .select("id, type, quantity, stock_after, reason, created_at, products(name)")
        .order("created_at", { ascending: false })
        .limit(12),
    );
    return rows.map((r) => ({ id: r.id, type: r.type, quantity: r.quantity, stock_after: r.stock_after, reason: r.reason, created_at: r.created_at, name: r.products?.name ?? "" }));
  });
}
