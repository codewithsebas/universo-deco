"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { saveCustomer } from "@/lib/actions/orders-admin";
import { FieldError, Spinner } from "./ui";

type C = { id?: string; full_name: string; email: string; phone: string; document_id: string; city: string; address: string; notes: string };
const EMPTY: C = { full_name: "", email: "", phone: "", document_id: "", city: "", address: "", notes: "" };

function Fields({ v, set, errors }: { v: C; set: (c: C) => void; errors: Record<string, string> }) {
  const f = (k: keyof C & string, label: string, extra: React.ComponentProps<typeof Input> = {}) => (
    <div className="space-y-1.5">
      <Label htmlFor={`cu-${k}`}>{label}</Label>
      <Input id={`cu-${k}`} value={v[k] ?? ""} onChange={(e) => set({ ...v, [k]: e.target.value })} aria-invalid={Boolean(errors[k])} {...extra} />
      <FieldError message={errors[k]} />
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">{f("full_name", "Nombre completo")}</div>
      {f("email", "Correo", { type: "email" })}
      {f("phone", "Celular", { inputMode: "tel" })}
      {f("document_id", "Cédula / NIT")}
      {f("city", "Ciudad")}
      <div className="sm:col-span-2">{f("address", "Dirección")}</div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="cu-notes">Notas internas</Label>
        <Textarea id="cu-notes" rows={3} value={v.notes} onChange={(e) => set({ ...v, notes: e.target.value })} />
      </div>
    </div>
  );
}

export function CustomerEditor({ initial }: { initial: C }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveCustomer(v);
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            return void toast.error(res.error);
          }
          setErrors({});
          toast.success("Cliente actualizado");
          router.refresh();
        });
      }}
    >
      <Fields v={v} set={setV} errors={errors} />
      <div className="mt-4 flex justify-end">
        <Button type="submit" disabled={pending}>{pending && <Spinner />} Guardar</Button>
      </div>
    </form>
  );
}

export function NewCustomerButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!pending) { setOpen(o); if (o) { setV(EMPTY); setErrors({}); } } }}>
      <DialogTrigger asChild>
        <Button><Plus /> Nuevo cliente</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Nuevo cliente</DialogTitle>
          <DialogDescription>Los clientes de la tienda online se crean automáticamente al comprar.</DialogDescription>
        </DialogHeader>
        <form
          id="new-customer"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await saveCustomer(v);
              if (!res.ok) {
                setErrors(res.fieldErrors ?? {});
                return void toast.error(res.error);
              }
              toast.success("Cliente creado");
              setOpen(false);
              router.push(`/panel/clientes/${res.data.id}`);
            });
          }}
        >
          <Fields v={v} set={setV} errors={errors} />
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancelar</Button>
          <Button type="submit" form="new-customer" disabled={pending}>{pending && <Spinner />} Crear</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
