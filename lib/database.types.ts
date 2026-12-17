// Tipos del esquema de Supabase (generados a partir de la base y compactados).
// Si cambias el esquema, regenera con: supabase gen types typescript --project-id <ref>

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Rel<F extends string, C extends string, T extends string, R extends string = "id"> = {
  foreignKeyName: F;
  columns: [C];
  isOneToOne: false;
  referencedRelation: T;
  referencedColumns: [R];
};

type Table<Row, Insert, Relationships extends unknown[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: Relationships;
};

export type StaffRole = "owner" | "admin" | "ventas" | "bodega";
export type OrderStatus = "pendiente" | "pagado" | "preparando" | "enviado" | "listo_recoger" | "entregado" | "cancelado";
export type PaymentStatus = "pendiente" | "aprobado" | "rechazado" | "anulado" | "reembolsado";
export type DeliveryMethod = "envio" | "local";
export type OrderChannel = "web" | "mostrador";
export type MovementType = "inicial" | "entrada" | "salida" | "ajuste" | "venta" | "devolucion";
export type DiscountType = "porcentaje" | "valor" | "envio_gratis";

export type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image_url: string | null;
  position: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type ProductRow = {
  id: string;
  slug: string;
  name: string;
  category_id: string;
  price: number;
  compare_at_price: number | null;
  cost: number | null;
  badge: string | null;
  short_description: string;
  description: string;
  colors: Json;
  sizes: string[];
  specs: Json;
  dimensions: string;
  images: string[];
  sku: string;
  stock: number;
  low_stock_threshold: number;
  is_active: boolean;
  featured: boolean;
  search_text: string | null;
  created_at: string;
  updated_at: string;
};

export type CustomerRow = {
  id: string;
  email: string | null;
  full_name: string;
  phone: string;
  document_id: string;
  city: string;
  address: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type OrderRow = {
  id: string;
  number: number;
  customer_id: string;
  channel: OrderChannel;
  status: OrderStatus;
  payment_status: PaymentStatus;
  payment_method: string;
  delivery_method: DeliveryMethod;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_city: string;
  shipping_neighborhood: string;
  shipping_address: string;
  shipping_address2: string;
  delivery_notes: string[];
  notes: string;
  coupon_id: string | null;
  coupon_code: string | null;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  tracking_code: string;
  created_by: string | null;
  paid_at: string | null;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
};

export type OrderItemRow = {
  id: number;
  order_id: string;
  product_id: string | null;
  product_name: string;
  sku: string;
  image: string | null;
  color: string | null;
  size: string | null;
  unit_price: number;
  quantity: number;
  line_total: number | null;
};

export type OrderEventRow = {
  id: number;
  order_id: string;
  status: OrderStatus | null;
  note: string;
  created_by: string | null;
  created_at: string;
};

export type PaymentMethodRow = {
  code: string;
  name: string;
  description: string;
  instructions: string;
  enabled: boolean;
  position: number;
  updated_at: string;
};

export type PaymentTransactionRow = {
  id: string;
  order_id: string;
  provider: string;
  provider_reference: string | null;
  method: string;
  status: PaymentStatus;
  amount: number;
  raw: Json;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type CouponRow = {
  id: string;
  code: string;
  description: string;
  type: DiscountType;
  value: number;
  min_subtotal: number;
  max_uses: number | null;
  used_count: number;
  category_id: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type InventoryMovementRow = {
  id: number;
  product_id: string;
  type: MovementType;
  quantity: number;
  stock_before: number;
  stock_after: number;
  reason: string;
  order_id: string | null;
  created_by: string | null;
  created_at: string;
};

export type StaffRow = {
  user_id: string;
  email: string;
  full_name: string;
  role: StaffRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type StoreSettingsRow = {
  id: number;
  store_name: string;
  legal_name: string;
  tax_id: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  city: string;
  hours: string;
  shipping_flat: number;
  free_shipping_from: number;
  pickup_ready_hours: number;
  default_low_stock: number;
  announcement: string;
  instagram_url: string;
  facebook_url: string;
  updated_at: string;
};

type Opt<T, Required extends keyof T, Never extends keyof T = never> = Pick<T, Required> &
  Partial<Omit<T, Required | Never>>;

export type Database = {
  __InternalSupabase: { PostgrestVersion: "17.2" };
  public: {
    Tables: {
      categories: Table<CategoryRow, Opt<CategoryRow, "name" | "slug">>;
      products: Table<
        ProductRow,
        Opt<ProductRow, "name" | "slug" | "category_id" | "price" | "sku", "search_text">,
        [Rel<"products_category_id_fkey", "category_id", "categories">]
      >;
      product_barcodes: Table<
        { code: string; product_id: string; created_at: string },
        { code: string; product_id: string; created_at?: string },
        [Rel<"product_barcodes_product_id_fkey", "product_id", "products">]
      >;
      customers: Table<CustomerRow, Opt<CustomerRow, "full_name">>;
      orders: Table<
        OrderRow,
        Opt<OrderRow, "customer_id" | "customer_name" | "customer_email" | "delivery_method" | "payment_method" | "subtotal" | "total", "number">,
        [
          Rel<"orders_coupon_id_fkey", "coupon_id", "coupons">,
          Rel<"orders_customer_id_fkey", "customer_id", "customers">,
          Rel<"orders_payment_method_fkey", "payment_method", "payment_methods", "code">,
        ]
      >;
      order_items: Table<
        OrderItemRow,
        Opt<OrderItemRow, "order_id" | "product_name" | "sku" | "unit_price" | "quantity", "id" | "line_total">,
        [Rel<"order_items_order_id_fkey", "order_id", "orders">, Rel<"order_items_product_id_fkey", "product_id", "products">]
      >;
      order_events: Table<
        OrderEventRow,
        Opt<OrderEventRow, "order_id", "id">,
        [Rel<"order_events_order_id_fkey", "order_id", "orders">]
      >;
      payment_methods: Table<PaymentMethodRow, Opt<PaymentMethodRow, "code" | "name">>;
      payment_transactions: Table<
        PaymentTransactionRow,
        Opt<PaymentTransactionRow, "order_id" | "provider" | "status" | "amount">,
        [Rel<"payment_transactions_order_id_fkey", "order_id", "orders">]
      >;
      coupons: Table<
        CouponRow,
        Opt<CouponRow, "code" | "type">,
        [Rel<"coupons_category_id_fkey", "category_id", "categories">]
      >;
      inventory_movements: Table<
        InventoryMovementRow,
        Opt<InventoryMovementRow, "product_id" | "type" | "quantity" | "stock_before" | "stock_after", "id">,
        [
          Rel<"inventory_movements_order_id_fkey", "order_id", "orders">,
          Rel<"inventory_movements_product_id_fkey", "product_id", "products">,
        ]
      >;
      staff: Table<StaffRow, Opt<StaffRow, "user_id" | "email">>;
      store_settings: Table<StoreSettingsRow, Partial<StoreSettingsRow>>;
    };
    Views: { [_ in never]: never };
    Functions: {
      quote_cart: { Args: { p_items: Json; p_coupon: string; p_delivery: DeliveryMethod }; Returns: Json };
      place_order: { Args: { p: Json }; Returns: Json };
      set_order_status: {
        Args: { p_order: string; p_status: OrderStatus; p_note: string; p_user: string | null; p_tracking?: string };
        Returns: undefined;
      };
      record_payment: {
        Args: {
          p_order: string;
          p_provider: string;
          p_reference: string | null;
          p_method: string;
          p_status: PaymentStatus;
          p_amount: number;
          p_raw: Json;
          p_user: string | null;
        };
        Returns: Json;
      };
      adjust_stock: {
        Args: {
          p_product: string;
          p_type: MovementType;
          p_quantity: number;
          p_reason: string;
          p_user: string | null;
          p_absolute?: boolean;
        };
        Returns: Json;
      };
      sales_stats: { Args: { p_from: string; p_to: string }; Returns: Json };
    };
    Enums: {
      staff_role: StaffRole;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      delivery_method: DeliveryMethod;
      order_channel: OrderChannel;
      movement_type: MovementType;
      discount_type: DiscountType;
    };
    CompositeTypes: { [_ in never]: never };
  };
};
