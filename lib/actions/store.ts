"use server";

import { updateTag } from "next/cache";
import { db } from "@/lib/supabase/admin";
import { userMessage, type ActionResult } from "@/lib/errors";
import { cartSchema, checkoutSchema, fieldErrors, type CheckoutInput } from "@/lib/validation";
import type { CartLine, Quote } from "@/lib/types";
import type { DeliveryMethod } from "@/lib/database.types";
import { checkoutUrl, wompiConfigured } from "@/lib/payments/wompi";
import { TAGS } from "@/lib/catalog";
import { siteOrigin } from "@/lib/site";

function toItems(lines: CartLine[]) {
  return lines.map((l) => ({ product_id: l.productId, quantity: l.qty, color: l.color ?? "", size: l.size ?? "" }));
}

/** Cotiza el carrito con precios, existencias, cupón y envío reales de la base. */
export async function quoteCart(lines: CartLine[], coupon: string | null, delivery: DeliveryMethod): Promise<ActionResult<Quote>> {
  const parsed = cartSchema.safeParse(lines);
  if (!parsed.success) return { ok: false, error: "El carrito tiene datos no válidos." };
  const { data, error } = await db().rpc("quote_cart", {
    p_items: toItems(parsed.data),
    p_coupon: (coupon ?? "").slice(0, 32),
    p_delivery: delivery === "local" ? "local" : "envio",
  });
  if (error) return { ok: false, error: userMessage(error) };
  return { ok: true, data: data as unknown as Quote };
}

export async function placeOrder(input: CheckoutInput): Promise<ActionResult<{ redirect: string; orderId: string }>> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Revisa los datos marcados.", fieldErrors: fieldErrors(parsed.error) };
  }
  const v = parsed.data;
  if (v.paymentMethod === "wompi" && !wompiConfigured()) {
    return { ok: false, error: "El pago en línea no está disponible en este momento. Elige otro medio de pago." };
  }

  const { data, error } = await db().rpc("place_order", {
    p: {
      channel: "web",
      customer: v.customer,
      delivery_method: v.delivery,
      shipping: v.delivery === "envio" ? v.shipping : {},
      payment_method: v.paymentMethod,
      coupon_code: v.coupon,
      notes: v.notes,
      items: toItems(v.items),
    },
  });
  if (error) return { ok: false, error: userMessage(error, "No pudimos crear tu pedido. Intenta de nuevo.") };

  const order = data as { id: string; number: number; total: number };
  updateTag(TAGS.catalog); // el stock cambió

  const origin = await siteOrigin();
  if (v.paymentMethod === "wompi") {
    return {
      ok: true,
      data: {
        orderId: order.id,
        redirect: checkoutUrl({
          reference: order.id,
          amount: order.total,
          redirectUrl: `${origin}/pedido/${order.id}`,
          email: v.customer.email,
          fullName: v.customer.name,
          phone: v.customer.phone,
        }),
      },
    };
  }
  return { ok: true, data: { orderId: order.id, redirect: `/pedido/${order.id}` } };
}
