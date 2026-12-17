"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { createStaff, deleteStaff, updateStaff } from "@/lib/actions/settings-admin";
import { ROLE_LABEL, formatDate } from "@/lib/format";
import { MODULES, ROLE_DESCRIPTION, ROLE_MODULES } from "@/lib/permissions";
import type { StaffRole, StaffRow } from "@/lib/database.types";
import { ConfirmAction } from "./ConfirmAction";
import { FieldError, Spinner, StatusBadge } from "./ui";

type Form = { mode: "new" | "edit"; user_id?: string; full_name: string; email: string; role: StaffRole; is_active: boolean; password: string };
const ROLES: StaffRole[] = ["owner", "admin", "ventas", "bodega"];

export default function StaffManager({ staff, me, myRole }: { staff: StaffRow[]; me: string; myRole: StaffRole }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const assignable = ROLES.filter((r) => r !== "owner" || myRole === "owner");

  const submit = () => {
    if (!form) return;
    start(async () => {
      const res =
        form.mode === "new"
          ? await createStaff({ full_name: form.full_name, email: form.email, role: form.role, password: form.password })
          : await updateStaff({ user_id: form.user_id!, full_name: form.full_name, role: form.role, is_active: form.is_active, password: form.password });
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        return void toast.error(res.error);
      }
      toast.success(form.mode === "new" ? "Usuario creado. Comparte la contraseña temporal de forma segura." : "Usuario actualizado");
      setForm(null);
      router.refresh();
    });
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => { setErrors({}); setForm({ mode: "new", full_name: "", email: "", role: "ventas", is_active: true, password: "" }); }}>
          <Plus /> Nuevo usuario
        </Button>
      </div>
      <div className="overflow-hidden rounded-2xl border border-line bg-paper">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Usuario</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead className="hidden md:table-cell">Desde</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {staff.map((s) => {
              const editable = s.role !== "owner" || myRole === "owner";
              return (
                <TableRow key={s.user_id}>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <span className="grid size-9 place-items-center rounded-full bg-ink font-serif text-white">{(s.full_name || s.email).slice(0, 1).toUpperCase()}</span>
                      <div>
                        <div className="font-medium">{s.full_name || "—"} {s.user_id === me && <span className="text-xs text-muted">(tú)</span>}</div>
                        <div className="text-xs text-muted">{s.email}</div>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell><StatusBadge tone={s.role === "owner" ? "done" : "info"} dot={false}>{ROLE_LABEL[s.role]}</StatusBadge></TableCell>
                  <TableCell className="hidden text-xs text-muted md:table-cell">{formatDate(s.created_at)}</TableCell>
                  <TableCell><StatusBadge tone={s.is_active ? "ok" : "muted"}>{s.is_active ? "Activo" : "Desactivado"}</StatusBadge></TableCell>
                  <TableCell className="text-right">
                    {editable && (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Editar ${s.email}`} onClick={() => { setErrors({}); setForm({ mode: "edit", user_id: s.user_id, full_name: s.full_name, email: s.email, role: s.role, is_active: s.is_active, password: "" }); }}>
                          <Pencil />
                        </Button>
                        {s.user_id !== me && (
                          <ConfirmAction
                            trigger={<Button variant="ghost" size="icon-sm" aria-label={`Eliminar ${s.email}`} className="text-danger hover:bg-danger/10 hover:text-danger"><Trash2 /></Button>}
                            title={`¿Eliminar a ${s.full_name || s.email}?`}
                            description="Pierde el acceso al panel de inmediato. Su historial (pedidos y movimientos) se conserva. Para un retiro temporal, mejor desactívalo."
                            confirmLabel="Eliminar"
                            action={() => deleteStaff(s.user_id)}
                            success="Usuario eliminado"
                          />
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <section className="mt-8">
        <h2 className="font-serif text-2xl">Roles y permisos</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {ROLES.map((r) => (
            <div key={r} className="rounded-2xl border border-line bg-paper p-5">
              <div className="flex items-center gap-2 font-serif text-lg"><ShieldCheck className="size-5 text-gold" /> {ROLE_LABEL[r]}</div>
              <p className="mt-1 text-xs text-muted">{ROLE_DESCRIPTION[r]}</p>
              <ul className="mt-3 flex flex-wrap gap-1">
                {ROLE_MODULES[r].map((m) => <li key={m} className="rounded-full bg-sand px-2 py-0.5 text-[11px]">{MODULES[m].label}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <Dialog open={form !== null} onOpenChange={(o) => !o && !pending && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form?.mode === "new" ? "Nuevo usuario" : "Editar usuario"}</DialogTitle>
            <DialogDescription>{form?.mode === "new" ? "Define una contraseña temporal y compártela por un canal seguro." : form?.email}</DialogDescription>
          </DialogHeader>
          {form && (
            <form id="staff-form" className="space-y-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
              <div className="space-y-1.5">
                <Label htmlFor="st-name">Nombre</Label>
                <Input id="st-name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} aria-invalid={Boolean(errors.full_name)} />
                <FieldError message={errors.full_name} />
              </div>
              {form.mode === "new" && (
                <div className="space-y-1.5">
                  <Label htmlFor="st-email">Correo</Label>
                  <Input id="st-email" type="email" autoComplete="off" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} aria-invalid={Boolean(errors.email)} />
                  <FieldError message={errors.email} />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="st-role">Rol</Label>
                <select id="st-role" value={form.role} disabled={form.user_id === me} onChange={(e) => setForm({ ...form, role: e.target.value as StaffRole })} className="h-10 w-full rounded-xl border border-line bg-paper px-3 text-sm outline-none focus:border-gold">
                  {assignable.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                </select>
                <p className="text-xs text-muted">{ROLE_DESCRIPTION[form.role]}</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="st-pass">{form.mode === "new" ? "Contraseña temporal" : "Nueva contraseña (opcional)"}</Label>
                <Input id="st-pass" type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} aria-invalid={Boolean(errors.password)} />
                <FieldError message={errors.password ?? undefined} />
                <p className="text-xs text-muted">Mínimo 10 caracteres, con letras y números.</p>
              </div>
              {form.mode === "edit" && form.user_id !== me && (
                <label className="flex items-center justify-between text-sm">
                  Acceso activo
                  <Switch checked={form.is_active} onCheckedChange={(c) => setForm({ ...form, is_active: c })} />
                </label>
              )}
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)} disabled={pending}>Cancelar</Button>
            <Button type="submit" form="staff-form" disabled={pending}>{pending && <Spinner />} Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
