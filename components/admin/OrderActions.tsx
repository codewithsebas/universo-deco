"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Ban, CircleDollarSign, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { addOrderNote, registerPayment, updateOrderStatus } from "@/lib/actions/orders-admin";
import { ORDER_STATUS, formatCOP } from "@/lib/format";
import type { DeliveryMethod, OrderStatus, PaymentStatus } from "@/lib/database.types";
import { ConfirmAction } from "./ConfirmAction";
import { Panel, Spinner } from "./ui";
import { Choice } from "./Choice";

type Next = Exclude<OrderStatus, "pendiente" | "cancelado" | "pagado">;

function nextSteps(status: OrderStatus, delivery: DeliveryMethod, paid: boolean, payLocal: boolean): Next[] {
  const ship: Next = delivery === "envio" ? "enviado" : "listo_recoger";
  const canWork = paid || payLocal;
  switch (status) {
    case "pendiente":
      return canWork ? ["preparando", ship] : [];
    case "pagado":
      return ["preparando", ship, ...(paid ? (["entregado"] as Next[]) : [])];
    case "preparando":
      return [ship, ...(paid ? (["entregado"] as Next[]) : [])];
    case "enviado":
    case "listo_recoger":
      return paid ? ["entregado"] : [];
    default:
      return [];
  }
}

export default function OrderActions({ order }: {
  order: { id: string; status: OrderStatus; payment_status: PaymentStatus; payment_method: string; delivery_method: DeliveryMethod; total: number; tracking_code: string };
}) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [tracking, setTracking] = useState(order.tracking_code);
  const [pending, start] = useTransition();
  const [payOpen, setPayOpen] = useState(false);
  const [payRef, setPayRef] = useState("");
  const [payMethod, setPayMethod] = useState<"transferencia" | "efectivo_local" | "wompi">(order.payment_method === "efectivo_local" ? "efectivo_local" : "transferencia");
  const paid = order.payment_status === "aprobado";
  const closed = order.status === "cancelado" || order.status === "entregado";
  const steps = nextSteps(order.status, order.delivery_method, paid, order.payment_method === "efectivo_local");

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, msg: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) return void toast.error(res.error ?? "Error");
      toast.success(msg);
      setNote("");
      router.refresh();
    });

  return (
    <Panel title="Gestionar pedido">
      {closed ? (
        <p className="text-sm text-muted">Este pedido está {ORDER_STATUS[order.status].label.toLowerCase()} y ya no admite cambios de estado.</p>
      ) : (
        <div className="space-y-4">
          {!paid && (
            <Dialog open={payOpen} onOpenChange={(o) => !pending && setPayOpen(o)}>
              <DialogTrigger asChild>
                <Button variant="gold" className="w-full"><CircleDollarSign /> Registrar pago recibido</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Registrar pago</DialogTitle>
                  <DialogDescription>Confirma que recibiste {formatCOP(order.total)}. El pedido pasará a “Pagado”.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pm">Medio</Label>
                    <Choice<typeof payMethod>
                      id="pm"
                      value={payMethod}
                      onChange={setPayMethod}
                      options={[
                        { value: "transferencia", label: "Transferencia bancaria" },
                        { value: "efectivo_local", label: "Pago en el local (efectivo / datáfono)" },
                      ]}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pref">Referencia o comprobante (opcional)</Label>
                    <Input id="pref" value={payRef} onChange={(e) => setPayRef(e.target.value)} maxLength={80} />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setPayOpen(false)} disabled={pending}>Cancelar</Button>
                  <Button
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const res = await registerPayment({ orderId: order.id, method: payMethod, reference: payRef, status: "aprobado" });
                        if (!res.ok) return void toast.error(res.error);
                        toast.success("Pago registrado");
                        setPayOpen(false);
                        router.refresh();
                      })
                    }
                  >
                    {pending && <Spinner />} Confirmar pago
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          )}

          {steps.length > 0 && (
            <div>
              <Label>Avanzar a</Label>
              <div className="mt-2 flex flex-wrap gap-2">
                {steps.map((s) => (
                  <Button
                    key={s}
                    variant="outline"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => updateOrderStatus({ orderId: order.id, status: s, note, tracking: order.delivery_method === "envio" ? tracking : undefined }), `Pedido: ${ORDER_STATUS[s].label}`)}
                  >
                    {ORDER_STATUS[s].label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {order.delivery_method === "envio" && (
            <div className="space-y-1.5">
              <Label htmlFor="tracking">Guía de envío</Label>
              <Input id="tracking" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Transportadora y número de guía" maxLength={80} />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="note">Nota interna</Label>
            <Textarea id="note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="Se guarda en el historial del pedido" />
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <ConfirmAction
              trigger={<Button variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" disabled={pending}><Ban /> Cancelar pedido</Button>}
              title="¿Cancelar este pedido?"
              description={`Las unidades vuelven al inventario${paid ? ". El pago ya fue aprobado: recuerda gestionar el reembolso." : "."}`}
              confirmLabel="Cancelar pedido"
              action={() => updateOrderStatus({ orderId: order.id, status: "cancelado", note: note || "Cancelado desde el panel" })}
              success="Pedido cancelado e inventario restituido"
            />
            <Button
              variant="outline"
              disabled={pending || (!note.trim() && tracking === order.tracking_code)}
              onClick={() => run(() => addOrderNote({ orderId: order.id, note: note.trim() || "Guía actualizada", tracking: order.delivery_method === "envio" ? tracking : undefined }), "Guardado en el historial")}
            >
              {pending ? <Spinner /> : <Send />} Guardar nota
            </Button>
          </div>
        </div>
      )}
      {paid && order.status !== "cancelado" && (
        <div className="mt-4 border-t border-line pt-4">
          <ConfirmAction
            trigger={<Button variant="link" size="sm" className="px-0 text-muted">Marcar pago como reembolsado</Button>}
            title="¿Registrar reembolso?"
            description="Usa esta opción solo cuando el dinero ya fue devuelto al cliente. No cambia el inventario."
            confirmLabel="Registrar reembolso"
            destructive={false}
            action={() => registerPayment({ orderId: order.id, method: order.payment_method === "wompi" ? "wompi" : "transferencia", reference: "", status: "reembolsado" })}
            success="Reembolso registrado"
          />
        </div>
      )}
    </Panel>
  );
}
