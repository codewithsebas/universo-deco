import { getStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/supabase/admin";
import { dateRange, salesStats } from "@/lib/admin-data";
import { PAYMENT_METHOD_LABEL } from "@/lib/format";

const local = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "America/Bogota" }).slice(0, 16) : "";

// Exporta reportes en CSV (separador ";" y BOM para que Excel en español lo abra bien).
function csv(rows: (string | number | null)[][]) {
  const cell = (v: string | number | null) => {
    const s = v == null ? "" : String(v);
    return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}

export async function GET(request: Request) {
  const staff = await getStaff();
  const url = new URL(request.url);
  const tipo = url.searchParams.get("tipo") ?? "";
  const area = tipo === "ventas" ? "ventas" : tipo === "inventario" ? "inventario" : "reportes";
  if (!staff) return new Response("No autorizado", { status: 401 });
  if (!can(staff.role, area) && !can(staff.role, "reportes")) return new Response("Sin permiso", { status: 403 });

  const sp = Object.fromEntries(url.searchParams.entries());
  const range = await dateRange(sp, 30);
  let rows: (string | number | null)[][];
  let name: string;

  if (tipo === "ventas") {
    const { data, error } = await db()
      .from("orders")
      .select("number, created_at, paid_at, channel, customer_name, customer_email, payment_method, subtotal, discount, shipping, total, coupon_code, status")
      .eq("payment_status", "aprobado")
      .gte("created_at", range.startIso)
      .lt("created_at", range.endIso)
      .order("created_at");
    if (error) return new Response("Error al consultar", { status: 500 });
    rows = [["Pedido", "Creado", "Pagado", "Canal", "Cliente", "Correo", "Medio", "Subtotal", "Descuento", "Envío", "Total", "Cupón", "Estado"],
      ...(data ?? []).map((o) => [`UD-${o.number}`, local(o.created_at), local(o.paid_at), o.channel === "web" ? "Tienda online" : "Mostrador", o.customer_name, o.customer_email, PAYMENT_METHOD_LABEL[o.payment_method] ?? o.payment_method, o.subtotal, o.discount, o.shipping, o.total, o.coupon_code, o.status])];
    name = `ventas_${range.from}_${range.to}`;
  } else if (tipo === "productos") {
    const s = await salesStats(range.startIso, range.endIso);
    rows = [["Producto", "SKU", "Unidades", "Ingresos"], ...s.top_products.map((p) => [p.name, p.sku, p.units, p.revenue])];
    name = `mas-vendidos_${range.from}_${range.to}`;
  } else if (tipo === "inventario") {
    const { data, error } = await db().from("products").select("name, sku, stock, low_stock_threshold, price, cost, is_active, categories(name), product_barcodes(code)").order("name");
    if (error) return new Response("Error al consultar", { status: 500 });
    rows = [["Producto", "SKU", "Códigos", "Categoría", "Existencias", "Mínimo", "Precio", "Costo", "Valor venta", "Publicado"],
      ...(data ?? []).map((p) => [p.name, p.sku, p.product_barcodes.map((b) => b.code).join(" "), p.categories?.name ?? "", p.stock, p.low_stock_threshold, p.price, p.cost, p.stock * p.price, p.is_active ? "sí" : "no"])];
    name = `inventario_${range.to}`;
  } else {
    return new Response("Tipo de reporte no válido", { status: 400 });
  }

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
