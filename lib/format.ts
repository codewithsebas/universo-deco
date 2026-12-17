// Utilidades de formato y etiquetas, seguras para cliente y servidor.
import type { DiscountType, MovementType, OrderStatus, PaymentStatus, StaffRole } from "./database.types";

const cop = new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
export const formatCOP = (n: number) => cop.format(n);
export const formatNumber = (n: number) => new Intl.NumberFormat("es-CO").format(n);

const TZ = "America/Bogota";
export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeZone: TZ }).format(new Date(iso));
export const formatDateTime = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: TZ }).format(new Date(iso));
export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: TZ }).format(new Date(iso));

export const orderNumber = (n: number) => `UD-${n}`;

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: Tone }> = {
  pendiente: { label: "Pendiente de pago", tone: "warn" },
  pagado: { label: "Pagado", tone: "ok" },
  preparando: { label: "En preparación", tone: "info" },
  enviado: { label: "Enviado", tone: "info" },
  listo_recoger: { label: "Listo para recoger", tone: "info" },
  entregado: { label: "Entregado", tone: "done" },
  cancelado: { label: "Cancelado", tone: "danger" },
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  pendiente: { label: "Pendiente", tone: "warn" },
  aprobado: { label: "Aprobado", tone: "ok" },
  rechazado: { label: "Rechazado", tone: "danger" },
  anulado: { label: "Anulado", tone: "muted" },
  reembolsado: { label: "Reembolsado", tone: "muted" },
};

export const MOVEMENT_TYPE: Record<MovementType, string> = {
  inicial: "Inventario inicial",
  entrada: "Entrada",
  salida: "Salida",
  ajuste: "Ajuste",
  venta: "Venta",
  devolucion: "Devolución",
};

export const DISCOUNT_TYPE: Record<DiscountType, string> = {
  porcentaje: "Porcentaje",
  valor: "Valor fijo",
  envio_gratis: "Envío gratis",
};

export const ROLE_LABEL: Record<StaffRole, string> = {
  owner: "Propietario",
  admin: "Administrador",
  ventas: "Ventas",
  bodega: "Bodega",
};

export const PAYMENT_METHOD_LABEL: Record<string, string> = {
  wompi: "Pago en línea (Wompi)",
  transferencia: "Transferencia",
  efectivo_local: "Pago en el local",
};

/** Reemplaza códigos internos de medios de pago en las notas del historial por su nombre legible. */
export function prettyNote(note: string) {
  return note.replace(/\((wompi|transferencia|efectivo_local)\)/g, (_, code: string) => `(${PAYMENT_METHOD_LABEL[code]})`);
}

export type Tone = "ok" | "warn" | "danger" | "info" | "muted" | "done";

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Normaliza texto de búsqueda igual que la columna search_text de la base. */
export function searchKey(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();
}

/** Dígito de control EAN-13 a partir de 12 dígitos. */
export function ean13(base12: string) {
  const sum = base12.split("").reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return base12 + ((10 - (sum % 10)) % 10);
}

export function isValidEan13(code: string) {
  return /^\d{13}$/.test(code) && ean13(code.slice(0, 12)) === code;
}
