"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { deleteCategory, saveCategory, type CategoryInput } from "@/lib/actions/catalog-admin";
import { slugify } from "@/lib/format";
import { ConfirmAction } from "./ConfirmAction";
import { EmptyState, FieldError, Spinner, StatusBadge } from "./ui";

type Cat = { id: string; slug: string; name: string; description: string; image_url: string | null; position: number; is_active: boolean; count: number };
type Form = { id?: string; name: string; slug: string; description: string; image_url: string; position: string; is_active: boolean };

const empty = (position: number): Form => ({ name: "", slug: "", description: "", image_url: "", position: String(position), is_active: true });

export default function CategoryManager({ categories }: { categories: Cat[] }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const save = () => {
    if (!form) return;
    const payload: CategoryInput = { ...form, image_url: form.image_url.trim() };
    start(async () => {
      const res = await saveCategory(payload);
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      toast.success(form.id ? "Categoría actualizada" : "Categoría creada");
      setForm(null);
      router.refresh();
    });
  };

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => { setErrors({}); setForm(empty(categories.length + 1)); }}>
          <Plus /> Nueva categoría
        </Button>
      </div>
      {categories.length === 0 ? (
        <div className="rounded-2xl border border-line bg-paper">
          <EmptyState icon={<Tags />} title="Sin categorías" description="Crea la primera categoría para organizar el catálogo." />
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id} className="group overflow-hidden rounded-2xl border border-line bg-paper transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-28px_rgba(60,40,20,.45)]">
              <div className="relative h-32 bg-sand">
                {c.image_url && <Image src={c.image_url} alt="" fill sizes="400px" className="object-cover transition duration-700 group-hover:scale-105" />}
                <span className="absolute left-3 top-3 rounded-full bg-paper/95 px-2.5 py-1 text-xs font-medium">#{c.position}</span>
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-serif text-xl">{c.name}</div>
                    <div className="text-xs text-muted">/tienda/{c.slug}</div>
                  </div>
                  <StatusBadge tone={c.is_active ? "ok" : "muted"}>{c.is_active ? "Visible" : "Oculta"}</StatusBadge>
                </div>
                <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted">{c.description || "Sin descripción"}</p>
                <div className="mt-3 flex items-center justify-between">
                  <span className="text-sm">{c.count} {c.count === 1 ? "producto" : "productos"}</span>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Editar ${c.name}`}
                      onClick={() => {
                        setErrors({});
                        setForm({ id: c.id, name: c.name, slug: c.slug, description: c.description, image_url: c.image_url ?? "", position: String(c.position), is_active: c.is_active });
                      }}
                    >
                      <Pencil />
                    </Button>
                    <ConfirmAction
                      trigger={<Button variant="ghost" size="icon-sm" aria-label={`Eliminar ${c.name}`} className="text-danger hover:bg-danger/10 hover:text-danger"><Trash2 /></Button>}
                      title={`¿Eliminar "${c.name}"?`}
                      description={c.count > 0 ? `Tiene ${c.count} productos. Debes moverlos a otra categoría antes de eliminarla.` : "Esta acción no se puede deshacer."}
                      confirmLabel="Eliminar"
                      action={() => deleteCategory(c.id)}
                      success="Categoría eliminada"
                    />
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={form !== null} onOpenChange={(o) => !o && !pending && setForm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{form?.id ? "Editar categoría" : "Nueva categoría"}</DialogTitle>
            <DialogDescription>Las categorías visibles aparecen en el menú y en la tienda.</DialogDescription>
          </DialogHeader>
          {form && (
            <form
              id="category-form"
              className="grid gap-4 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                save();
              }}
            >
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="c-name">Nombre</Label>
                <Input id="c-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} aria-invalid={Boolean(errors.name)} autoFocus />
                <FieldError message={errors.name} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-slug">URL</Label>
                <Input id="c-slug" value={form.slug} placeholder={slugify(form.name)} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c-pos">Orden</Label>
                <Input id="c-pos" inputMode="numeric" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} aria-invalid={Boolean(errors.position)} />
                <FieldError message={errors.position} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="c-desc">Descripción</Label>
                <Input id="c-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="c-img">Imagen (URL https)</Label>
                <Input id="c-img" value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} aria-invalid={Boolean(errors.image_url)} />
                <FieldError message={errors.image_url} />
              </div>
              <label className="flex items-center justify-between gap-3 text-sm sm:col-span-2">
                Visible en la tienda
                <Switch checked={form.is_active} onCheckedChange={(c) => setForm({ ...form, is_active: c })} />
              </label>
            </form>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setForm(null)} disabled={pending}>Cancelar</Button>
            <Button type="submit" form="category-form" disabled={pending}>{pending && <Spinner />} Guardar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
