"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { adjustStock } from "@/lib/actions/inventory";
import { Spinner } from "./ui";

const TYPES = [
  { id: "entrada", label: "Entrada", hint: "Suma unidades (compra, devolución de proveedor…)" },
  { id: "salida", label: "Salida", hint: "Resta unidades (daño, muestra, traslado…)" },
  { id: "ajuste", label: "Conteo", hint: "Fija las existencias al valor contado físicamente" },
] as const;

export default function StockAdjust({ product }: { product: { id: string; name: string; stock: number } }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<(typeof TYPES)[number]["id"]>("entrada");
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  const n = Number(qty) || 0;
  const after = type === "entrada" ? product.stock + n : type === "salida" ? product.stock - n : n;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!pending) { setOpen(o); if (o) { setQty(""); setReason(""); setType("entrada"); } } }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm"><SlidersHorizontal /> Ajustar</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajustar existencias</DialogTitle>
          <DialogDescription>{product.name} · {product.stock} unidades actuales</DialogDescription>
        </DialogHeader>
        <form
          id="adjust"
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await adjustStock({ productId: product.id, type, quantity: qty, reason });
              if (!res.ok) return void toast.error(res.error);
              toast.success(`Existencias: ${res.data.stockBefore} → ${res.data.stockAfter}`);
              setOpen(false);
              router.refresh();
            });
          }}
        >
          <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-sand p-1.5" role="radiogroup">
            {TYPES.map((t) => (
              <button key={t.id} type="button" role="radio" aria-checked={type === t.id} onClick={() => setType(t.id)} className={`press rounded-xl py-2 text-sm font-medium ${type === t.id ? "bg-ink text-white shadow" : "text-ink/70 hover:text-ink"}`}>
                {t.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-muted">{TYPES.find((t) => t.id === type)?.hint}</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="qty">{type === "ajuste" ? "Unidades contadas" : "Cantidad"}</Label>
              <Input id="qty" inputMode="numeric" autoFocus value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} />
            </div>
            <div className="rounded-xl bg-cream p-3 text-sm">
              <div className="text-xs text-muted">Quedarán</div>
              <div className={`font-serif text-2xl ${after < 0 ? "text-danger" : ""}`}>{qty ? after : "—"}</div>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reason">Motivo {type === "ajuste" ? "(obligatorio)" : "(opcional)"}</Label>
            <Input id="reason" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} placeholder={type === "entrada" ? "Factura proveedor #" : type === "salida" ? "Producto averiado" : "Conteo mensual"} />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} disabled={pending}>Cancelar</Button>
          <Button type="submit" form="adjust" disabled={pending || !qty || after < 0}>{pending && <Spinner />} Registrar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
