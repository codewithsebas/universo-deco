"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveSettings } from "@/lib/actions/settings-admin";
import type { StoreSettingsRow } from "@/lib/database.types";
import { FieldError, Panel, Spinner } from "./ui";

type V = Omit<StoreSettingsRow, "id" | "updated_at">;

export default function SettingsForm({ initial }: { initial: V }) {
  const router = useRouter();
  const [v, setV] = useState<Record<keyof V, string>>(() => Object.fromEntries(Object.entries(initial).map(([k, x]) => [k, String(x ?? "")])) as Record<keyof V, string>);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const f = (k: keyof V, label: string, extra: React.ComponentProps<typeof Input> = {}, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`s-${k}`}>{label}</Label>
      <Input id={`s-${k}`} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} aria-invalid={Boolean(errors[k])} {...extra} />
      {hint && <p className="text-xs text-muted">{hint}</p>}
      <FieldError message={errors[k]} />
    </div>
  );

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await saveSettings(v);
          if (!res.ok) {
            setErrors(res.fieldErrors ?? {});
            return void toast.error(res.error);
          }
          setErrors({});
          toast.success("Configuración guardada. La tienda ya muestra los cambios.");
          router.refresh();
        });
      }}
    >
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Datos de la tienda">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("store_name", "Nombre comercial")}
            {f("legal_name", "Razón social")}
            {f("tax_id", "NIT")}
            {f("email", "Correo de contacto", { type: "email" })}
            {f("phone", "Teléfono")}
            {f("whatsapp", "WhatsApp", { inputMode: "tel" }, "Con indicativo, por ejemplo 573001234567")}
          </div>
        </Panel>
        <Panel title="Local">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{f("address", "Dirección")}</div>
            {f("city", "Ciudad")}
            {f("hours", "Horario", {}, "Ej.: Lunes a sábado · 9:00 a. m. – 7:00 p. m.")}
            {f("pickup_ready_hours", "Pedido listo para recoger en (horas)", { inputMode: "numeric" })}
          </div>
        </Panel>
        <Panel title="Envíos">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("shipping_flat", "Costo de envío (COP)", { inputMode: "numeric" })}
            {f("free_shipping_from", "Envío gratis desde (COP)", { inputMode: "numeric" })}
          </div>
        </Panel>
        <Panel title="General">
          <div className="grid gap-4">
            {f("announcement", "Mensaje de la barra superior", { maxLength: 160 }, "Vacío = mensaje por defecto")}
            {f("default_low_stock", "Alerta de stock bajo por defecto (unidades)", { inputMode: "numeric" })}
          </div>
        </Panel>
        <Panel title="Redes sociales" description="Se muestran en el pie de página y en el menú móvil. Déjalas vacías para ocultarlas.">
          <div className="grid gap-4 sm:grid-cols-2">
            {f("instagram_url", "Instagram", { type: "url", placeholder: "https://www.instagram.com/…" })}
            {f("facebook_url", "Facebook", { type: "url", placeholder: "https://www.facebook.com/…" })}
          </div>
        </Panel>
      </div>
      <div className="sticky bottom-4 flex justify-end">
        <Button type="submit" disabled={pending} className="min-w-44 shadow-lg">{pending && <Spinner />} Guardar configuración</Button>
      </div>
    </form>
  );
}
