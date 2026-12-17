import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { env } from "@/lib/env";

let client: SupabaseClient<Database> | null = null;

/**
 * Cliente con la clave secreta: salta RLS. Solo se usa en el servidor, después de validar
 * permisos en la capa de acceso a datos. Nunca se importa desde un componente de cliente.
 */
export function db() {
  if (!client) {
    const { SUPABASE_URL, SUPABASE_SECRET_KEY } = env();
    client = createClient<Database>(SUPABASE_URL, SUPABASE_SECRET_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}
