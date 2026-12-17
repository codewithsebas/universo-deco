-- Ventas de mostrador: cliente sin correo y medios de pago independientes del canal web.
alter table public.customers alter column email drop not null;
alter table public.customers drop constraint customers_email_check;
alter table public.customers add constraint customers_email_check
  check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');
alter table public.orders alter column customer_email set default '';

update public.payment_methods
set name = 'Pago en el local', description = 'Efectivo o tarjeta al recoger tu pedido'
where code = 'efectivo_local';

create or replace function public._walk_in_customer(p_name text, p_phone text, p_document text)
returns uuid language plpgsql
set search_path = ''
as $$
declare v_id uuid;
begin
  if coalesce(trim(p_document), '') <> '' then
    select id into v_id from public.customers where document_id = trim(p_document) order by created_at limit 1;
  end if;
  if v_id is null and coalesce(trim(p_phone), '') <> '' then
    select id into v_id from public.customers where phone = trim(p_phone) and email is null order by created_at limit 1;
  end if;
  if v_id is null then
    insert into public.customers (email, full_name, phone, document_id)
    values (null, coalesce(nullif(trim(p_name), ''), 'Cliente de mostrador'), coalesce(trim(p_phone), ''), coalesce(trim(p_document), ''))
    returning id into v_id;
  end if;
  return v_id;
end $$;
revoke all on function public._walk_in_customer(text, text, text) from public, anon, authenticated;
grant execute on function public._walk_in_customer(text, text, text) to service_role;

-- place_order: el canal mostrador puede usar cualquier medio y no exige correo.
create or replace function public.place_order(p jsonb)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  v_items jsonb := p->'items';
  v_delivery public.delivery_method := (p->>'delivery_method')::public.delivery_method;
  v_channel public.order_channel := coalesce(nullif(p->>'channel', ''), 'web')::public.order_channel;
  v_mark_paid boolean := coalesce((p->>'mark_paid')::boolean, false);
  v_user uuid := nullif(p->>'created_by', '')::uuid;
  v_c jsonb := p->'customer';
  v_s jsonb := coalesce(p->'shipping', '{}'::jsonb);
  v_email text := lower(trim(coalesce(v_c->>'email', '')));
  v_method public.payment_methods;
  v_quote jsonb;
  v_customer uuid;
  v_order public.orders;
  v_after integer;
  r record;
begin
  if jsonb_typeof(v_items) is distinct from 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'UD:Tu carrito está vacío';
  end if;
  if coalesce(trim(v_c->>'name'), '') = '' then
    raise exception 'UD:Falta el nombre del cliente';
  end if;
  if v_channel = 'web' and v_email = '' then
    raise exception 'UD:Falta el correo electrónico';
  end if;

  select * into v_method from public.payment_methods where code = p->>'payment_method';
  if not found or (v_channel = 'web' and not v_method.enabled) then
    raise exception 'UD:Ese medio de pago no está disponible';
  end if;
  if v_method.code = 'efectivo_local' and v_delivery <> 'local' then
    raise exception 'UD:El pago en el local solo aplica si recoges el pedido';
  end if;

  perform 1 from public.products
  where id in (select (e->>'product_id')::uuid from jsonb_array_elements(v_items) e)
  order by id for update;
  if coalesce(trim(p->>'coupon_code'), '') <> '' then
    perform 1 from public.coupons where code = upper(trim(p->>'coupon_code')) for update;
  end if;

  v_quote := public._price_cart(v_items, p->>'coupon_code', v_delivery);
  if jsonb_array_length(v_quote->'issues') > 0 then
    raise exception 'UD:%', v_quote->'issues'->0->>'message';
  end if;
  if jsonb_array_length(v_quote->'lines') = 0 then
    raise exception 'UD:Tu carrito está vacío';
  end if;
  if v_quote->>'coupon_error' is not null then
    raise exception 'UD:%', v_quote->>'coupon_error';
  end if;

  if v_email = '' then
    v_customer := public._walk_in_customer(v_c->>'name', v_c->>'phone', v_c->>'document_id');
  else
    insert into public.customers (email, full_name, phone, document_id, city, address)
    values (v_email, trim(v_c->>'name'), coalesce(trim(v_c->>'phone'), ''),
            coalesce(trim(v_c->>'document_id'), ''), coalesce(trim(v_s->>'city'), ''), coalesce(trim(v_s->>'address'), ''))
    on conflict ((lower(email))) do update set
      full_name = excluded.full_name,
      phone = coalesce(nullif(excluded.phone, ''), public.customers.phone),
      document_id = coalesce(nullif(excluded.document_id, ''), public.customers.document_id),
      city = coalesce(nullif(excluded.city, ''), public.customers.city),
      address = coalesce(nullif(excluded.address, ''), public.customers.address)
    returning id into v_customer;
  end if;

  insert into public.orders (
    customer_id, channel, status, payment_status, payment_method, delivery_method,
    customer_name, customer_email, customer_phone,
    shipping_city, shipping_neighborhood, shipping_address, shipping_address2, delivery_notes, notes,
    coupon_id, coupon_code, subtotal, discount, shipping, total, created_by, paid_at)
  values (
    v_customer, v_channel,
    case when v_mark_paid then 'pagado' else 'pendiente' end::public.order_status,
    case when v_mark_paid then 'aprobado' else 'pendiente' end::public.payment_status,
    v_method.code, v_delivery,
    trim(v_c->>'name'), v_email, coalesce(trim(v_c->>'phone'), ''),
    case when v_delivery = 'envio' then coalesce(trim(v_s->>'city'), '') else '' end,
    case when v_delivery = 'envio' then coalesce(trim(v_s->>'neighborhood'), '') else '' end,
    case when v_delivery = 'envio' then coalesce(trim(v_s->>'address'), '') else '' end,
    case when v_delivery = 'envio' then coalesce(trim(v_s->>'address2'), '') else '' end,
    coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(v_s->'notes', '[]'::jsonb)) x), '{}'),
    coalesce(trim(p->>'notes'), ''),
    (v_quote->'coupon'->>'id')::uuid, v_quote->'coupon'->>'code',
    (v_quote->>'subtotal')::int, (v_quote->>'discount')::int, (v_quote->>'shipping')::int, (v_quote->>'total')::int,
    v_user, case when v_mark_paid then now() end)
  returning * into v_order;

  for r in
    select * from jsonb_to_recordset(v_quote->'lines')
      as x(product_id uuid, name text, sku text, image text, color text, size text, unit_price int, quantity int)
  loop
    insert into public.order_items (order_id, product_id, product_name, sku, image, color, size, unit_price, quantity)
    values (v_order.id, r.product_id, r.name, r.sku, r.image, r.color, r.size, r.unit_price, r.quantity);

    update public.products set stock = stock - r.quantity where id = r.product_id returning stock into v_after;
    insert into public.inventory_movements (product_id, type, quantity, stock_before, stock_after, reason, order_id, created_by)
    values (r.product_id, 'venta', -r.quantity, v_after + r.quantity, v_after,
            'Pedido #' || v_order.number || case when v_channel = 'mostrador' then ' (mostrador)' else '' end,
            v_order.id, v_user);
  end loop;

  if v_order.coupon_id is not null then
    update public.coupons set used_count = used_count + 1 where id = v_order.coupon_id;
  end if;

  insert into public.order_events (order_id, status, note, created_by)
  values (v_order.id, 'pendiente',
          case when v_channel = 'mostrador' then 'Venta registrada en mostrador' else 'Pedido creado en la tienda online' end,
          v_user);

  if v_mark_paid then
    insert into public.payment_transactions (order_id, provider, method, status, amount, created_by)
    values (v_order.id, 'manual', v_method.code, 'aprobado', v_order.total, v_user);
    insert into public.order_events (order_id, status, note, created_by)
    values (v_order.id, 'pagado', 'Pago recibido (' || v_method.name || ')', v_user);
  end if;

  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', v_order.total,
                            'payment_method', v_order.payment_method);
end $$;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to service_role;
