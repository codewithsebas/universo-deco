import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { authClient } from "@/lib/supabase/server";
import { db } from "@/lib/supabase/admin";
import type { StaffRole } from "@/lib/database.types";
import { can, type ModuleKey } from "@/lib/permissions";

export type Staff = { userId: string; email: string; fullName: string; role: StaffRole };

/** Lee la sesión (JWT verificado con JWKS) y el perfil de equipo activo. Una vez por petición. */
export const getStaff = cache(async (): Promise<Staff | null> => {
  // La validación del JWT usa la hora actual: se declara como lectura en tiempo de petición.
  await connection();
  const supabase = await authClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (error || !userId) return null;
  const { data: staff } = await db().from("staff").select("user_id, email, full_name, role, is_active").eq("user_id", userId).maybeSingle();
  if (!staff || !staff.is_active) return null;
  return { userId: staff.user_id, email: staff.email, fullName: staff.full_name, role: staff.role };
});

/** Para páginas: redirige si no hay sesión o si el rol no tiene acceso al módulo. */
export async function requireStaff(module?: ModuleKey): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) redirect("/panel/login");
  if (module && !can(staff.role, module)) redirect("/panel?sin-permiso=" + module);
  return staff;
}

export class AuthError extends Error {}

/** Para Server Actions y Route Handlers: lanza AuthError en vez de redirigir. */
export async function authorize(module: ModuleKey): Promise<Staff> {
  const staff = await getStaff();
  if (!staff) throw new AuthError("Tu sesión expiró. Vuelve a iniciar sesión.");
  if (!can(staff.role, module)) throw new AuthError("No tienes permiso para esta acción.");
  return staff;
}

export async function hasAnyStaff() {
  const { count } = await db().from("staff").select("user_id", { count: "exact", head: true });
  return (count ?? 0) > 0;
}
