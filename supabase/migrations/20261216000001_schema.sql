-- Universo Deco · esquema base del comercio
-- Todas las tablas tienen RLS activo y NO tienen políticas: solo el servidor (clave secreta)
-- puede leer o escribir. El navegador nunca habla directamente con las tablas.

create extension if not exists pg_trgm with schema extensions;
create extension if not exists unaccent with schema extensions;

-- ---------- Utilidades ----------
create or replace function public.f_unaccent(text)
returns text language sql immutable parallel safe strict
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, $1) $$;

create or replace function public.set_updated_at()
returns trigger language plpgsql
set search_path = ''
as $$ begin new.updated_at = now(); return new; end $$;

-- ---------- Tipos ----------
create type public.staff_role as enum ('owner', 'admin', 'ventas', 'bodega');
create type public.order_status as enum ('pendiente', 'pagado', 'preparando', 'enviado', 'listo_recoger', 'entregado', 'cancelado');
create type public.payment_status as enum ('pendiente', 'aprobado', 'rechazado', 'anulado', 'reembolsado');
create type public.delivery_method as enum ('envio', 'local');
create type public.order_channel as enum ('web', 'mostrador');
create type public.movement_type as enum ('inicial', 'entrada', 'salida', 'ajuste', 'venta', 'devolucion');
create type public.discount_type as enum ('porcentaje', 'valor', 'envio_gratis');

-- ---------- Configuración de la tienda (fila única) ----------
create table public.store_settings (
  id smallint primary key default 1 check (id = 1),
  store_name text not null default 'Universo Deco',
  legal_name text not null default '',
  tax_id text not null default '',
  email text not null default '',
  phone text not null default '',
  whatsapp text not null default '',
  address text not null default '',
  city text not null default '',
  hours text not null default '',
  shipping_flat integer not null default 45000 check (shipping_flat >= 0),
  free_shipping_from integer not null default 2000000 check (free_shipping_from >= 0),
  pickup_ready_hours integer not null default 24 check (pickup_ready_hours >= 0),
  default_low_stock integer not null default 3 check (default_low_stock >= 0),
  announcement text not null default '',
  updated_at timestamptz not null default now()
);
create trigger store_settings_updated before update on public.store_settings
  for each row execute function public.set_updated_at();

-- ---------- Equipo / permisos ----------
create table public.staff (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role public.staff_role not null default 'ventas',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index staff_email_key on public.staff (lower(email));
create trigger staff_updated before update on public.staff
  for each row execute function public.set_updated_at();

-- ---------- Catálogo ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) > 0),
  description text not null default '',
  image_url text,
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index categories_position_idx on public.categories (position, name);
create trigger categories_updated before update on public.categories
  for each row execute function public.set_updated_at();

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) > 0),
  category_id uuid not null references public.categories (id) on delete restrict,
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price > price),
  cost integer check (cost is null or cost >= 0),
  badge text check (badge in ('Nuevo', 'Más vendido', 'Oferta')),
  short_description text not null default '',
  description text not null default '',
  colors jsonb not null default '[]'::jsonb check (jsonb_typeof(colors) = 'array'),
  sizes text[] not null default '{}',
  specs jsonb not null default '[]'::jsonb check (jsonb_typeof(specs) = 'array'),
  dimensions text not null default '',
  images text[] not null default '{}',
  sku text not null unique check (length(trim(sku)) > 0),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 3 check (low_stock_threshold >= 0),
  is_active boolean not null default true,
  featured boolean not null default false,
  search_text text generated always as (
    public.f_unaccent(lower(name || ' ' || sku || ' ' || short_description))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_active_idx on public.products (is_active, created_at desc);
create index products_low_stock_idx on public.products (stock) where is_active;
create index products_search_idx on public.products using gin (search_text extensions.gin_trgm_ops);
create trigger products_updated before update on public.products
  for each row execute function public.set_updated_at();

-- Un producto puede tener varios códigos (EAN del proveedor, código interno, etc.)
create table public.product_barcodes (
  code text primary key check (code ~ '^[0-9A-Za-z.\-]{4,64}$'),
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index product_barcodes_product_idx on public.product_barcodes (product_id, created_at);

-- ---------- Clientes ----------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  full_name text not null,
  phone text not null default '',
  document_id text not null default '',
  city text not null default '',
  address text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index customers_email_key on public.customers (lower(email));
create index customers_name_idx on public.customers using gin (public.f_unaccent(lower(full_name)) extensions.gin_trgm_ops);
create trigger customers_updated before update on public.customers
  for each row execute function public.set_updated_at();

-- ---------- Pagos y descuentos ----------
create table public.payment_methods (
  code text primary key check (code in ('wompi', 'transferencia', 'efectivo_local')),
  name text not null,
  description text not null default '',
  instructions text not null default '',
  enabled boolean not null default true,
  position integer not null default 0,
  updated_at timestamptz not null default now()
);
create trigger payment_methods_updated before update on public.payment_methods
  for each row execute function public.set_updated_at();

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9_-]{3,32}$'),
  description text not null default '',
  type public.discount_type not null,
  value integer not null default 0 check (value >= 0),
  min_subtotal integer not null default 0 check (min_subtotal >= 0),
  max_uses integer check (max_uses is null or max_uses > 0),
  used_count integer not null default 0 check (used_count >= 0),
  category_id uuid references public.categories (id) on delete set null,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (type <> 'porcentaje' or value between 1 and 100),
  check (type <> 'valor' or value > 0),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
create trigger coupons_updated before update on public.coupons
  for each row execute function public.set_updated_at();

-- ---------- Pedidos ----------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  customer_id uuid not null references public.customers (id) on delete restrict,
  channel public.order_channel not null default 'web',
  status public.order_status not null default 'pendiente',
  payment_status public.payment_status not null default 'pendiente',
  payment_method text not null references public.payment_methods (code),
  delivery_method public.delivery_method not null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null default '',
  shipping_city text not null default '',
  shipping_neighborhood text not null default '',
  shipping_address text not null default '',
  shipping_address2 text not null default '',
  delivery_notes text[] not null default '{}',
  notes text not null default '',
  coupon_id uuid references public.coupons (id) on delete set null,
  coupon_code text,
  subtotal integer not null check (subtotal >= 0),
  discount integer not null default 0 check (discount >= 0),
  shipping integer not null default 0 check (shipping >= 0),
  total integer not null check (total >= 0),
  tracking_code text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  paid_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (total = subtotal - discount + shipping),
  check (delivery_method = 'local' or (shipping_city <> '' and shipping_address <> ''))
);
create index orders_created_idx on public.orders (created_at desc);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_customer_idx on public.orders (customer_id, created_at desc);
create index orders_coupon_idx on public.orders (coupon_id);
create trigger orders_updated before update on public.orders
  for each row execute function public.set_updated_at();

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  sku text not null,
  image text,
  color text,
  size text,
  unit_price integer not null check (unit_price >= 0),
  quantity integer not null check (quantity > 0),
  line_total integer generated always as (unit_price * quantity) stored
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_product_idx on public.order_items (product_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  status public.order_status,
  note text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id, created_at);

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  provider text not null check (provider in ('wompi', 'manual')),
  provider_reference text,
  method text not null default '',
  status public.payment_status not null,
  amount integer not null check (amount >= 0),
  raw jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index payment_transactions_ref_key on public.payment_transactions (provider, provider_reference)
  where provider_reference is not null;
create index payment_transactions_order_idx on public.payment_transactions (order_id);
create index payment_transactions_created_idx on public.payment_transactions (created_at desc);
create trigger payment_transactions_updated before update on public.payment_transactions
  for each row execute function public.set_updated_at();

-- ---------- Inventario ----------
create table public.inventory_movements (
  id bigint generated always as identity primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  type public.movement_type not null,
  quantity integer not null check (quantity <> 0),
  stock_before integer not null check (stock_before >= 0),
  stock_after integer not null check (stock_after >= 0),
  reason text not null default '',
  order_id uuid references public.orders (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  check (stock_after = stock_before + quantity)
);
create index inventory_movements_product_idx on public.inventory_movements (product_id, created_at desc);
create index inventory_movements_created_idx on public.inventory_movements (created_at desc);
create index inventory_movements_order_idx on public.inventory_movements (order_id);

-- ---------- Seguridad: RLS sin políticas (acceso exclusivo del servidor) ----------
alter table public.store_settings enable row level security;
alter table public.staff enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_barcodes enable row level security;
alter table public.customers enable row level security;
alter table public.payment_methods enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_events enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.inventory_movements enable row level security;
