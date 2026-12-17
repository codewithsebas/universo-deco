import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import type { PaymentStatus } from "@/lib/database.types";

// Integración con Wompi (Web Checkout + eventos). Documentación: https://docs.wompi.co/docs/colombia/
// Se activa solo si existen WOMPI_PUBLIC_KEY, WOMPI_INTEGRITY_SECRET y WOMPI_EVENTS_SECRET.

const CHECKOUT_URL = "https://checkout.wompi.co/p/";

function keys() {
  const publicKey = process.env.WOMPI_PUBLIC_KEY?.trim() ?? "";
  const integrity = process.env.WOMPI_INTEGRITY_SECRET?.trim() ?? "";
  const events = process.env.WOMPI_EVENTS_SECRET?.trim() ?? "";
  return { publicKey, integrity, events };
}

export function wompiConfigured() {
  const k = keys();
  return k.publicKey.startsWith("pub_") && k.integrity.length > 0 && k.events.length > 0;
}

export function wompiStatus() {
  const k = keys();
  return {
    configured: wompiConfigured(),
    environment: k.publicKey.startsWith("pub_prod_") ? ("produccion" as const) : k.publicKey.startsWith("pub_test_") ? ("pruebas" as const) : null,
    missing: [
      !k.publicKey && "WOMPI_PUBLIC_KEY",
      !k.integrity && "WOMPI_INTEGRITY_SECRET",
      !k.events && "WOMPI_EVENTS_SECRET",
    ].filter((x): x is string => Boolean(x)),
  };
}

function apiBase() {
  return keys().publicKey.startsWith("pub_prod_") ? "https://production.wompi.co/v1" : "https://sandbox.wompi.co/v1";
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** URL de Web Checkout con firma de integridad: referencia + monto en centavos + moneda + secreto. */
export function checkoutUrl(input: {
  reference: string;
  amount: number; // pesos
  redirectUrl: string;
  email?: string;
  fullName?: string;
  phone?: string;
}) {
  const k = keys();
  const amountInCents = String(Math.round(input.amount * 100));
  const currency = "COP";
  const params = new URLSearchParams({
    "public-key": k.publicKey,
    currency,
    "amount-in-cents": amountInCents,
    reference: input.reference,
    "signature:integrity": sha256(`${input.reference}${amountInCents}${currency}${k.integrity}`),
    "redirect-url": input.redirectUrl,
  });
  if (input.email) params.set("customer-data:email", input.email);
  if (input.fullName) params.set("customer-data:full-name", input.fullName);
  if (input.phone) {
    params.set("customer-data:phone-number", input.phone.replace(/\D/g, ""));
    params.set("customer-data:phone-number-prefix", "+57");
  }
  return `${CHECKOUT_URL}?${params.toString()}`;
}

export type WompiTransaction = {
  id: string;
  reference: string;
  status: string;
  amount_in_cents: number;
  payment_method_type?: string;
  currency?: string;
};

export function mapStatus(status: string): PaymentStatus {
  switch (status) {
    case "APPROVED":
      return "aprobado";
    case "DECLINED":
    case "ERROR":
      return "rechazado";
    case "VOIDED":
      return "anulado";
    default:
      return "pendiente";
  }
}

function isTransaction(v: unknown): v is WompiTransaction {
  return (
    typeof v === "object" && v !== null &&
    "id" in v && typeof v.id === "string" &&
    "reference" in v && typeof v.reference === "string" &&
    "status" in v && typeof v.status === "string" &&
    "amount_in_cents" in v && typeof v.amount_in_cents === "number"
  );
}

/** Consulta una transacción en la API de Wompi (se usa al volver del checkout). */
export async function fetchTransaction(id: string): Promise<WompiTransaction | null> {
  if (!/^[\w-]{6,80}$/.test(id)) return null;
  const res = await fetch(`${apiBase()}/transactions/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${keys().publicKey}` },
    cache: "no-store",
  });
  if (!res.ok) return null;
  const body: unknown = await res.json();
  const data = typeof body === "object" && body !== null && "data" in body ? body.data : null;
  return isTransaction(data) ? data : null;
}

function readPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => (typeof acc === "object" && acc !== null && key in acc ? (acc as Record<string, unknown>)[key] : undefined), obj);
}

/** Verifica la firma de un evento: valores de signature.properties + timestamp + secreto de eventos. */
export function verifyEvent(body: unknown, headerChecksum: string | null): { ok: true; transaction: WompiTransaction } | { ok: false; reason: string } {
  if (typeof body !== "object" || body === null) return { ok: false, reason: "cuerpo inválido" };
  const event = readPath(body, "event");
  const data = readPath(body, "data");
  const properties = readPath(body, "signature.properties");
  const checksum = readPath(body, "signature.checksum") ?? headerChecksum;
  const timestamp = readPath(body, "timestamp");
  if (event !== "transaction.updated") return { ok: false, reason: "evento no soportado" };
  if (!Array.isArray(properties) || typeof checksum !== "string" || (typeof timestamp !== "number" && typeof timestamp !== "string"))
    return { ok: false, reason: "firma incompleta" };
  const values = properties.map((p) => (typeof p === "string" ? String(readPath(data, p) ?? "") : ""));
  const expected = sha256(`${values.join("")}${timestamp}${keys().events}`);
  const a = Buffer.from(expected.toLowerCase());
  const b = Buffer.from(checksum.toLowerCase());
  if (a.length !== b.length || !timingSafeEqual(a, b)) return { ok: false, reason: "firma inválida" };
  const tx = readPath(data, "transaction");
  if (!isTransaction(tx)) return { ok: false, reason: "transacción inválida" };
  return { ok: true, transaction: tx };
}
