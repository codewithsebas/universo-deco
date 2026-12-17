"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authClient } from "@/lib/supabase/server";
import { db } from "@/lib/supabase/admin";
import { hasAnyStaff } from "@/lib/auth";
import { fieldErrors, passwordSchema } from "@/lib/validation";
import { userMessage, type ActionResult } from "@/lib/errors";

const loginSchema = z.object({
  email: z.email("Escribe un correo válido").trim().toLowerCase(),
  password: z.string().min(1, "Escribe tu contraseña"),
});

export async function login(input: z.input<typeof loginSchema>): Promise<ActionResult> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisa los datos.", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await authClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, error: "Correo o contraseña incorrectos." };
  const { data: staff } = await db().from("staff").select("is_active").eq("user_id", data.user.id).maybeSingle();
  if (!staff?.is_active) {
    await supabase.auth.signOut();
    return { ok: false, error: "Tu usuario no tiene acceso al panel o fue desactivado." };
  }
  redirect("/panel");
}

export async function logout() {
  const supabase = await authClient();
  await supabase.auth.signOut();
  redirect("/panel/login");
}

const ownerSchema = z.object({
  fullName: z.string().trim().min(3, "Escribe tu nombre").max(120),
  email: z.email("Escribe un correo válido").trim().toLowerCase(),
  password: passwordSchema,
});

/** Crea el primer propietario. Solo funciona mientras no exista ningún usuario del equipo. */
export async function registerOwner(input: z.input<typeof ownerSchema>): Promise<ActionResult> {
  if (await hasAnyStaff()) return { ok: false, error: "El panel ya tiene un propietario. Inicia sesión." };
  const parsed = ownerSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Revisa los datos.", fieldErrors: fieldErrors(parsed.error) };
  const { email, password, fullName } = parsed.data;

  const created = await db().auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name: fullName } });
  if (created.error || !created.data.user) return { ok: false, error: userMessage(created.error, "No se pudo crear el usuario.") };

  const { error } = await db().from("staff").insert({ user_id: created.data.user.id, email, full_name: fullName, role: "owner" });
  if (error) {
    await db().auth.admin.deleteUser(created.data.user.id);
    return { ok: false, error: userMessage(error) };
  }
  const supabase = await authClient();
  await supabase.auth.signInWithPassword({ email, password });
  redirect("/panel");
}
