import { revalidateTag } from "next/cache";
import { db } from "@/lib/supabase/admin";
import { mapStatus, verifyEvent, wompiConfigured } from "@/lib/payments/wompi";
import { TAGS } from "@/lib/catalog";

// URL de eventos para configurar en el panel de Wompi: https://<dominio>/api/webhooks/wompi
export async function POST(request: Request) {
  if (!wompiConfigured()) return Response.json({ error: "Wompi no está configurado" }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "JSON inválido" }, { status: 400 });
  }

  const check = verifyEvent(body, request.headers.get("x-event-checksum"));
  if (!check.ok) return Response.json({ error: check.reason }, { status: 401 });

  const tx = check.transaction;
  const { data: order } = await db().from("orders").select("id").eq("id", tx.reference).maybeSingle();
  // Referencia ajena: se responde 200 para que Wompi no reintente.
  if (!order) return Response.json({ ok: true, ignored: true });

  const { error } = await db().rpc("record_payment", {
    p_order: order.id,
    p_provider: "wompi",
    p_reference: tx.id,
    p_method: tx.payment_method_type ?? "",
    p_status: mapStatus(tx.status),
    p_amount: Math.round(tx.amount_in_cents / 100),
    p_raw: { source: "webhook", status: tx.status, payment_method_type: tx.payment_method_type ?? null },
    p_user: null,
  });
  if (error) {
    console.error("[wompi webhook]", error.message);
    return Response.json({ error: "No se pudo registrar" }, { status: 500 });
  }
  revalidateTag(TAGS.catalog, "max"); // un rechazo libera inventario
  return Response.json({ ok: true });
}
