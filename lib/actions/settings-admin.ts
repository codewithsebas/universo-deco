"use server";

import { updateTag } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/supabase/admin";
import { TAGS } from "@/lib/catalog";
import { passwordSchema } from "@/lib/validation";
import { guarded, must, ok, UserError } from "./guard";
import type { ActionResult } from "@/lib/errors";
import type { StaffRole } from "@/lib/database.types";
import { wompiConfigured } from "@/lib/payments/wompi";

// ---------- Configuración de la tienda ----------
const settingsSchema = z.object({
  store_name: z.string().trim().min(2).max(80),
  legal_name: z.string().trim().max(120).default(""),
  tax_id: z.string().trim().max(30).default(""),
  email: z.union([z.literal(""), z.email("Correo no válido")]).default(""),
  phone: z.string().trim().max(30).default(""),
  whatsapp: z.string().trim().max(20).regex(/^[\d+\s]*$/, "Solo números, por ejemplo 573001234567").default(""),
  address: z.string().trim().max(160).default(""),
  city: z.string().trim().max(80).default(""),
  hours: z.string().trim().max(120).default(""),
  shipping_flat: z.coerce.number().int().min(0).max(10_000_000),
  free_shipping_from: z.coerce.number().int().min(0).max(1_000_000_000),
  pickup_ready_hours: z.coerce.number().int().min(0).max(720),
  default_low_stock: z.coerce.number().int().min(0).max(10000),
  announcement: z.string().trim().max(160).default(""),
  instagram_url: z.union([z.literal(""), z.url("URL no válida").startsWith("https://", "Debe empezar por https://")]).default(""),
  facebook_url: z.union([z.literal(""), z.url("URL no válida").startsWith("https://", "Debe empezar por https://")]).default(""),
});

export async function saveSettings(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  return guarded("configuracion", settingsSchema, input, async (v) => {
    ok(await db().from("store_settings").update(v).eq("id", 1));
    updateTag(TAGS.settings);
    return undefined;
  });
}

// ---------- Métodos de pago ----------
const methodSchema = z.object({
  code: z.enum(["wompi", "transferencia", "efectivo_local"]),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(160).default(""),
  instructions: z.string().trim().max(1000).default(""),
  enabled: z.boolean(),
});

export async function savePaymentMethod(input: z.input<typeof methodSchema>): Promise<ActionResult> {
  return guarded("pagos", methodSchema, input, async ({ code, ...row }) => {
    if (code === "wompi" && row.enabled && !wompiConfigured())
      throw new UserError("Configura las credenciales de Wompi en el servidor antes de activarlo.");
    if (code === "transferencia" && row.enabled && row.instructions.length < 10)
      throw new UserError("Escribe los datos de la cuenta bancaria antes de activar la transferencia.");
    ok(await db().from("payment_methods").update(row).eq("code", code));
    updateTag(TAGS.payments);
    return undefined;
  });
}

// ---------- Cupones ----------
const optionalDate = z.preprocess((v) => (v === "" || v == null ? null : v), z.iso.datetime({ offset: true }).nullable());
const couponSchema = z
  .object({
    id: z.uuid().optional(),
    code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/, "Usa 3 a 32 letras, números, - o _"),
    description: z.string().trim().max(160).default(""),
    type: z.enum(["porcentaje", "valor", "envio_gratis"]),
    value: z.coerce.number().int().min(0).max(1_000_000_000),
    min_subtotal: z.coerce.number().int().min(0).max(1_000_000_000),
    max_uses: z.preprocess((v) => (v === "" || v == null ? null : v), z.coerce.number().int().min(1).nullable()),
    category_id: z.preprocess((v) => (v === "" ? null : v), z.uuid().nullable()),
    starts_at: optionalDate,
    ends_at: optionalDate,
    is_active: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "porcentaje" && (v.value < 1 || v.value > 100)) ctx.addIssue({ code: "custom", path: ["value"], message: "Entre 1 y 100" });
    if (v.type === "valor" && v.value < 1) ctx.addIssue({ code: "custom", path: ["value"], message: "Escribe el valor del descuento" });
    if (v.starts_at && v.ends_at && v.ends_at <= v.starts_at) ctx.addIssue({ code: "custom", path: ["ends_at"], message: "Debe ser posterior al inicio" });
  });

export async function saveCoupon(input: z.input<typeof couponSchema>): Promise<ActionResult> {
  return guarded("descuentos", couponSchema, input, async ({ id, ...row }) => {
    const data = { ...row, value: row.type === "envio_gratis" ? 0 : row.value };
    if (id) ok(await db().from("coupons").update(data).eq("id", id));
    else ok(await db().from("coupons").insert(data));
    return undefined;
  });
}

export async function deleteCoupon(id: string): Promise<ActionResult<{ archived: boolean }>> {
  return guarded("descuentos", z.uuid(), id, async (cid) => {
    const { count } = await db().from("orders").select("id", { count: "exact", head: true }).eq("coupon_id", cid);
    if ((count ?? 0) > 0) {
      ok(await db().from("coupons").update({ is_active: false }).eq("id", cid));
      return { archived: true };
    }
    ok(await db().from("coupons").delete().eq("id", cid));
    return { archived: false };
  });
}

// ---------- Usuarios y permisos ----------
const roleEnum = z.enum(["owner", "admin", "ventas", "bodega"]);

function assertCanManage(actor: StaffRole, target: StaffRole) {
  if (target === "owner" && actor !== "owner") throw new UserError("Solo un propietario puede gestionar propietarios.");
}

const newStaffSchema = z.object({
  full_name: z.string().trim().min(2, "Escribe el nombre").max(120),
  email: z.email("Correo no válido").trim().toLowerCase(),
  role: roleEnum,
  password: passwordSchema,
});

export async function createStaff(input: z.input<typeof newStaffSchema>): Promise<ActionResult> {
  return guarded("usuarios", newStaffSchema, input, async (v, staff) => {
    assertCanManage(staff.role, v.role);
    const created = await db().auth.admin.createUser({ email: v.email, password: v.password, email_confirm: true, user_metadata: { full_name: v.full_name } });
    if (created.error || !created.data.user) throw created.error ?? new UserError("No se pudo crear el usuario.");
    const res = await db().from("staff").insert({ user_id: created.data.user.id, email: v.email, full_name: v.full_name, role: v.role });
    if (res.error) {
      await db().auth.admin.deleteUser(created.data.user.id);
      throw res.error;
    }
    return undefined;
  });
}

const updateStaffSchema = z.object({
  user_id: z.uuid(),
  full_name: z.string().trim().min(2).max(120),
  role: roleEnum,
  is_active: z.boolean(),
  password: z.union([z.literal(""), passwordSchema]).default(""),
});

async function ownersLeft(excluding: string) {
  const { count } = await db().from("staff").select("user_id", { count: "exact", head: true }).eq("role", "owner").eq("is_active", true).neq("user_id", excluding);
  return count ?? 0;
}

export async function updateStaff(input: z.input<typeof updateStaffSchema>): Promise<ActionResult> {
  return guarded("usuarios", updateStaffSchema, input, async (v, staff) => {
    const current = must(await db().from("staff").select("role, is_active").eq("user_id", v.user_id).single());
    assertCanManage(staff.role, current.role);
    assertCanManage(staff.role, v.role);
    if (v.user_id === staff.userId && (v.role !== current.role || !v.is_active))
      throw new UserError("No puedes cambiar tu propio rol ni desactivarte.");
    if (current.role === "owner" && (v.role !== "owner" || !v.is_active) && (await ownersLeft(v.user_id)) === 0)
      throw new UserError("Debe quedar al menos un propietario activo.");
    if (v.password) {
      const r = await db().auth.admin.updateUserById(v.user_id, { password: v.password });
      if (r.error) throw r.error;
    }
    // Al desactivar, se bloquea también el acceso en Supabase Auth.
    const ban = await db().auth.admin.updateUserById(v.user_id, { ban_duration: v.is_active ? "none" : "876000h" });
    if (ban.error) throw ban.error;
    ok(await db().from("staff").update({ full_name: v.full_name, role: v.role, is_active: v.is_active }).eq("user_id", v.user_id));
    return undefined;
  });
}

export async function deleteStaff(userId: string): Promise<ActionResult> {
  return guarded("usuarios", z.uuid(), userId, async (id, staff) => {
    if (id === staff.userId) throw new UserError("No puedes eliminar tu propio usuario.");
    const current = must(await db().from("staff").select("role").eq("user_id", id).single());
    assertCanManage(staff.role, current.role);
    if (current.role === "owner" && (await ownersLeft(id)) === 0) throw new UserError("Debe quedar al menos un propietario activo.");
    const r = await db().auth.admin.deleteUser(id);
    if (r.error) throw r.error;
    return undefined;
  });
}
