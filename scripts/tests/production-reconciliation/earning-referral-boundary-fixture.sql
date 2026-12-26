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
-- Keep the canonical ledger's existing owner-read policy and server write path.
REVOKE ALL PRIVILEGES ON TABLE public.economy_wallets, public.economy_transactions
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.economy_wallets, public.economy_transactions TO authenticated;

-- Reconciliation is an internal operations view, not a customer balance API.
REVOKE ALL PRIVILEGES ON TABLE public.economy_reconciliation
  FROM PUBLIC, anon, authenticated;

-- Restore the original service-only primitive contract; no routine logic or rates change.
REVOKE ALL PRIVILEGES ON FUNCTION public.post_economy_transaction(uuid,text,numeric,text,text,text,uuid,text,text,jsonb),
  public.convert_points_to_promokeys(uuid,integer,text)
  FROM PUBLIC, anon, authenticated;


-- Additional isolated copies of the earning/referral contracts.
ALTER TABLE public.users ADD referral_earnings_usd numeric NOT NULL DEFAULT 0, ADD referral_earnings_gems numeric NOT NULL DEFAULT 0, ADD referral_earnings_points numeric NOT NULL DEFAULT 0;
CREATE TABLE public.user_referrals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),referrer_id uuid NOT NULL REFERENCES public.users(id),referred_id uuid NOT NULL UNIQUE REFERENCES public.users(id),referral_code text NOT NULL,status text NOT NULL DEFAULT 'pending',activated_at timestamptz,total_earnings_generated numeric NOT NULL DEFAULT 0,total_commission_paid numeric NOT NULL DEFAULT 0,total_gems_earned numeric NOT NULL DEFAULT 0,total_points_earned numeric NOT NULL DEFAULT 0,last_earning_at timestamptz,updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.referral_commissions (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),referral_id uuid NOT NULL REFERENCES public.user_referrals(id),referrer_id uuid NOT NULL REFERENCES public.users(id),referred_user_id uuid NOT NULL REFERENCES public.users(id),earning_type text NOT NULL,earning_amount numeric NOT NULL,earning_currency text NOT NULL DEFAULT 'usd',commission_rate numeric NOT NULL DEFAULT 0.05,commission_amount numeric NOT NULL,commission_currency text NOT NULL DEFAULT 'gems',status text NOT NULL DEFAULT 'pending',processed_at timestamptz,paid_at timestamptz,source_transaction_id uuid,source_table text,metadata jsonb DEFAULT '{}'::jsonb,created_at timestamptz DEFAULT now(),updated_at timestamptz DEFAULT now()
);
CREATE UNIQUE INDEX uq_referral_commission_source ON public.referral_commissions(referrer_id,referred_user_id,earning_type,source_table,source_transaction_id) WHERE source_transaction_id IS NOT NULL AND status <> 'reversed';
CREATE TABLE public.user_earning_credits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid NOT NULL REFERENCES public.users(id),earning_type text NOT NULL,amount numeric NOT NULL,currency text NOT NULL,source_table text NOT NULL,source_transaction_id uuid NOT NULL,metadata jsonb NOT NULL DEFAULT '{}'::jsonb,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(user_id,earning_type,source_table,source_transaction_id)
);
CREATE OR REPLACE FUNCTION public.award_direct_referral_commission(p_referred_user_id uuid, p_earning_type text, p_earning_amount numeric, p_earning_currency text, p_source_transaction_id uuid DEFAULT NULL::uuid, p_source_table text DEFAULT NULL::text, p_metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS SETOF referral_commissions
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_referral public.user_referrals%rowtype;
  v_commission public.referral_commissions%rowtype;
  v_amount numeric(14,2);
begin
  if p_earning_amount <= 0 then return; end if;
  if p_earning_currency not in ('usd', 'gems', 'points') then return; end if;

  select * into v_referral
  from public.user_referrals
  where referred_id = p_referred_user_id
    and status in ('pending', 'active')
  limit 1;

  if not found then return; end if;
  v_amount := round(p_earning_amount * 0.05, 2);
  if v_amount <= 0 then return; end if;

  insert into public.referral_commissions (
    referral_id, referrer_id, referred_user_id, earning_type,
    earning_amount, earning_currency, commission_rate, commission_amount,
    commission_currency, status, source_transaction_id, source_table,
    metadata, processed_at, paid_at
  ) values (
    v_referral.id, v_referral.referrer_id, p_referred_user_id, p_earning_type,
    p_earning_amount, p_earning_currency, 0.05, v_amount,
    p_earning_currency, 'paid', p_source_transaction_id, p_source_table,
    coalesce(p_metadata, '{}'::jsonb), now(), now()
  )
  on conflict (referrer_id, referred_user_id, earning_type, source_table, source_transaction_id)
    where source_transaction_id is not null and status <> 'reversed'
  do nothing
  returning * into v_commission;

  if not found then return; end if;

  perform public.post_economy_transaction(
    v_referral.referrer_id,
    p_earning_currency,
    v_amount,
    'referral_commission',
    'direct_referral',
    'referral:' || v_commission.id::text,
    v_commission.id,
    'referral_commissions',
    '5% direct referral earning',
    jsonb_build_object(
      'referred_user_id', p_referred_user_id,
      'earning_type', p_earning_type,
      'source_transaction_id', p_source_transaction_id
    )
  );

  return next v_commission;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.credit_user_earning(p_user_id uuid, p_earning_type text, p_amount numeric, p_currency text, p_source_table text, p_source_transaction_id uuid, p_metadata jsonb DEFAULT '{}'::jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_inserted uuid;
begin
  if p_amount <= 0 or p_currency not in ('usd', 'gems', 'points') then
    raise exception 'Invalid earning';
  end if;

  insert into public.user_earning_credits (
    user_id, earning_type, amount, currency, source_table,
    source_transaction_id, metadata
  ) values (
    p_user_id, p_earning_type, round(p_amount, 2), p_currency, p_source_table,
    p_source_transaction_id, coalesce(p_metadata, '{}'::jsonb)
  )
  on conflict do nothing
  returning id into v_inserted;

  if v_inserted is null then return false; end if;

  perform public.post_economy_transaction(
    p_user_id,
    p_currency,
    round(p_amount, 2),
    'earn',
    p_earning_type,
    'earning:' || v_inserted::text,
    p_source_transaction_id,
    p_source_table,
    p_earning_type,
    p_metadata
  );
  return true;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.award_referral_from_economy_transaction()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.transaction_type = 'earn'
     and new.amount > 0
     and new.currency in ('points', 'gems', 'usd') then
    perform public.award_direct_referral_commission(
      new.user_id,
      new.source,
      new.amount,
      new.currency,
      new.id,
      'economy_transactions',
      new.metadata || jsonb_build_object(
        'origin_reference_id', new.reference_id,
        'origin_reference_table', new.reference_table,
        'origin_idempotency_key', new.idempotency_key
      )
    );

    -- A referred member becomes qualified once their canonical wallet reaches
    -- the existing 100-point activation threshold. This is ledger-driven, so it
    -- also works for earning paths that do not call the legacy JS tracker.
    update public.user_referrals r
    set status = 'active',
        activated_at = coalesce(r.activated_at, now())
    where r.referred_id = new.user_id
      and r.status = 'pending'
      and exists (
        select 1 from public.economy_wallets w
        where w.user_id = new.user_id and w.points >= 100
      );
  end if;
  return new;
end;
$function$
;
CREATE OR REPLACE FUNCTION public.update_commission_totals()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  if tg_op = 'INSERT' or (tg_op = 'UPDATE' and old.status != new.status and new.status = 'paid') then
    -- Update referral record
    update public.user_referrals
    set total_commission_paid = total_commission_paid + new.commission_amount,
        total_gems_earned = total_gems_earned + case when new.commission_currency = 'gems' then new.commission_amount::integer else 0 end,
        total_points_earned = total_points_earned + case when new.commission_currency = 'points' then new.commission_amount::integer else 0 end,
        last_earning_at = new.paid_at,
        updated_at = timezone('utc', now())
    where id = new.referral_id;

    -- Update user's earnings
    update public.users
    set referral_earnings_usd = referral_earnings_usd + case when new.commission_currency = 'usd' then new.commission_amount else 0 end,
        referral_earnings_gems = referral_earnings_gems + case when new.commission_currency = 'gems' then new.commission_amount::integer else 0 end,
        referral_earnings_points = referral_earnings_points + case when new.commission_currency = 'points' then new.commission_amount::integer else 0 end
    where id = new.referrer_id;
  end if;
  return new;
end;
$function$
;
CREATE TRIGGER trg_award_referral_from_economy_transaction AFTER INSERT ON public.economy_transactions FOR EACH ROW EXECUTE FUNCTION public.award_referral_from_economy_transaction();
CREATE TRIGGER trg_update_commission_totals AFTER INSERT OR UPDATE ON public.referral_commissions FOR EACH ROW WHEN (new.status='paid') EXECUTE FUNCTION public.update_commission_totals();
REVOKE EXECUTE ON FUNCTION public.credit_user_earning(uuid,text,numeric,text,text,uuid,jsonb),public.award_direct_referral_commission(uuid,text,numeric,text,uuid,text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.credit_user_earning(uuid,text,numeric,text,text,uuid,jsonb),public.award_direct_referral_commission(uuid,text,numeric,text,uuid,text,jsonb) TO anon,authenticated,service_role;
