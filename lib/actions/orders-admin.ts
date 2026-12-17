"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { TAGS } from "@/lib/catalog";
import { guarded, must, ok, UserError } from "./guard";
import type { ActionResult } from "@/lib/errors";

const statusSchema = z.object({
  orderId: z.uuid(),
  status: z.enum(["pagado", "preparando", "enviado", "listo_recoger", "entregado", "cancelado"]),
  note: z.string().trim().max(500).default(""),
  tracking: z.string().trim().max(80).optional(),
});

export async function updateOrderStatus(input: z.input<typeof statusSchema>): Promise<ActionResult> {
  return guarded("pedidos", statusSchema, input, async (v, staff) => {
    ok(await db().rpc("set_order_status", { p_order: v.orderId, p_status: v.status, p_note: v.note, p_user: staff.userId, p_tracking: v.tracking }));
    if (v.status === "cancelado") updateTag(TAGS.catalog); // se liberó inventario
    return undefined;
  });
}

const noteSchema = z.object({ orderId: z.uuid(), note: z.string().trim().min(1, "Escribe la nota").max(500), tracking: z.string().trim().max(80).optional() });

export async function addOrderNote(input: z.input<typeof noteSchema>): Promise<ActionResult> {
  return guarded("pedidos", noteSchema, input, async (v, staff) => {
    const o = must(await db().from("orders").select("status").eq("id", v.orderId).single());
    ok(await db().rpc("set_order_status", { p_order: v.orderId, p_status: o.status, p_note: v.note, p_user: staff.userId, p_tracking: v.tracking }));
    return undefined;
  });
}

const paymentSchema = z.object({
  orderId: z.uuid(),
  method: z.enum(["transferencia", "efectivo_local", "wompi"]),
  reference: z.string().trim().max(80).default(""),
  status: z.enum(["aprobado", "rechazado", "reembolsado"]),
});

/** Registra un pago manual (transferencia o pago en el local) o un reembolso. */
export async function registerPayment(input: z.input<typeof paymentSchema>): Promise<ActionResult> {
  return guarded("pedidos", paymentSchema, input, async (v, staff) => {
    const o = must(await db().from("orders").select("total, payment_status").eq("id", v.orderId).single());
    if (v.status === "aprobado" && o.payment_status === "aprobado") throw new UserError("El pedido ya tiene un pago aprobado.");
    if (v.status === "reembolsado" && o.payment_status !== "aprobado") throw new UserError("Solo se reembolsan pedidos pagados.");
    ok(
      await db().rpc("record_payment", {
        p_order: v.orderId,
        p_provider: "manual",
        p_reference: v.reference ? `${v.method}:${v.reference}` : null,
        p_method: v.method,
        p_status: v.status,
        p_amount: o.total,
        p_raw: { registered_by: staff.email },
        p_user: staff.userId,
      }),
    );
    return undefined;
  });
}

// ---------- Venta de mostrador ----------
const saleSchema = z.object({
  customer: z.object({
    name: z.string().trim().max(120).default(""),
    email: z.union([z.literal(""), z.email("Correo no válido").toLowerCase()]).default(""),
    phone: z.string().trim().max(20).default(""),
    document_id: z.string().trim().max(30).default(""),
  }),
  paymentMethod: z.enum(["efectivo_local", "transferencia"]),
  coupon: z.string().trim().max(32).default(""),
  notes: z.string().trim().max(500).default(""),
  items: z.array(z.object({ productId: z.uuid(), qty: z.number().int().min(1).max(999) })).min(1, "Agrega al menos un producto").max(100),
});

export async function createCounterSale(input: z.input<typeof saleSchema>): Promise<ActionResult<{ id: string; number: number; total: number }>> {
  return guarded("ventas", saleSchema, input, async (v, staff) => {
    const data = must(
      await db().rpc("place_order", {
        p: {
          channel: "mostrador",
          mark_paid: true,
          created_by: staff.userId,
          customer: { ...v.customer, name: v.customer.name || "Cliente de mostrador" },
          delivery_method: "local",
          payment_method: v.paymentMethod,
          coupon_code: v.coupon,
          notes: v.notes,
          items: v.items.map((i) => ({ product_id: i.productId, quantity: i.qty })),
        },
      }),
    ) as { id: string; number: number; total: number };
    // Una venta de mostrador se entrega en el acto.
    ok(await db().rpc("set_order_status", { p_order: data.id, p_status: "entregado", p_note: "Entregado en mostrador", p_user: staff.userId }));
    updateTag(TAGS.catalog);
    return data;
  });
}

export async function quoteCounterSale(input: { items: { productId: string; qty: number }[]; coupon: string }) {
  return guarded(
    "ventas",
    z.object({ items: z.array(z.object({ productId: z.uuid(), qty: z.number().int().min(1).max(999) })).max(100), coupon: z.string().max(32) }),
    input,
    async (v) =>
      must(
        await db().rpc("quote_cart", {
          p_items: v.items.map((i) => ({ product_id: i.productId, quantity: i.qty })),
          p_coupon: v.coupon,
          p_delivery: "local",
        }),
      ) as unknown as import("@/lib/types").Quote,
  );
}

// ---------- Clientes ----------
const customerSchema = z.object({
  id: z.uuid().optional(),
  full_name: z.string().trim().min(2, "Escribe el nombre").max(120),
  email: z.preprocess((v) => (v === "" ? null : v), z.email("Correo no válido").toLowerCase().nullable()),
  phone: z.string().trim().max(20).default(""),
  document_id: z.string().trim().max(30).default(""),
  city: z.string().trim().max(80).default(""),
  address: z.string().trim().max(160).default(""),
  notes: z.string().trim().max(1000).default(""),
});

export async function saveCustomer(input: z.input<typeof customerSchema>): Promise<ActionResult<{ id: string }>> {
  return guarded("clientes", customerSchema, input, async ({ id, ...row }) => {
    if (id) {
      ok(await db().from("customers").update(row).eq("id", id));
      return { id };
    }
    return must(await db().from("customers").insert(row).select("id").single());
  });
}

export async function deleteCustomer(id: string): Promise<ActionResult> {
  return guarded("clientes", z.uuid(), id, async (cid) => {
    const { count } = await db().from("orders").select("id", { count: "exact", head: true }).eq("customer_id", cid);
    if ((count ?? 0) > 0) throw new UserError("El cliente tiene pedidos registrados y no se puede eliminar.");
    ok(await db().from("customers").delete().eq("id", cid));
    return undefined;
  });
}
