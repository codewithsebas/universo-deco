import { z } from "zod";

export const cartLineSchema = z.object({
  productId: z.uuid(),
  slug: z.string().max(120),
  qty: z.number().int().min(1).max(99),
  color: z.string().max(60).optional(),
  size: z.string().max(60).optional(),
});
export const cartSchema = z.array(cartLineSchema).max(50);

export const DELIVERY_NOTES = ["Llamar al llegar", "Edificio sin ascensor", "Conjunto cerrado", "Entregar en portería"] as const;
export const CITIES = ["Bogotá", "Medellín", "Cali", "Barranquilla", "Cartagena", "Bucaramanga", "Pereira", "Manizales", "Otra ciudad"] as const;

const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^\+?\d{7,13}$/, "Escribe un celular válido"));

export const checkoutSchema = z
  .object({
    customer: z.object({
      name: z.string().trim().min(3, "Escribe tu nombre completo").max(120),
      email: z.email("Escribe un correo válido").trim().toLowerCase().max(160),
      phone,
      document_id: z.string().trim().max(30).optional().default(""),
    }),
    delivery: z.enum(["envio", "local"]),
    shipping: z
      .object({
        city: z.string().trim().max(80).default(""),
        neighborhood: z.string().trim().max(80).default(""),
        address: z.string().trim().max(160).default(""),
        address2: z.string().trim().max(120).default(""),
        notes: z.array(z.enum(DELIVERY_NOTES)).max(4).default([]),
      })
      .default({ city: "", neighborhood: "", address: "", address2: "", notes: [] }),
    paymentMethod: z.enum(["wompi", "transferencia", "efectivo_local"], "Elige un medio de pago"),
    coupon: z.string().trim().max(32).optional().default(""),
    notes: z.string().trim().max(500).optional().default(""),
    items: cartSchema.min(1, "Tu carrito está vacío"),
  })
  .superRefine((v, ctx) => {
    if (v.delivery === "envio") {
      if (!v.shipping.city) ctx.addIssue({ code: "custom", path: ["shipping", "city"], message: "Elige la ciudad" });
      if (v.shipping.address.length < 5) ctx.addIssue({ code: "custom", path: ["shipping", "address"], message: "Escribe la dirección completa" });
    }
    if (v.paymentMethod === "efectivo_local" && v.delivery !== "local")
      ctx.addIssue({ code: "custom", path: ["paymentMethod"], message: "El pago en el local solo aplica si recoges el pedido" });
  });

export type CheckoutInput = z.input<typeof checkoutSchema>;

/** Convierte errores de zod en { "campo.sub": "mensaje" }. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const passwordSchema = z
  .string()
  .min(10, "Mínimo 10 caracteres")
  .max(72)
  .regex(/[A-Za-z]/, "Incluye al menos una letra")
  .regex(/\d/, "Incluye al menos un número");

