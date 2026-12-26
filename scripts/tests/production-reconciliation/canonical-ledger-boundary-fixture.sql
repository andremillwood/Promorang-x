-- Isolated schema reconstructed from canonical source and live catalog, no actual data.
CREATE ROLE anon;
CREATE ROLE authenticated;
CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('qa.actor',true),'')::uuid $$;
CREATE TABLE public.users(id uuid primary key);
create table if not exists public.economy_wallets (
  user_id uuid primary key references public.users(id) on delete cascade,
  points numeric(18,2) not null default 0 check (points >= 0),
  promokeys numeric(18,2) not null default 0 check (promokeys >= 0),
  gems numeric(18,2) not null default 0 check (gems >= 0),
  gold numeric(18,2) not null default 0 check (gold >= 0),
  usd numeric(18,2) not null default 0 check (usd >= 0),
  master_key_unlocked boolean not null default false,
  master_key_expires_at timestamptz,
  daily_promokey_conversions integer not null default 0,
  conversion_day date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.economy_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  currency text not null check (currency in ('points','promokeys','gems','gold','usd')),
  amount numeric(18,2) not null check (amount <> 0),
  balance_after numeric(18,2) not null check (balance_after >= 0),
  transaction_type text not null check (transaction_type in (
    'earn','spend','refund','conversion_debit','conversion_credit',
    'referral_commission','admin_adjustment','migration','reversal'
  )),
  source text not null,
  reference_id uuid,
  reference_table text,
  idempotency_key text not null unique,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_economy_transactions_user_created
  on public.economy_transactions(user_id, created_at desc);
create index if not exists idx_economy_transactions_reference
  on public.economy_transactions(reference_table, reference_id);

CREATE OR REPLACE FUNCTION public.convert_points_to_promokeys(p_user_id uuid, p_quantity integer, p_idempotency_key text)
 RETURNS economy_wallets
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_wallet public.economy_wallets%rowtype;
  v_cost numeric := p_quantity * 500;
begin
  if p_quantity <= 0 then raise exception 'Quantity must be positive'; end if;
  insert into public.economy_wallets(user_id) values(p_user_id) on conflict do nothing;
  select * into v_wallet from public.economy_wallets where user_id=p_user_id for update;

  if v_wallet.conversion_day <> current_date then
    update public.economy_wallets set conversion_day=current_date, daily_promokey_conversions=0
      where user_id=p_user_id returning * into v_wallet;
  end if;
  if v_wallet.daily_promokey_conversions + p_quantity > 3 then
    raise exception 'Daily PromoKey conversion limit reached';
  end if;

  perform public.post_economy_transaction(
    p_user_id,'points',-v_cost,'conversion_debit','points_to_promokeys',
    p_idempotency_key || ':points',null,null,'Convert points to PromoKeys',
    jsonb_build_object('quantity',p_quantity,'rate',500)
  );
  perform public.post_economy_transaction(
    p_user_id,'promokeys',p_quantity,'conversion_credit','points_to_promokeys',
    p_idempotency_key || ':promokeys',null,null,'Convert points to PromoKeys',
    jsonb_build_object('quantity',p_quantity,'rate',500)
  );
  update public.economy_wallets
    set daily_promokey_conversions=daily_promokey_conversions+p_quantity, updated_at=now()
    where user_id=p_user_id returning * into v_wallet;
  return v_wallet;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.create_economy_wallet()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into public.economy_wallets(user_id) values (new.id) on conflict do nothing;
  return new;
end;
$function$
;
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
  if found then return v_existing; end if;

  insert into public.economy_wallets(user_id) values (p_user_id) on conflict do nothing;
  select * into v_wallet from public.economy_wallets where user_id = p_user_id for update;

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
  return v_tx;
exception when unique_violation then
  select * into v_existing from public.economy_transactions
    where idempotency_key = p_idempotency_key;
  return v_existing;
end;
$function$
;
CREATE TRIGGER trg_create_economy_wallet AFTER INSERT ON public.users FOR EACH ROW EXECUTE FUNCTION public.create_economy_wallet();
ALTER TABLE public.economy_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.economy_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own economy wallet" ON public.economy_wallets FOR SELECT USING (auth.uid()=user_id);
CREATE POLICY "Users read own economy transactions" ON public.economy_transactions FOR SELECT USING (auth.uid()=user_id);
CREATE VIEW public.economy_reconciliation AS  SELECT w.user_id,
    c.currency,
    c.wallet_balance,
    COALESCE(sum(t.amount), 0::numeric) AS ledger_balance,
    c.wallet_balance - COALESCE(sum(t.amount), 0::numeric) AS difference
   FROM economy_wallets w
     CROSS JOIN LATERAL ( VALUES ('points'::text,w.points), ('promokeys'::text,w.promokeys), ('gems'::text,w.gems), ('gold'::text,w.gold), ('usd'::text,w.usd)) c(currency, wallet_balance)
     LEFT JOIN economy_transactions t ON t.user_id = w.user_id AND t.currency = c.currency
  GROUP BY w.user_id, c.currency, c.wallet_balance;
GRANT ALL ON public.economy_wallets,public.economy_transactions,public.economy_reconciliation TO anon,authenticated,service_role;
REVOKE EXECUTE ON FUNCTION public.post_economy_transaction(uuid,text,numeric,text,text,text,uuid,text,text,jsonb),public.convert_points_to_promokeys(uuid,integer,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.post_economy_transaction(uuid,text,numeric,text,text,text,uuid,text,text,jsonb),public.convert_points_to_promokeys(uuid,integer,text) TO anon,authenticated,service_role;
-- Representative synthetic owner-bound wrapper, not a production routine or new API.
CREATE FUNCTION public.qa_owned_wrapper(p_key text) RETURNS public.economy_transactions
LANGUAGE sql SECURITY DEFINER SET search_path='' AS $$
 SELECT public.post_economy_transaction(auth.uid(),'points',10,'earn','qa_fixture',p_key)
$$;
REVOKE EXECUTE ON FUNCTION public.qa_owned_wrapper(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.qa_owned_wrapper(text) TO authenticated,service_role;
