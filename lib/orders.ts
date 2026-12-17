import "server-only";
import { db } from "@/lib/supabase/admin";
import { fetchTransaction, mapStatus } from "@/lib/payments/wompi";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Pedido + líneas + eventos. El id es un UUID no adivinable: funciona como enlace privado del cliente. */
export async function getOrderForCustomer(id: string) {
  if (!UUID.test(id)) return null;
  const { data } = await db()
    .from("orders")
    .select("*, order_items(*), order_events(status, note, created_at), payment_methods(name, instructions)")
    .eq("id", id)
    .maybeSingle();
  return data;
}

/**
 * Al volver de Wompi con ?id=<transacción>, consulta la transacción en la API de Wompi y la registra.
 * Solo se acepta si la referencia coincide con el pedido. El webhook hace lo mismo de forma autoritativa.
 */
export async function syncWompiReturn(orderId: string, transactionId: string) {
  const tx = await fetchTransaction(transactionId);
  if (!tx || tx.reference !== orderId) return false;
  const { error } = await db().rpc("record_payment", {
    p_order: orderId,
    p_provider: "wompi",
    p_reference: tx.id,
    p_method: tx.payment_method_type ?? "",
    p_status: mapStatus(tx.status),
    p_amount: Math.round(tx.amount_in_cents / 100),
    p_raw: { source: "redirect", status: tx.status, payment_method_type: tx.payment_method_type ?? null },
    p_user: null,
  });
  if (error) console.error("[wompi] record_payment", error.message);
  return !error;
}
