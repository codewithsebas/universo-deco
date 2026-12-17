"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { BadgePercent, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteCoupon, saveCoupon } from "@/lib/actions/settings-admin";
import { DISCOUNT_TYPE, formatCOP, formatDate } from "@/lib/format";
import type { CouponRow, DiscountType } from "@/lib/database.types";
import { ConfirmAction } from "./ConfirmAction";
import { EmptyState, FieldError, Spinner, StatusBadge } from "./ui";

type Coupon = CouponRow & { categories: { name: string } | null };
type Form = {
  id?: string; code: string; description: string; type: DiscountType; value: string; min_subtotal: string;
  max_uses: string; category_id: string; starts_at: string; ends_at: string; is_active: boolean;
};

const toLocal = (iso: string | null) => (iso ? new Date(iso).toLocaleString("sv-SE", { timeZone: "America/Bogota" }).slice(0, 16).replace(" ", "T") : "");
const fromLocal = (v: string) => (v ? `${v}:00-05:00` : "");

function status(c: Coupon, now: number) {
  if (!c.is_active) return { tone: "muted" as const, label: "Inactivo" };
  if (c.ends_at && new Date(c.ends_at).getTime() < now) return { tone: "muted" as const, label: "Vencido" };
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return { tone: "info" as const, label: "Programado" };
  if (c.max_uses && c.used_count >= c.max_uses) return { tone: "warn" as const, label: "Agotado" };
  return { tone: "ok" as const, label: "Activo" };
}

export default function CouponManager({ coupons, categories, now }: { coupons: Coupon[]; categories: { id: string; name: string }[]; now: number }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const open = (c?: Coupon) => {
    setErrors({});
    setForm(
      c
        ? { id: c.id, code: c.code, description: c.description, type: c.type, value: String(c.value), min_subtotal: String(c.min_subtotal), max_uses: c.max_uses ? String(c.max_uses) : "", category_id: c.category_id ?? "", starts_at: toLocal(c.starts_at), ends_at: toLocal(c.ends_at), is_active: c.is_active }
        : { code: "", description: "", type: "porcentaje", value: "10", min_subtotal: "0", max_uses: "", category_id: "", starts_at: "", ends_at: "", is_active: true },
    );
  };

  const describe = (c: Coupon) =>
    c.type === "porcentaje" ? `${c.value}% de descuento` : c.type === "valor" ? `${formatCOP(c.value)} de descuento` : "Envío gratis";

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => open()}><Plus /> Nuevo cupón</Button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        {coupons.length === 0 ? (
          <EmptyState icon={<BadgePercent />} title="Sin cupones" description="Crea cupones de porcentaje, valor fijo o envío gratis." />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Beneficio</TableHead>
                <TableHead className="hidden lg:table-cell">Reglas</TableHead>
                <TableHead className="text-right">Usos</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {coupons.map((c) => {
                const st = status(c, now);
                return (
                  <TableRow key={c.id}>
                    <TableCell>
                      <span className="rounded-lg border border-dashed border-gold bg-blush px-2 py-1 font-mono text-sm font-medium">{c.code}</span>
                      {c.description && <div className="mt-1 max-w-56 truncate text-xs text-muted">{c.description}</div>}
                    </TableCell>
                    <TableCell>{describe(c)}</TableCell>
                    <TableCell className="hidden text-xs text-muted lg:table-cell">
                      {[
                        c.min_subtotal ? `Compra mín. ${formatCOP(c.min_subtotal)}` : null,
                        c.categories ? `Solo ${c.categories.name}` : null,
                        c.starts_at ? `Desde ${formatDate(c.starts_at)}` : null,
                        c.ends_at ? `Hasta ${formatDate(c.ends_at)}` : null,
                      ].filter(Boolean).join(" · ") || "Sin restricciones"}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{c.used_count}{c.max_uses ? ` / ${c.max_uses}` : ""}</TableCell>
                    <TableCell><StatusBadge tone={st.tone}>{st.label}</StatusBadge></TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Editar ${c.code}`} onClick={() => open(c)}><Pencil /></Button>
                        <ConfirmAction
                          trigger={<Button variant="ghost" size="icon-sm" aria-label={`Eliminar ${c.code}`} className="text-danger hover:bg-danger/10 hover:text-danger"><Trash2 /></Button>}
                          title={`¿Eliminar ${c.code}?`}
                          description="Si el cupón ya se usó en pedidos se desactivará para conservar el historial."
                          confirmLabel="Eliminar"
                          action={() => deleteCoupon(c.id)}
                          success={(d: { archived: boolean }) => (d.archived ? "El cupón tenía usos: quedó inactivo" : "Cupón eliminado")}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>

      <Dialog open={form !== null} onOpenChange={(o) => !o && !pending && setForm(null)}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>{form?.id ? "Editar cupón" : "Nuevo cupón"}</DialogTitle>
            <DialogDescription>Los clientes lo aplican en el carrito; también funciona en ventas de mostrador.</DialogDescription>
          </DialogHeader>
          {form && (
            <form
              id="coupon-form"
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                start(async () => {
                  const res = await saveCoupon({ ...form, starts_at: fromLocal(form.starts_at), ends_at: fromLocal(form.ends_at) });
                  if (!res.ok) {
                    setErrors(res.fieldErrors ?? {});
                    return void toast.error(res.error);
                  }
                  toast.success(form.id ? "Cupón actualizado" : "Cupón creado");
                  setForm(null);
                  router.refresh();
                });
              }}
            >
              <div className="space-y-1.5">
                <Label htmlFor="cp-code">Código</Label>
                <Input id="cp-code" className="font-mono uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} aria-invalid={Boolean(errors.code)} />
                <FieldError message={errors.code} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-type">Tipo</Label>
                <select id="cp-type" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as DiscountType })} className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-gold">
                  {Object.entries(DISCOUNT_TYPE).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
              </div>
              {form.type !== "envio_gratis" && (
                <div className="space-y-1.5">
                  <Label htmlFor="cp-value">{form.type === "porcentaje" ? "Porcentaje (%)" : "Valor (COP)"}</Label>
                  <Input id="cp-value" inputMode="numeric" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} aria-invalid={Boolean(errors.value)} />
                  <FieldError message={errors.value} />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="cp-min">Compra mínima (COP)</Label>
                <Input id="cp-min" inputMode="numeric" value={form.min_subtotal} onChange={(e) => setForm({ ...form, min_subtotal: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-max">Límite de usos</Label>
                <Input id="cp-max" inputMode="numeric" placeholder="Ilimitado" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-cat">Aplica a</Label>
                <select id="cp-cat" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-gold">
                  <option value="">Todo el catálogo</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>Solo {c.name}</option>)}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-start">Desde</Label>
                <Input id="cp-start" type="datetime-local" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cp-end">Hasta</Label>
                <Input id="cp-end" type="datetime-local" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} aria-invalid={Boolean(errors.ends_at)} />
                <FieldError message={errors.ends_at} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="cp-desc">Descripción interna</Label>
                <Input id="cp-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <label className="flex items-center justify-between text-sm sm:col-span-2">
                Activo
                <Switch checked={form.is_active} onCheckedChange={(c) => setForm({ ...form, is_active: c })} />
              </label>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)} disabled={pending}>Cancelar</Button>
            <Button type="submit" form="coupon-form" disabled={pending}>{pending && <Spinner />} Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
