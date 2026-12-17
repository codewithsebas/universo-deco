-- Índices para llaves foráneas señaladas por el asesor de rendimiento de Supabase.
create index if not exists coupons_category_idx on public.coupons (category_id);
create index if not exists inventory_movements_created_by_idx on public.inventory_movements (created_by);
create index if not exists order_events_created_by_idx on public.order_events (created_by);
create index if not exists orders_created_by_idx on public.orders (created_by);
create index if not exists orders_payment_method_idx on public.orders (payment_method);
create index if not exists payment_transactions_created_by_idx on public.payment_transactions (created_by);
