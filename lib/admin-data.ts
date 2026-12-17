import "server-only";
import { connection } from "next/server";
import { db } from "@/lib/supabase/admin";
import type { MovementType, OrderStatus, PaymentStatus } from "@/lib/database.types";
import { searchKey } from "@/lib/format";

// Lecturas del panel administrativo. Siempre en vivo (sin caché): el panel muestra el estado real.

export const PAGE_SIZE = 20;
type SP = Record<string, string | string[] | undefined>;

export const one = (sp: SP, k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
export const pageOf = (sp: SP) => Math.max(1, Number(one(sp, "page")) || 1);

type Res = { data: unknown; error: { message: string } | null };
function must<R extends Res>(res: R): NonNullable<R["data"]> {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error("Sin datos");
  return res.data as NonNullable<R["data"]>;
}
function maybe<R extends Res>(res: R): NonNullable<R["data"]> | null {
  if (res.error) throw new Error(res.error.message);
  return (res.data ?? null) as NonNullable<R["data"]> | null;
}

/** Limpia términos de búsqueda para filtros `or()` de PostgREST. */
export const safeTerm = (q: string) => searchKey(q).replace(/[%_,()*:."'\\]/g, " ").trim().slice(0, 60);

// ---------- Fechas (zona horaria de Colombia) ----------
const ymd = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(d);
const isYmd = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

export async function dateRange(sp: SP, defaultDays = 30) {
  await connection();
  const now = new Date();
  let to = one(sp, "hasta");
  let from = one(sp, "desde");
  if (!isYmd(to)) to = ymd(now);
  if (!isYmd(from)) from = ymd(new Date(now.getTime() - (defaultDays - 1) * 86400000));
  if (from > to) [from, to] = [to, from];
  const start = new Date(`${from}T00:00:00-05:00`);
  const end = new Date(new Date(`${to}T00:00:00-05:00`).getTime() + 86400000);
  return { from, to, startIso: start.toISOString(), endIso: end.toISOString() };
}

export async function todayRange() {
  await connection();
  const t = ymd(new Date());
  const start = new Date(`${t}T00:00:00-05:00`);
  return { startIso: start.toISOString(), endIso: new Date(start.getTime() + 86400000).toISOString() };
}

/** Hora actual en una petición dinámica (para comparar vigencias). */
export async function nowMs() {
  await connection();
  return new Date().getTime();
}

// ---------- Estadísticas ----------
export type SalesStats = {
  revenue: number;
  paid_orders: number;
  orders: number;
  cancelled: number;
  avg_ticket: number;
  units: number;
  discounts: number;
  new_customers: number;
  series: { day: string; revenue: number; orders: number }[];
  top_products: { key: string; name: string; sku: string; units: number; revenue: number }[];
  by_category: { name: string; revenue: number; units: number }[];
  by_payment: { code: string; orders: number; revenue: number }[];
  by_channel: { channel: string; orders: number; revenue: number }[];
};

export async function salesStats(startIso: string, endIso: string): Promise<SalesStats> {
  const data = must(await db().rpc("sales_stats", { p_from: startIso, p_to: endIso }));
  return data as unknown as SalesStats;
}

// ---------- Productos ----------
export async function listProducts(sp: SP) {
  const page = pageOf(sp);
  const q = safeTerm(one(sp, "q"));
  const cat = one(sp, "categoria");
  const estado = one(sp, "estado");
  let query = db()
    .from("products")
    .select("id, slug, name, sku, price, compare_at_price, stock, low_stock_threshold, is_active, featured, images, categories(name), product_barcodes(code)", { count: "exact" });
  if (q) query = query.or(`search_text.ilike.%${q}%,sku.ilike.%${q}%`);
  if (cat) query = query.eq("category_id", cat);
  if (estado === "activos") query = query.eq("is_active", true);
  if (estado === "inactivos") query = query.eq("is_active", false);
  if (estado === "agotados") query = query.eq("stock", 0);
  const res = await query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return { rows: must(res), total: res.count ?? 0, page };
}

export async function getProductForEdit(id: string) {
  return maybe(
    await db()
      .from("products")
      .select("*, product_barcodes(code, created_at)")
      .eq("id", id)
      .maybeSingle(),
  );
}

export async function allCategories() {
  return must(await db().from("categories").select("id, slug, name, description, image_url, position, is_active, products(count)").order("position").order("name"));
}

export async function productOptions() {
  return must(await db().from("products").select("id, name, sku, price, stock, images").eq("is_active", true).order("name"));
}

// ---------- Inventario ----------
export async function listInventory(sp: SP) {
  const page = pageOf(sp);
  const q = safeTerm(one(sp, "q"));
  const filtro = one(sp, "filtro");
  const producto = one(sp, "producto");
  let query = db()
    .from("products")
    .select("id, name, sku, stock, low_stock_threshold, price, cost, is_active, images, categories(name)", { count: "exact" });
  if (/^[0-9a-f-]{36}$/i.test(producto)) query = query.eq("id", producto);
  if (q) query = query.or(`search_text.ilike.%${q}%,sku.ilike.%${q}%`);
  if (filtro === "agotados") query = query.eq("stock", 0);
  if (filtro === "bajo") {
    // PostgREST no compara dos columnas: se filtra el conjunto completo en el servidor.
    const all = must(await query.order("stock", { ascending: true }).order("name").limit(1000)).filter((r) => r.stock <= r.low_stock_threshold);
    return { rows: all.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: all.length, page };
  }
  const res = await query.order("stock", { ascending: true }).order("name").range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return { rows: must(res), total: res.count ?? 0, page };
}

export async function lowStock(limit = 50) {
  const rows = must(
    await db().from("products").select("id, name, sku, stock, low_stock_threshold, images").eq("is_active", true).order("stock").limit(200),
  );
  return rows.filter((r) => r.stock <= r.low_stock_threshold).slice(0, limit);
}

export async function inventoryValue() {
  const rows = must(await db().from("products").select("stock, price, cost").eq("is_active", true));
  return rows.reduce(
    (a, r) => ({
      units: a.units + r.stock,
      retail: a.retail + r.stock * r.price,
      cost: a.cost + r.stock * (r.cost ?? 0),
      withoutCost: a.withoutCost + (r.cost == null && r.stock > 0 ? 1 : 0),
    }),
    { units: 0, retail: 0, cost: 0, withoutCost: 0 },
  );
}

export async function listMovements(sp: SP, limit = PAGE_SIZE) {
  const page = pageOf(sp);
  const type = one(sp, "tipo") as MovementType | "";
  const product = one(sp, "producto");
  let query = db()
    .from("inventory_movements")
    .select("id, type, quantity, stock_before, stock_after, reason, created_at, created_by, order_id, products!inner(id, name, sku, search_text)", { count: "exact" });
  const q = safeTerm(one(sp, "q"));
  if (q) query = query.ilike("products.search_text", `%${q}%`);
  if (type) query = query.eq("type", type);
  if (/^[0-9a-f-]{36}$/i.test(product)) query = query.eq("product_id", product);
  const res = await query.order("created_at", { ascending: false }).range((page - 1) * limit, page * limit - 1);
  return { rows: must(res), total: res.count ?? 0, page };
}

export async function staffNames() {
  const rows = must(await db().from("staff").select("user_id, full_name, email"));
  return Object.fromEntries(rows.map((r) => [r.user_id, r.full_name || r.email]));
}

// ---------- Pedidos y ventas ----------
export async function listOrders(sp: SP, opts: { paidOnly?: boolean; startIso?: string; endIso?: string } = {}) {
  const page = pageOf(sp);
  const q = safeTerm(one(sp, "q"));
  const status = one(sp, "estado") as OrderStatus | "";
  const pay = one(sp, "pago") as PaymentStatus | "";
  const channel = one(sp, "canal");
  let query = db()
    .from("orders")
    .select("id, number, customer_name, customer_email, status, payment_status, payment_method, delivery_method, channel, total, created_at, paid_at", { count: "exact" });
  if (q) {
    const n = Number(q.replace(/\D/g, ""));
    query = query.or([`customer_name.ilike.%${q}%`, `customer_email.ilike.%${q}%`, n ? `number.eq.${n}` : ""].filter(Boolean).join(","));
  }
  if (status) query = query.eq("status", status);
  if (pay) query = query.eq("payment_status", pay);
  if (channel === "web" || channel === "mostrador") query = query.eq("channel", channel);
  if (opts.paidOnly) query = query.eq("payment_status", "aprobado");
  if (opts.startIso) query = query.gte("created_at", opts.startIso);
  if (opts.endIso) query = query.lt("created_at", opts.endIso);
  const res = await query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return { rows: must(res), total: res.count ?? 0, page };
}

export async function orderCounts() {
  const rows = must(await db().from("orders").select("status").in("status", ["pendiente", "pagado", "preparando", "listo_recoger"]));
  return rows.reduce<Record<string, number>>((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {});
}

export async function getOrder(id: string) {
  return maybe(
    await db()
      .from("orders")
      .select("*, order_items(*), order_events(*), payment_transactions(*), customers(id, full_name, email, phone)")
      .eq("id", id)
      .maybeSingle(),
  );
}

export async function recentOrders(limit = 8) {
  return maybe(
    await db()
      .from("orders")
      .select("id, number, customer_name, status, payment_status, total, channel, created_at")
      .order("created_at", { ascending: false })
      .limit(limit),
  );
}

// ---------- Clientes ----------
export async function listCustomers(sp: SP) {
  const page = pageOf(sp);
  const q = safeTerm(one(sp, "q"));
  let query = db().from("customers").select("id, full_name, email, phone, city, document_id, created_at, orders(total, payment_status, created_at)", { count: "exact" });
  if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%,document_id.ilike.%${q}%`);
  const res = await query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  const rows = must(res).map((c) => {
    const paid = c.orders.filter((o) => o.payment_status === "aprobado");
    return {
      ...c,
      ordersCount: c.orders.length,
      spent: paid.reduce((a, o) => a + o.total, 0),
      lastOrder: c.orders.map((o) => o.created_at).sort().at(-1) ?? null,
    };
  });
  return { rows, total: res.count ?? 0, page };
}

export async function getCustomer(id: string) {
  return must(
    await db()
      .from("customers")
      .select("*, orders(id, number, status, payment_status, total, created_at, channel)")
      .eq("id", id)
      .maybeSingle(),
  );
}

// ---------- Pagos ----------
export async function listTransactions(sp: SP) {
  const page = pageOf(sp);
  const status = one(sp, "estado") as PaymentStatus | "";
  let query = db()
    .from("payment_transactions")
    .select("id, provider, provider_reference, method, status, amount, created_at, orders(id, number, customer_name)", { count: "exact" });
  if (status) query = query.eq("status", status);
  const res = await query.order("created_at", { ascending: false }).range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  return { rows: must(res), total: res.count ?? 0, page };
}

export async function paymentMethods() {
  return must(await db().from("payment_methods").select("*").order("position"));
}

// ---------- Cupones, equipo y configuración ----------
export async function listCoupons() {
  return must(await db().from("coupons").select("*, categories(name)").order("created_at", { ascending: false }));
}

export async function listStaff() {
  return must(await db().from("staff").select("*").order("created_at"));
}

export async function storeSettings() {
  return must(await db().from("store_settings").select("*").eq("id", 1).single());
}
