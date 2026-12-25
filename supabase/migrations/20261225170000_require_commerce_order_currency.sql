CREATE OR REPLACE FUNCTION public.reserve_commerce_order(p_buyer_id uuid, p_items jsonb, p_currency text DEFAULT 'USD'::text, p_hold_minutes integer DEFAULT 30)
 RETURNS commerce_orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_order public.commerce_orders%rowtype;
  v_item jsonb;
  v_product public.merchant_products%rowtype;
  v_merchant uuid;
  v_subtotal numeric(12,2) := 0;
  v_quantity integer;
  v_price numeric(12,2);
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'At least one item is required';
  end if;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := greatest(1, (v_item->>'quantity')::integer);
    select * into v_product from public.merchant_products
      where id = (v_item->>'product_id')::uuid and is_active = true for update;
    if not found then raise exception 'Product is unavailable'; end if;
    if p_currency is null or upper(coalesce(v_product.currency,'USD')) <> upper(p_currency) then
      raise exception 'Product currency does not match the order currency';
    end if;
    if v_merchant is null then v_merchant := v_product.merchant_id;
    elsif v_merchant <> v_product.merchant_id then
      raise exception 'A checkout can only contain items from one merchant';
    end if;
    if coalesce(v_product.inventory_quantity, v_product.inventory_count) is not null
       and coalesce(v_product.inventory_quantity, v_product.inventory_count) < v_quantity then
      raise exception 'Insufficient inventory for %', v_product.name;
    end if;
    v_price := coalesce(v_product.price, v_product.price_usd, 0);
    if v_price <= 0 then raise exception 'Product does not have a cash price'; end if;
    v_subtotal := v_subtotal + (v_price * v_quantity);
  end loop;

  insert into public.commerce_orders(
    buyer_id,merchant_id,currency,subtotal,total_amount,platform_fee,merchant_net,reservation_expires_at
  ) values (
    p_buyer_id,v_merchant,upper(p_currency),v_subtotal,v_subtotal,
    round(v_subtotal * .125,2),v_subtotal-round(v_subtotal * .125,2),
    now() + make_interval(mins => greatest(5, least(p_hold_minutes, 60)))
  ) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_quantity := greatest(1, (v_item->>'quantity')::integer);
    select * into v_product from public.merchant_products
      where id = (v_item->>'product_id')::uuid for update;
    v_price := coalesce(v_product.price, v_product.price_usd, 0);
    insert into public.commerce_order_items(order_id,product_id,product_name,quantity,unit_price,line_total)
      values(v_order.id,v_product.id,v_product.name,v_quantity,v_price,v_price*v_quantity);
    insert into public.commerce_inventory_reservations(order_id,product_id,quantity,expires_at)
      values(v_order.id,v_product.id,v_quantity,v_order.reservation_expires_at);
    if coalesce(v_product.inventory_quantity, v_product.inventory_count) is not null then
      update public.merchant_products set
        inventory_quantity = coalesce(v_product.inventory_quantity, v_product.inventory_count)-v_quantity,
        inventory_count = coalesce(v_product.inventory_quantity, v_product.inventory_count)-v_quantity
      where id=v_product.id;
    end if;
  end loop;
  return v_order;
end;
$function$
;
