-- Universo Deco · lógica transaccional del comercio
-- Los mensajes que empiezan por "UD:" son seguros para mostrarse al usuario.

-- ---------- Cotización del carrito (precios, stock, cupón y envío desde la base de datos) ----------
create or replace function public._price_cart(p_items jsonb, p_coupon text, p_delivery public.delivery_method)
returns jsonb language plpgsql stable
set search_path = ''
as $$
declare
  v_settings public.store_settings;
  v_lines jsonb := '[]'::jsonb;
  v_issues jsonb := '[]'::jsonb;
  v_subtotal integer := 0;
  v_coupon public.coupons;
  v_coupon_error text;
  v_eligible integer := 0;
  v_discount integer := 0;
  v_shipping integer := 0;
  v_free_shipping boolean := false;
  r record;
begin
  select * into v_settings from public.store_settings where id = 1;

  for r in
    with req as (
      select e.ord,
             (e.item->>'product_id')::uuid as product_id,
             greatest(coalesce((e.item->>'quantity')::int, 0), 0) as quantity,
             nullif(e.item->>'color', '') as color,
             nullif(e.item->>'size', '') as size
      from jsonb_array_elements(coalesce(p_items, '[]'::jsonb)) with ordinality as e(item, ord)
    )
    select req.*, p.id as found_id, p.name, p.sku, p.price, p.stock, p.is_active, p.images[1] as image,
           p.category_id, p.slug,
           sum(req.quantity) over (partition by req.product_id) as total_qty
    from req left join public.products p on p.id = req.product_id
    order by req.ord
  loop
    if r.found_id is null or not r.is_active then
      v_issues := v_issues || jsonb_build_object('product_id', r.product_id, 'message', 'Uno de los productos ya no está disponible');
      continue;
    end if;
    if r.quantity < 1 then
      v_issues := v_issues || jsonb_build_object('product_id', r.product_id, 'message', 'Cantidad no válida para ' || r.name);
      continue;
    end if;
    if r.total_qty > r.stock then
      v_issues := v_issues || jsonb_build_object(
        'product_id', r.product_id,
        'message', case when r.stock = 0 then r.name || ' está agotado'
                        else 'Solo quedan ' || r.stock || ' unidades de ' || r.name end);
    end if;
    v_subtotal := v_subtotal + r.price * r.quantity;
    v_lines := v_lines || jsonb_build_object(
      'product_id', r.product_id, 'slug', r.slug, 'name', r.name, 'sku', r.sku, 'image', r.image,
      'color', r.color, 'size', r.size, 'unit_price', r.price, 'quantity', r.quantity,
      'stock', r.stock, 'category_id', r.category_id, 'line_total', r.price * r.quantity);
  end loop;

  if coalesce(trim(p_coupon), '') <> '' then
    select * into v_coupon from public.coupons where code = upper(trim(p_coupon));
    if not found then
      v_coupon_error := 'Ese cupón no existe';
    elsif not v_coupon.is_active then
      v_coupon_error := 'Ese cupón no está activo';
    elsif v_coupon.starts_at is not null and v_coupon.starts_at > now() then
      v_coupon_error := 'Ese cupón aún no está vigente';
    elsif v_coupon.ends_at is not null and v_coupon.ends_at < now() then
      v_coupon_error := 'Ese cupón ya venció';
    elsif v_coupon.max_uses is not null and v_coupon.used_count >= v_coupon.max_uses then
      v_coupon_error := 'Ese cupón ya alcanzó su límite de usos';
    else
      select coalesce(sum((l->>'line_total')::int), 0) into v_eligible
      from jsonb_array_elements(v_lines) l
      where v_coupon.category_id is null or (l->>'category_id')::uuid = v_coupon.category_id;

      if v_eligible = 0 then
        v_coupon_error := 'Ese cupón no aplica a los productos de tu carrito';
      elsif v_subtotal < v_coupon.min_subtotal then
        v_coupon_error := 'Ese cupón requiere una compra mínima de $' ||
          replace(to_char(v_coupon.min_subtotal, 'FM999,999,999,999'), ',', '.');
      elsif v_coupon.type = 'porcentaje' then
        v_discount := round(v_eligible * v_coupon.value / 100.0);
      elsif v_coupon.type = 'valor' then
        v_discount := least(v_coupon.value, v_eligible);
      else
        v_free_shipping := true;
      end if;
    end if;
  end if;

  if jsonb_array_length(v_lines) = 0 or p_delivery = 'local' or v_free_shipping
     or (v_subtotal - v_discount) >= v_settings.free_shipping_from then
    v_shipping := 0;
  else
    v_shipping := v_settings.shipping_flat;
  end if;

  return jsonb_build_object(
    'lines', v_lines,
    'issues', v_issues,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'shipping', v_shipping,
    'total', v_subtotal - v_discount + v_shipping,
    'free_shipping_from', v_settings.free_shipping_from,
    'shipping_flat', v_settings.shipping_flat,
    'coupon', case when v_coupon.id is not null and v_coupon_error is null
                   then jsonb_build_object('id', v_coupon.id, 'code', v_coupon.code, 'type', v_coupon.type,
                                           'value', v_coupon.value, 'description', v_coupon.description)
                   end,
    'coupon_error', v_coupon_error
  );
end $$;

create or replace function public.quote_cart(p_items jsonb, p_coupon text, p_delivery public.delivery_method)
returns jsonb language sql stable
set search_path = ''
as $$ select public._price_cart(p_items, p_coupon, p_delivery) $$;

-- ---------- Restituir inventario de un pedido (uso interno) ----------
create or replace function public._restock_order(p_order public.orders, p_user uuid, p_reason text)
returns void language plpgsql
set search_path = ''
as $$
declare
  r record;
  v_after integer;
begin
  for r in
    select oi.product_id, oi.quantity from public.order_items oi
    join public.products p on p.id = oi.product_id
    where oi.order_id = p_order.id
    order by oi.product_id
  loop
    update public.products set stock = stock + r.quantity where id = r.product_id returning stock into v_after;
    insert into public.inventory_movements (product_id, type, quantity, stock_before, stock_after, reason, order_id, created_by)
    values (r.product_id, 'devolucion', r.quantity, v_after - r.quantity, v_after, p_reason, p_order.id, p_user);
  end loop;
  if p_order.coupon_id is not null then
    update public.coupons set used_count = greatest(used_count - 1, 0) where id = p_order.coupon_id;
  end if;
end $$;

-- ---------- Crear pedido (web o mostrador) de forma atómica ----------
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

  select * into v_method from public.payment_methods where code = p->>'payment_method';
  if not found or not v_method.enabled then
    raise exception 'UD:Ese medio de pago no está disponible';
  end if;
  if v_method.code = 'efectivo_local' and v_delivery <> 'local' then
    raise exception 'UD:El pago en el local solo aplica si recoges el pedido';
  end if;

  -- Bloquea las filas de producto (en orden) y el cupón para evitar sobreventa.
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

  insert into public.customers (email, full_name, phone, document_id, city, address)
  values (lower(trim(v_c->>'email')), trim(v_c->>'name'), coalesce(trim(v_c->>'phone'), ''),
          coalesce(trim(v_c->>'document_id'), ''), coalesce(trim(v_s->>'city'), ''), coalesce(trim(v_s->>'address'), ''))
  on conflict ((lower(email))) do update set
    full_name = excluded.full_name,
    phone = coalesce(nullif(excluded.phone, ''), public.customers.phone),
    document_id = coalesce(nullif(excluded.document_id, ''), public.customers.document_id),
    city = coalesce(nullif(excluded.city, ''), public.customers.city),
    address = coalesce(nullif(excluded.address, ''), public.customers.address)
  returning id into v_customer;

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
    trim(v_c->>'name'), lower(trim(v_c->>'email')), coalesce(trim(v_c->>'phone'), ''),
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

-- ---------- Cambiar estado de un pedido ----------
create or replace function public.set_order_status(
  p_order uuid, p_status public.order_status, p_note text, p_user uuid, p_tracking text default null)
returns void language plpgsql
set search_path = ''
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order for update;
  if not found then raise exception 'UD:El pedido no existe'; end if;

  if p_tracking is not null and p_tracking is distinct from v_order.tracking_code then
    update public.orders set tracking_code = trim(p_tracking) where id = p_order;
    insert into public.order_events (order_id, note, created_by)
    values (p_order, 'Guía de envío: ' || coalesce(nullif(trim(p_tracking), ''), '(sin guía)'), p_user);
  end if;

  if p_status = v_order.status then
    if coalesce(trim(p_note), '') <> '' then
      insert into public.order_events (order_id, note, created_by) values (p_order, trim(p_note), p_user);
    end if;
    return;
  end if;

  if v_order.status in ('cancelado', 'entregado') then
    raise exception 'UD:El pedido ya está %, no se puede cambiar', v_order.status;
  end if;
  if p_status = 'pendiente' then
    raise exception 'UD:Un pedido no puede volver a pendiente';
  end if;
  if p_status = 'pagado' and v_order.payment_status <> 'aprobado' then
    raise exception 'UD:Registra el pago para marcar el pedido como pagado';
  end if;
  if p_status = 'enviado' and v_order.delivery_method <> 'envio' then
    raise exception 'UD:Este pedido se recoge en el local';
  end if;
  if p_status = 'listo_recoger' and v_order.delivery_method <> 'local' then
    raise exception 'UD:Este pedido es para envío a domicilio';
  end if;
  if p_status in ('preparando', 'enviado') and v_order.payment_status <> 'aprobado'
     and v_order.payment_method <> 'efectivo_local' then
    raise exception 'UD:El pedido aún no tiene un pago aprobado';
  end if;
  if p_status = 'entregado' and v_order.payment_status <> 'aprobado' then
    raise exception 'UD:Registra el pago antes de marcar el pedido como entregado';
  end if;

  if p_status = 'cancelado' then
    perform public._restock_order(v_order, p_user, 'Pedido #' || v_order.number || ' cancelado');
    update public.orders set status = 'cancelado', cancelled_at = now(),
      payment_status = case when payment_status = 'pendiente' then 'anulado' else payment_status end
    where id = p_order;
  else
    update public.orders set status = p_status where id = p_order;
  end if;

  insert into public.order_events (order_id, status, note, created_by)
  values (p_order, p_status, coalesce(trim(p_note), ''), p_user);
end $$;

-- ---------- Registrar un pago (pasarela o manual), idempotente por referencia ----------
create or replace function public.record_payment(
  p_order uuid, p_provider text, p_reference text, p_method text,
  p_status public.payment_status, p_amount integer, p_raw jsonb, p_user uuid)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  v_order public.orders;
  v_prev public.payment_status;
begin
  select * into v_order from public.orders where id = p_order for update;
  if not found then raise exception 'UD:El pedido no existe'; end if;

  if p_reference is not null then
    select status into v_prev from public.payment_transactions
    where provider = p_provider and provider_reference = p_reference;
  end if;

  if p_reference is not null and v_prev is not null then
    update public.payment_transactions
    set status = p_status, method = coalesce(nullif(p_method, ''), method), amount = p_amount,
        raw = coalesce(p_raw, raw)
    where provider = p_provider and provider_reference = p_reference;
  else
    insert into public.payment_transactions (order_id, provider, provider_reference, method, status, amount, raw, created_by)
    values (p_order, p_provider, p_reference, coalesce(p_method, ''), p_status, p_amount, coalesce(p_raw, '{}'::jsonb), p_user);
  end if;

  if v_prev is not distinct from p_status then
    return jsonb_build_object('order_status', v_order.status, 'payment_status', v_order.payment_status, 'changed', false);
  end if;

  if p_status = 'aprobado' then
    if p_amount <> v_order.total then
      insert into public.order_events (order_id, note, created_by)
      values (p_order, 'Pago aprobado por un monto distinto al total ($' || p_amount || '). Revisar.', p_user);
    elsif v_order.status = 'cancelado' then
      insert into public.order_events (order_id, note, created_by)
      values (p_order, 'Llegó un pago aprobado para un pedido cancelado. Revisar reembolso.', p_user);
    elsif v_order.payment_status <> 'aprobado' then
      update public.orders set payment_status = 'aprobado', paid_at = now(),
        status = case when status = 'pendiente' then 'pagado' else status end
      where id = p_order;
      insert into public.order_events (order_id, status, note, created_by)
      values (p_order, case when v_order.status = 'pendiente' then 'pagado'::public.order_status end,
              'Pago aprobado' || case when coalesce(p_method, '') <> '' then ' (' || p_method || ')' else '' end, p_user);
    end if;
  elsif p_status in ('rechazado', 'anulado') then
    if v_order.payment_status = 'pendiente' and v_order.status = 'pendiente' and p_provider = 'wompi' then
      perform public._restock_order(v_order, p_user, 'Pedido #' || v_order.number || ': pago ' || p_status::text);
      update public.orders set payment_status = p_status, status = 'cancelado', cancelled_at = now() where id = p_order;
      insert into public.order_events (order_id, status, note, created_by)
      values (p_order, 'cancelado', 'Pago ' || p_status::text || ' en la pasarela. Inventario liberado.', p_user);
    else
      insert into public.order_events (order_id, note, created_by)
      values (p_order, 'Transacción ' || p_status::text, p_user);
    end if;
  elsif p_status = 'reembolsado' then
    update public.orders set payment_status = 'reembolsado' where id = p_order;
    insert into public.order_events (order_id, note, created_by) values (p_order, 'Pago reembolsado', p_user);
  end if;

  select * into v_order from public.orders where id = p_order;
  return jsonb_build_object('order_status', v_order.status, 'payment_status', v_order.payment_status, 'changed', true);
end $$;

-- ---------- Ajustar inventario ----------
create or replace function public.adjust_stock(
  p_product uuid, p_type public.movement_type, p_quantity integer, p_reason text, p_user uuid, p_absolute boolean default false)
returns jsonb language plpgsql
set search_path = ''
as $$
declare
  v_stock integer;
  v_delta integer;
  v_name text;
begin
  select stock, name into v_stock, v_name from public.products where id = p_product for update;
  if not found then raise exception 'UD:El producto no existe'; end if;

  if p_absolute then
    if p_quantity < 0 then raise exception 'UD:La cantidad no puede ser negativa'; end if;
    v_delta := p_quantity - v_stock;
  else
    v_delta := p_quantity;
  end if;

  if p_type = 'entrada' and v_delta <= 0 then raise exception 'UD:Una entrada debe sumar unidades'; end if;
  if p_type = 'salida' and v_delta >= 0 then raise exception 'UD:Una salida debe restar unidades'; end if;
  if v_delta = 0 then
    return jsonb_build_object('stock_before', v_stock, 'stock_after', v_stock, 'changed', false);
  end if;
  if v_stock + v_delta < 0 then
    raise exception 'UD:No hay suficientes unidades de % (quedan %)', v_name, v_stock;
  end if;

  update public.products set stock = v_stock + v_delta where id = p_product;
  insert into public.inventory_movements (product_id, type, quantity, stock_before, stock_after, reason, created_by)
  values (p_product, p_type, v_delta, v_stock, v_stock + v_delta, coalesce(trim(p_reason), ''), p_user);

  return jsonb_build_object('stock_before', v_stock, 'stock_after', v_stock + v_delta, 'changed', true);
end $$;

-- ---------- Estadísticas para dashboard y reportes (zona horaria Colombia) ----------
create or replace function public.sales_stats(p_from timestamptz, p_to timestamptz)
returns jsonb language sql stable
set search_path = ''
as $$
  with paid as (
    select o.* from public.orders o
    where o.payment_status = 'aprobado' and o.created_at >= p_from and o.created_at < p_to
  ),
  all_orders as (
    select o.* from public.orders o where o.created_at >= p_from and o.created_at < p_to
  ),
  days as (
    select d::date as day
    from generate_series((p_from at time zone 'America/Bogota')::date,
                         ((p_to - interval '1 second') at time zone 'America/Bogota')::date, interval '1 day') d
  ),
  items as (
    select oi.*, p.category_id from public.order_items oi
    join paid on paid.id = oi.order_id
    left join public.products p on p.id = oi.product_id
  )
  select jsonb_build_object(
    'revenue', coalesce((select sum(total) from paid), 0),
    'paid_orders', (select count(*) from paid),
    'orders', (select count(*) from all_orders where status <> 'cancelado'),
    'cancelled', (select count(*) from all_orders where status = 'cancelado'),
    'avg_ticket', coalesce((select round(avg(total)) from paid), 0),
    'units', coalesce((select sum(quantity) from items), 0),
    'discounts', coalesce((select sum(discount) from paid), 0),
    'new_customers', (select count(*) from public.customers c where c.created_at >= p_from and c.created_at < p_to),
    'series', coalesce((
      select jsonb_agg(jsonb_build_object('day', d.day,
        'revenue', coalesce((select sum(total) from paid where (paid.created_at at time zone 'America/Bogota')::date = d.day), 0),
        'orders', (select count(*) from paid where (paid.created_at at time zone 'America/Bogota')::date = d.day))
        order by d.day)
      from days d), '[]'::jsonb),
    'top_products', coalesce((
      select jsonb_agg(t order by t.revenue desc) from (
        select coalesce(product_id::text, sku) as key, max(product_name) as name, max(sku) as sku,
               sum(quantity) as units, sum(line_total) as revenue
        from items group by coalesce(product_id::text, sku)
        order by sum(line_total) desc limit 10) t), '[]'::jsonb),
    'by_category', coalesce((
      select jsonb_agg(t order by t.revenue desc) from (
        select coalesce(c.name, 'Sin categoría') as name, sum(items.line_total) as revenue, sum(items.quantity) as units
        from items left join public.categories c on c.id = items.category_id
        group by coalesce(c.name, 'Sin categoría')) t), '[]'::jsonb),
    'by_payment', coalesce((
      select jsonb_agg(t order by t.revenue desc) from (
        select payment_method as code, count(*) as orders, sum(total) as revenue
        from paid group by payment_method) t), '[]'::jsonb),
    'by_channel', coalesce((
      select jsonb_agg(t order by t.revenue desc) from (
        select channel, count(*) as orders, sum(total) as revenue from paid group by channel) t), '[]'::jsonb)
  )
$$;

-- ---------- Permisos: solo el rol de servicio (servidor) ejecuta estas funciones ----------
revoke all on function public._price_cart(jsonb, text, public.delivery_method) from public, anon, authenticated;
revoke all on function public.quote_cart(jsonb, text, public.delivery_method) from public, anon, authenticated;
revoke all on function public._restock_order(public.orders, uuid, text) from public, anon, authenticated;
revoke all on function public.place_order(jsonb) from public, anon, authenticated;
revoke all on function public.set_order_status(uuid, public.order_status, text, uuid, text) from public, anon, authenticated;
revoke all on function public.record_payment(uuid, text, text, text, public.payment_status, integer, jsonb, uuid) from public, anon, authenticated;
revoke all on function public.adjust_stock(uuid, public.movement_type, integer, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.sales_stats(timestamptz, timestamptz) from public, anon, authenticated;

grant execute on function public.quote_cart(jsonb, text, public.delivery_method) to service_role;
grant execute on function public.place_order(jsonb) to service_role;
grant execute on function public.set_order_status(uuid, public.order_status, text, uuid, text) to service_role;
grant execute on function public.record_payment(uuid, text, text, text, public.payment_status, integer, jsonb, uuid) to service_role;
grant execute on function public.adjust_stock(uuid, public.movement_type, integer, text, uuid, boolean) to service_role;
grant execute on function public.sales_stats(timestamptz, timestamptz) to service_role;
grant execute on function public._price_cart(jsonb, text, public.delivery_method) to service_role;
grant execute on function public._restock_order(public.orders, uuid, text) to service_role;

-- ---------- Almacenamiento de imágenes de productos ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/avif'])
on conflict (id) do nothing;
