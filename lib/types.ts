// Tipos de dominio compartidos entre servidor y cliente.
export type Color = { name: string; hex: string };
export type Spec = { label: string; value: string };
export type Badge = "Nuevo" | "Más vendido" | "Oferta";

export type Category = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string | null;
  productCount?: number;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: { id: string; slug: string; name: string };
  price: number;
  oldPrice: number | null;
  badge: Badge | null;
  image: string | null;
  gallery: string[];
  short: string;
  description: string;
  colors: Color[];
  sizes: string[];
  specs: Spec[];
  dimensions: string;
  stock: number;
  lowStockThreshold: number;
  sku: string;
  barcode: string | null;
  featured: boolean;
};

export type StoreInfo = {
  name: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  hours: string;
  shippingFlat: number;
  freeShippingFrom: number;
  pickupReadyHours: number;
  announcement: string;
  instagramUrl: string;
  facebookUrl: string;
};

export type CheckoutPaymentMethod = {
  code: "wompi" | "transferencia" | "efectivo_local";
  name: string;
  description: string;
  instructions: string;
};

export type CartLine = { productId: string; slug: string; qty: number; color?: string; size?: string };

export type QuoteLine = {
  product_id: string;
  slug: string;
  name: string;
  sku: string;
  image: string | null;
  color: string | null;
  size: string | null;
  unit_price: number;
  quantity: number;
  stock: number;
  line_total: number;
};

export type Quote = {
  lines: QuoteLine[];
  issues: { product_id: string; message: string }[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  free_shipping_from: number;
  shipping_flat: number;
  coupon: { id: string; code: string; type: string; value: number; description: string } | null;
  coupon_error: string | null;
};

export const SORTS = {
  relevancia: "Destacados",
  nuevos: "Más nuevos",
  "precio-asc": "Precio: menor a mayor",
  "precio-desc": "Precio: mayor a menor",
  nombre: "Nombre A–Z",
} as const;
export type SortKey = keyof typeof SORTS;
