import "server-only";
import { headers } from "next/headers";
import { env } from "@/lib/env";

/** Origen público del sitio (SITE_URL o el host de la petición). */
export async function siteOrigin() {
  const configured = env().SITE_URL;
  if (configured) return configured.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
