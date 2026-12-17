import "server-only";
import { z } from "zod";
import { AuthError, authorize, type Staff } from "@/lib/auth";
import { userMessage, type ActionResult } from "@/lib/errors";
import { fieldErrors } from "@/lib/validation";
import type { ModuleKey } from "@/lib/permissions";

export class UserError extends Error {}

/**
 * Envoltura común de las acciones del panel: autoriza por módulo, valida con zod
 * y convierte cualquier error en un mensaje seguro.
 */
export async function guarded<S extends z.ZodType, T>(
  module: ModuleKey,
  schema: S,
  input: unknown,
  fn: (data: z.output<S>, staff: Staff) => Promise<T>,
  fallback?: string,
): Promise<ActionResult<T>> {
  try {
    const staff = await authorize(module);
    const parsed = schema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "Revisa los datos marcados.", fieldErrors: fieldErrors(parsed.error) };
    return { ok: true, data: await fn(parsed.data, staff) };
  } catch (e) {
    if (e instanceof AuthError || e instanceof UserError) return { ok: false, error: e.message };
    return { ok: false, error: userMessage(e, fallback) };
  }
}

type Res = { data: unknown; error: { message: string } | null };

/** Resultado obligatorio: lanza el error de Supabase (o "no encontrado") para que `guarded` lo traduzca. */
export function must<R extends Res>(res: R): NonNullable<R["data"]> {
  if (res.error) throw res.error;
  if (res.data === null) throw new UserError("No se encontró el registro.");
  return res.data as NonNullable<R["data"]>;
}

/** Resultado opcional (maybeSingle). */
export function maybe<R extends Res>(res: R): NonNullable<R["data"]> | null {
  if (res.error) throw res.error;
  return (res.data ?? null) as NonNullable<R["data"]> | null;
}

/** Escrituras sin datos de retorno (update/delete/insert sin select, RPC void). */
export function ok(res: { error: { message: string } | null }): void {
  if (res.error) throw res.error;
}
