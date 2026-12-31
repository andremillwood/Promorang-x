-- Bind idempotency keys to immutable economy operations. No historical data changes.
-- Existing grants/ownership are preserved by CREATE OR REPLACE FUNCTION.
CREATE OR REPLACE FUNCTION public.post_economy_transaction(p_user_id uuid, p_currency text, p_amount numeric, p_transaction_type text, p_source text, p_idempotency_key text, p_reference_id uuid DEFAULT NULL::uuid, p_reference_table text DEFAULT NULL::text, p_description text DEFAULT NULL::text, p_metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS economy_transactions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_wallet public.economy_wallets%rowtype;
  v_existing public.economy_transactions%rowtype;
  v_after numeric(18,2);
  v_tx public.economy_transactions%rowtype;
begin
  if p_currency not in ('points','promokeys','gems','gold','usd') then
    raise exception 'Unsupported currency: %', p_currency;
  end if;
  if p_amount = 0 then raise exception 'Amount cannot be zero'; end if;
  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 3 then
    raise exception 'A stable idempotency key is required';
  end if;

  select * into v_existing from public.economy_transactions
    where idempotency_key = p_idempotency_key;
  if found then
    if row(v_existing.user_id,v_existing.currency,v_existing.amount,v_existing.transaction_type,v_existing.source,v_existing.reference_id,v_existing.reference_table) is distinct from row(p_user_id,p_currency,round(p_amount,2),p_transaction_type,p_source,p_reference_id,p_reference_table) then
      raise exception 'Request key conflicts with a different economy operation' using errcode='22023';
    end if;
    return v_existing;
  end if;

  insert into public.economy_wallets(user_id) values (p_user_id) on conflict do nothing;
  select * into v_wallet from public.economy_wallets where user_id = p_user_id for update;

  -- Recheck after the wallet lock: a matching concurrent retry must not debit again
  -- or fail an insufficient-balance test after the original operation succeeded.
  select * into v_existing from public.economy_transactions where idempotency_key=p_idempotency_key;
  if found then
    if row(v_existing.user_id,v_existing.currency,v_existing.amount,v_existing.transaction_type,v_existing.source,v_existing.reference_id,v_existing.reference_table) is distinct from row(p_user_id,p_currency,round(p_amount,2),p_transaction_type,p_source,p_reference_id,p_reference_table) then
      raise exception 'Request key conflicts with a different economy operation' using errcode='22023';
    end if;
    return v_existing;
  end if;

  v_after := case p_currency
    when 'points' then v_wallet.points
    when 'promokeys' then v_wallet.promokeys
    when 'gems' then v_wallet.gems
    when 'gold' then v_wallet.gold
    when 'usd' then v_wallet.usd
  end + round(p_amount, 2);

  if v_after < 0 then raise exception 'Insufficient % balance', p_currency; end if;

  update public.economy_wallets set
    points = case when p_currency='points' then v_after else points end,
    promokeys = case when p_currency='promokeys' then v_after else promokeys end,
    gems = case when p_currency='gems' then v_after else gems end,
    gold = case when p_currency='gold' then v_after else gold end,
    usd = case when p_currency='usd' then v_after else usd end,
    updated_at = now()
  where user_id = p_user_id;

  insert into public.economy_transactions(
    user_id,currency,amount,balance_after,transaction_type,source,
    reference_id,reference_table,idempotency_key,description,metadata
  ) values (
    p_user_id,p_currency,round(p_amount,2),v_after,p_transaction_type,p_source,
    p_reference_id,p_reference_table,p_idempotency_key,p_description,
    coalesce(p_metadata,'{}'::jsonb)
  ) returning * into v_tx;
  if row(v_tx.user_id,v_tx.currency,v_tx.amount,v_tx.transaction_type,v_tx.source,v_tx.reference_id,v_tx.reference_table,v_tx.idempotency_key)
    is distinct from row(p_user_id,p_currency,round(p_amount,2),p_transaction_type,p_source,p_reference_id,p_reference_table,p_idempotency_key) then
    raise exception 'Economy transaction receipt does not match the operation' using errcode='22023';
  end if;
  return v_tx;
exception when unique_violation then
  select * into v_existing from public.economy_transactions
    where idempotency_key = p_idempotency_key;
  if not found then raise; end if;
  if row(v_existing.user_id,v_existing.currency,v_existing.amount,v_existing.transaction_type,v_existing.source,v_existing.reference_id,v_existing.reference_table) is distinct from row(p_user_id,p_currency,round(p_amount,2),p_transaction_type,p_source,p_reference_id,p_reference_table) then
      raise exception 'Request key conflicts with a different economy operation' using errcode='22023';
    end if;
  return v_existing;
end;
$function$;

CREATE OR REPLACE FUNCTION public.secure_activation_gems(p_proposal_id uuid, p_amount_gems numeric, p_idempotency_key text)
 RETURNS activation_gem_reservations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_row public.activation_gem_reservations%rowtype; v_user uuid := auth.uid();
begin
  if v_user is null then raise exception 'Sign in to secure Gems'; end if;
  if p_amount_gems <= 0 then raise exception 'Gem amount must be positive'; end if;
  if p_idempotency_key is null or length(trim(p_idempotency_key)) < 8 then raise exception 'A stable request key is required'; end if;
  -- Serialize funding and access purchase requests using the shared reservation key.
  perform pg_advisory_xact_lock(hashtextextended('activation-reservation:' || p_idempotency_key,0));
  select * into v_row from public.activation_gem_reservations where idempotency_key = p_idempotency_key;
  if found then
    if v_row.user_id is distinct from v_user or v_row.proposal_id is distinct from p_proposal_id
      or v_row.amount_gems is distinct from round(p_amount_gems,2) or v_row.purpose is distinct from 'activation_funding'
      or not exists (select 1 from public.economy_transactions t where t.idempotency_key=p_idempotency_key||':debit' and t.user_id=v_user and t.currency='gems' and t.amount=-round(p_amount_gems,2) and t.transaction_type='spend' and t.source='activation_gem_secured' and t.reference_id=p_proposal_id and t.reference_table='proposals')
      then raise exception 'Request key conflicts with a different activation operation' using errcode='22023'; end if;
    return v_row;
  end if;
  if not exists (select 1 from public.proposals where id = p_proposal_id and lifecycle_state in ('aligned','funding','funded')) then raise exception 'This activation is not accepting Gem funding'; end if;
  perform public.post_economy_transaction(v_user, 'gems', -p_amount_gems, 'spend', 'activation_gem_secured', p_idempotency_key || ':debit', p_proposal_id, 'proposals', 'Secure Gems for activation', jsonb_build_object('usd_equivalent', p_amount_gems));
  insert into public.activation_gem_reservations(proposal_id,user_id,amount_gems,purpose,idempotency_key)
    values(p_proposal_id,v_user,p_amount_gems,'activation_funding',p_idempotency_key) returning * into v_row;
  insert into public.activation_gem_reserves(proposal_id,secured_gems) values(p_proposal_id,p_amount_gems)
    on conflict(proposal_id) do update set secured_gems=public.activation_gem_reserves.secured_gems+excluded.secured_gems,updated_at=now();
  insert into public.activation_funding_events(proposal_id,payer_user_id,amount,currency,event_type,provider,provider_reference,verified_by,metadata)
    values(p_proposal_id,v_user,p_amount_gems,'GEMS','captured','gem_wallet',p_idempotency_key,'ledger',jsonb_build_object('reservation_id',v_row.id,'usd_equivalent',p_amount_gems));
  return v_row;
end $function$;

CREATE OR REPLACE FUNCTION public.purchase_activation_access_with_gems(p_tier_id uuid, p_idempotency_key text)
 RETURNS activation_access_passes
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_tier public.activation_access_tiers%rowtype; v_pass public.activation_access_passes%rowtype; v_res public.activation_gem_reservations%rowtype; v_user uuid:=auth.uid();
begin
  if v_user is null then raise exception 'Sign in to use Gems'; end if;
  if p_idempotency_key is null or length(trim(p_idempotency_key)) = 0 then raise exception 'A stable request key is required'; end if;
  perform pg_advisory_xact_lock(hashtextextended('activation-reservation:' || p_idempotency_key,0));
  select * into v_res from public.activation_gem_reservations where idempotency_key=p_idempotency_key;
  if found then
    if v_res.user_id is distinct from v_user or v_res.purpose is distinct from 'access_purchase' then raise exception 'Request key conflicts with a different activation operation' using errcode='22023'; end if;
    select * into v_pass from public.activation_access_passes where id=v_res.access_pass_id and user_id=v_user and tier_id=p_tier_id;
    if not found or v_pass.proposal_id is distinct from v_res.proposal_id or v_pass.amount_paid is distinct from v_res.amount_gems
      or upper(v_pass.currency) is distinct from 'GEMS' or v_pass.source is distinct from 'purchase'
      or not exists (select 1 from public.economy_transactions t where t.idempotency_key=p_idempotency_key||':debit' and t.user_id=v_user and t.currency='gems' and t.amount=-v_res.amount_gems and t.transaction_type='spend' and t.source='activation_access_purchase' and t.reference_id=p_tier_id and t.reference_table='activation_access_tiers')
      then raise exception 'Request key conflicts with a different activation operation' using errcode='22023'; end if;
    return v_pass;
  end if;
  select * into v_tier from public.activation_access_tiers where id=p_tier_id and status='open' and access_type='paid' for update;
  if not found then raise exception 'This paid access option is not available'; end if;
  if v_tier.capacity is not null and v_tier.issued_count >= v_tier.capacity then raise exception 'This access option is full'; end if;
  if exists(select 1 from public.activation_access_passes where tier_id=p_tier_id and user_id=v_user and status in ('reserved','active','used')) then raise exception 'You already have this access'; end if;
  perform public.post_economy_transaction(v_user,'gems',-v_tier.price,'spend','activation_access_purchase',p_idempotency_key||':debit',v_tier.id,'activation_access_tiers','Purchase Moment access with Gems',jsonb_build_object('usd_equivalent',v_tier.price));
  insert into public.activation_access_passes(tier_id,proposal_id,moment_id,user_id,status,amount_paid,currency,source,activated_at)
    values(v_tier.id,v_tier.proposal_id,v_tier.moment_id,v_user,'active',v_tier.price,'GEMS','purchase',now()) returning * into v_pass;
  insert into public.activation_gem_reservations(proposal_id,user_id,access_pass_id,amount_gems,purpose,idempotency_key)
    values(v_tier.proposal_id,v_user,v_pass.id,v_tier.price,'access_purchase',p_idempotency_key) returning * into v_res;
  insert into public.activation_gem_reserves(proposal_id,secured_gems) values(v_tier.proposal_id,v_tier.price)
    on conflict(proposal_id) do update set secured_gems=public.activation_gem_reserves.secured_gems+excluded.secured_gems,updated_at=now();
  update public.activation_access_tiers set issued_count=issued_count+1,status=case when capacity is not null and issued_count+1>=capacity then 'sold_out' else status end,updated_at=now() where id=v_tier.id;
  return v_pass;
end $function$;

CREATE OR REPLACE FUNCTION public.release_activation_payout_gems(p_allocation_id uuid, p_idempotency_key text)
 RETURNS activation_payout_allocations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_pay public.activation_payout_allocations%rowtype; v_reserve public.activation_gem_reserves%rowtype;
begin
  select * into v_pay from public.activation_payout_allocations where id=p_allocation_id for update;
  if not found then raise exception 'This payout has not been earned'; end if;
  if not public.can_manage_activation(v_pay.proposal_id) then raise exception 'Not authorized'; end if;
  if v_pay.status='paid' then
    if not exists (select 1 from public.economy_transactions t where t.idempotency_key=p_idempotency_key and t.user_id=v_pay.recipient_user_id and t.currency='gems' and t.amount=v_pay.amount and t.transaction_type='earn' and t.source='activation_payout' and t.reference_id=v_pay.id and t.reference_table='activation_payout_allocations') then raise exception 'Request key conflicts with a different activation operation' using errcode='22023'; end if;
    return v_pay;
  end if;
  if v_pay.status<>'earned' then raise exception 'This payout has not been earned'; end if;
  select * into v_reserve from public.activation_gem_reserves where proposal_id=v_pay.proposal_id for update;
  if not found or v_reserve.secured_gems-v_reserve.released_gems-v_reserve.refunded_gems < v_pay.amount then raise exception 'Insufficient secured Gems'; end if;
  perform public.post_economy_transaction(v_pay.recipient_user_id,'gems',v_pay.amount,'earn','activation_payout',p_idempotency_key,v_pay.id,'activation_payout_allocations',v_pay.purpose,jsonb_build_object('usd_equivalent',v_pay.amount));
  update public.activation_gem_reserves set released_gems=released_gems+v_pay.amount,updated_at=now() where proposal_id=v_pay.proposal_id;
  update public.activation_payout_allocations set status='paid',paid_at=now(),currency='GEMS',updated_at=now() where id=v_pay.id returning * into v_pay;
  return v_pay;
end $function$;

CREATE OR REPLACE FUNCTION public.refund_activation_gem_reservation(p_reservation_id uuid, p_idempotency_key text)
 RETURNS activation_gem_reservations
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_row public.activation_gem_reservations%rowtype; v_refund numeric;
begin
  select * into v_row from public.activation_gem_reservations where id=p_reservation_id for update;
  if not found then raise exception 'This Gem reservation is not refundable'; end if;
  if not public.can_manage_activation(v_row.proposal_id) then raise exception 'Not authorized to refund this reservation'; end if;
  if v_row.status='refunded' then
    if v_row.released_gems+v_row.refunded_gems is distinct from v_row.amount_gems or not exists (
      select 1 from public.economy_transactions t where t.idempotency_key=p_idempotency_key
        and t.user_id=v_row.user_id and t.currency='gems' and t.amount>0 and t.amount<=v_row.refunded_gems
        and t.transaction_type='refund' and t.source='activation_gem_refund'
        and t.reference_id=v_row.id and t.reference_table='activation_gem_reservations'
    ) then raise exception 'Request key conflicts with a different activation operation' using errcode='22023'; end if;
    return v_row;
  end if;
  if v_row.status not in ('secured','partially_released','partially_refunded','disputed') then raise exception 'This Gem reservation is not refundable'; end if;
  -- A nominal legacy reservation is not proof that Gems were actually secured.
  -- These are the only two reservation creation paths in the canonical schema.
  if not exists (
    select 1 from public.economy_transactions t
    where t.idempotency_key=v_row.idempotency_key||':debit'
      and t.user_id=v_row.user_id and t.currency='gems' and t.amount=-v_row.amount_gems
      and t.transaction_type='spend' and (
        (v_row.purpose='activation_funding' and t.source='activation_gem_secured'
          and t.reference_id=v_row.proposal_id and t.reference_table='proposals')
        or (v_row.purpose='access_purchase' and t.source='activation_access_purchase'
          and t.reference_table='activation_access_tiers' and exists (
            select 1 from public.activation_access_passes ap
            where ap.id=v_row.access_pass_id and ap.user_id=v_row.user_id
              and ap.proposal_id=v_row.proposal_id and ap.tier_id=t.reference_id
              and ap.amount_paid=v_row.amount_gems and upper(ap.currency)='GEMS' and ap.source='purchase'
          ))
      )
  ) then raise exception 'Reservation funding requires review before refund' using errcode='22023'; end if;
  v_refund:=v_row.amount_gems-v_row.released_gems-v_row.refunded_gems;
  if v_refund<=0 then raise exception 'No Gems remain to refund'; end if;
  perform public.post_economy_transaction(v_row.user_id,'gems',v_refund,'refund','activation_gem_refund',p_idempotency_key,v_row.id,'activation_gem_reservations','Return secured activation Gems',jsonb_build_object('usd_equivalent',v_refund));
  -- The existing wallet-first lock order is preserved. A missing or insufficient
  -- reserve fails the transaction, rolling back the credit as well.
  update public.activation_gem_reserves set refunded_gems=refunded_gems+v_refund,updated_at=now()
    where proposal_id=v_row.proposal_id and secured_gems-released_gems-refunded_gems >= v_refund;
  if not found then raise exception 'Insufficient secured Gems'; end if;
  update public.activation_gem_reservations set refunded_gems=refunded_gems+v_refund,status='refunded',updated_at=now() where id=v_row.id returning * into v_row;
  if v_row.access_pass_id is not null then update public.activation_access_passes set status='refunded',cancelled_at=now() where id=v_row.access_pass_id; end if;
  return v_row;
end $function$;
