-- Keep the existing offers API, wallet, and atomic issuance ledger.
create or replace function public.guard_promocard_offer()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  design jsonb := new.metadata->'promocard_design';
begin
  if tg_op='UPDATE' and old.metadata ? 'promocard_design' then
    if design is null or old.owner_user_id is distinct from new.owner_user_id
       or old.organization_id is distinct from new.organization_id then
      raise exception 'Cannot transfer this PromoCard offer';
    end if;
    if old.status <> 'draft' and (new.status='draft' or
       (old.title,old.terms,old.metadata,old.quantity_total,old.ends_at,old.description)
       is distinct from (new.title,new.terms,new.metadata,new.quantity_total,new.ends_at,new.description)) then
      raise exception 'Create a new offer to change issued terms';
    end if;
    if old.status = new.status and old.status <> 'draft' and
       (old.fulfillment_type,old.reward_type,old.per_user_limit,old.claim_expires_days)
       is not distinct from (new.fulfillment_type,new.reward_type,new.per_user_limit,new.claim_expires_days)
       then return new; end if;
  elsif design is null then return new;
  elsif tg_op <> 'INSERT' or new.status <> 'draft' then
    raise exception 'Save a new PromoCard draft first';
  end if;
  if not coalesce(jsonb_typeof(design->'merchant')='string' and
    length(trim(design->>'merchant')) between 1 and 60 and
    design->>'finish' in ('Forest','Obsidian','Indigo') and
    length(trim(new.title)) between 1 and 36 and length(trim(new.terms)) between 1 and 56 and
    new.quantity_total between 1 and 10000 and new.per_user_limit=1 and
    new.ends_at is not null and new.reward_type='product' and
    new.fulfillment_type='merchant_validation' and new.claim_expires_days=30, false) then
    raise exception 'Check merchant, offer, terms, finish, quantity and closing date';
  end if;
  if new.status in ('draft','active') then
    if new.ends_at <= now() then raise exception 'Choose a future closing date'; end if;
    if not exists(select 1 from public.user_roles r where r.user_id=new.owner_user_id
       and r.revoked_at is null and r.role::text in ('merchant','brand','host','admin','master_admin')) then
      raise exception 'A merchant, brand or host account is required';
    end if;
    if new.organization_id is not null and not exists (
       select 1 from public.organization_members m join public.organizations o on o.id=m.organization_id
       where m.user_id=new.owner_user_id and o.id=new.organization_id and o.status='active'
       and m.role in ('owner','manager') and o.name=design->>'merchant') then
      raise exception 'Select a business you manage';
    end if;
    if new.status='active' and not exists(select 1 from public.offer_distributions d
      where d.offer_id=new.id and d.channel='direct' and d.is_active) then
      raise exception 'Direct claims must be enabled';
    end if;
  end if;
  return new;
end $$;
revoke all on function public.guard_promocard_offer() from public, anon, authenticated;
create trigger guard_promocard_offer before insert or update on public.offers
for each row execute function public.guard_promocard_offer();
