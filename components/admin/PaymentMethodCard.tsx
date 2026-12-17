"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { savePaymentMethod } from "@/lib/actions/settings-admin";
import { METHOD_LOGOS, PaymentLogoRow } from "@/components/PaymentLogos";
import { Spinner, StatusBadge } from "./ui";

type Code = "wompi" | "transferencia" | "efectivo_local";

export default function PaymentMethodCard({ method, blocked, children }: {
  method: { code: Code; name: string; description: string; instructions: string; enabled: boolean };
  blocked?: string;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const [v, setV] = useState(method);
  const [pending, start] = useTransition();
  // La transferencia se habilita cuando hay datos bancarios escritos (también se valida en el servidor).
  const isBlocked = method.code === "transferencia" ? v.instructions.trim().length < 10 : Boolean(blocked);
  const live = method.enabled && !isBlocked;

  return (
    <section className="rounded-2xl border border-line bg-paper p-5 transition-shadow hover:shadow-[0_18px_40px_-30px_rgba(60,40,20,.45)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-serif text-xl">{method.code === "wompi" ? "Wompi · pago en línea" : method.code === "transferencia" ? "Transferencia bancaria" : "Pago en el local"}</h2>
          <PaymentLogoRow size="sm" className="mt-2" names={METHOD_LOGOS[method.code]} />
        </div>
        <StatusBadge tone={live ? "ok" : isBlocked ? "danger" : "muted"}>{live ? "Activo en la tienda" : isBlocked ? "Sin configurar" : "Desactivado"}</StatusBadge>
      </div>
      {children}
      <form
        className="mt-4 grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const res = await savePaymentMethod(v);
            if (!res.ok) return void toast.error(res.error);
            toast.success("Método de pago actualizado");
            router.refresh();
          });
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor={`${v.code}-name`}>Nombre visible</Label>
          <Input id={`${v.code}-name`} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${v.code}-desc`}>Descripción</Label>
          <Input id={`${v.code}-desc`} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
        </div>
        {v.code === "transferencia" && (
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="tr-instr">Datos de la cuenta (se muestran al cliente)</Label>
            <Textarea id="tr-instr" rows={3} value={v.instructions} onChange={(e) => setV({ ...v, instructions: e.target.value })} placeholder={"Banco, tipo y número de cuenta, titular, NIT.\nEnvía el comprobante por WhatsApp."} />
          </div>
        )}
        <div className="flex items-center justify-between gap-3 sm:col-span-2">
          <label className="flex items-center gap-3 text-sm">
            <Switch checked={v.enabled} disabled={isBlocked && !v.enabled} onCheckedChange={(c) => setV({ ...v, enabled: c })} />
            Ofrecer en el checkout
          </label>
          <Button type="submit" size="sm" disabled={pending}>{pending && <Spinner />} Guardar</Button>
        </div>
      </form>
    </section>
  );
}
