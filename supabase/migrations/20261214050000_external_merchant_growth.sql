-- Outbound research is private and separate from inbound CRM consent.
create schema merchant_growth;
revoke all on schema merchant_growth from public, anon, authenticated;
create table merchant_growth.prospects(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(trim(name)) between 2 and 60),
 city text not null check(city in ('Kingston','Mandeville','Falmouth')),
 sector text not null check(length(sector) between 2 and 70),
 cat text not null, addr text not null, phone text not null unique check(phone ~ '^\+1(876|658)[0-9]{7}$'),
 url text not null check(url like 'https://%'), contact text not null, priority int not null default 2 check(priority in (1,2)),
 goal text not null, perk text not null check(length(trim(perk)) between 1 and 36),
 terms text not null check(length(trim(terms)) between 1 and 56),
 stage text default 'research' not null check(stage in ('research','qualified','contacted','invited','requested','approved','accepted','lost','suppressed')),
 assigned uuid references auth.users, due timestamptz default now(), created_at timestamptz default now(),
 email text, expires timestamptz, claimant uuid references auth.users, evidence text,
 org uuid unique references public.organizations, source_lead uuid unique references public.crm_leads,
 referred_by uuid references merchant_growth.prospects, check(referred_by<>id),
 check(lower(regexp_replace(name,'[^a-zA-Z0-9]','','g')) !~ '^(munchies|promorang|flashcreate|iluvhiphop|ilovehiphop|aurapuff|mieles|nexdrive|nexpulse|nexride|parcelsjm|sunsetauras|clearsound|starmill|simpleleisure|nexgen)')
);
create unique index external_name on merchant_growth.prospects(lower(regexp_replace(name,'[^a-zA-Z0-9]','','g')));
create table merchant_growth.history(
 id bigint generated always as identity primary key, prospect uuid references merchant_growth.prospects not null,
 actor uuid default auth.uid(), action text not null, note text, happened timestamptz default now(),
 amount numeric(12,2) check(amount>0), receipt text unique
);
create index growth_timeline on merchant_growth.history(prospect,happened desc);
create table merchant_growth.tasks(
 prospect uuid primary key references merchant_growth.prospects, task text not null,
 due timestamptz not null, updated timestamptz default now()
);
alter table merchant_growth.prospects enable row level security;
alter table merchant_growth.history enable row level security;
alter table merchant_growth.tasks enable row level security;
create function merchant_growth.operator() returns boolean language sql stable set search_path='' as $$
 select exists(select from public.user_roles where user_id=auth.uid() and revoked_at is null and role::text in ('admin','master_admin'))
$$;

-- Only reviewed external organizations contribute. Never expose participant IDs to operators.
create view merchant_growth.outcomes as
with campaigns as (
 select p.id prospect,o.id offer,o.status,o.starts_at,o.ends_at,o.title,o.quantity_total,o.quantity_reserved,o.quantity_redeemed
 from merchant_growth.prospects p join public.offers o on o.organization_id=p.org and o.owner_user_id=p.claimant
 where o.metadata ? 'promocard_design' and not (o.metadata ? 'test') and o.title !~* '(^| )(qa|test|internal|demo)( |$)'
), launches as (
 select prospect,count(*) filter(where status='draft') drafts,count(*) filter(where status in ('active','paused','ended')) launches,
 count(*) filter(where status='active' and starts_at<=now() and ends_at>now() and quantity_total>quantity_reserved+quantity_redeemed) live,
 max(ends_at) filter(where status='active') closing,
 jsonb_agg(jsonb_build_object('id',offer,'title',title,'status',status,'end',ends_at,'redeemed',quantity_redeemed,'reserved',quantity_reserved) order by starts_at desc) campaigns
 from campaigns group by prospect
), participation as (
 select c.prospect,i.user_id,count(*) claims,count(distinct i.offer_id) filter(where i.status='redeemed') uses,max(i.redeemed_at) last_used
 from campaigns c join public.offer_issuances i on c.offer=i.offer_id
 join merchant_growth.prospects p on p.id=c.prospect
 where i.user_id<>p.claimant and i.status in ('issued','claimed','redeemed','expired','fulfillment_pending')
 group by c.prospect,i.user_id
), results as (
 select prospect,sum(claims) claims,sum(uses) redeemed,count(*) filter(where uses>1) repeaters,max(last_used) last_used
 from participation group by prospect
), sources as (
 select prospect,coalesce(nullif(left(i.metadata->>'growth_source',48),''),'direct') channel,count(*) claims,count(*) filter(where i.status='redeemed') redeemed
 from campaigns c join public.offer_issuances i on c.offer=i.offer_id join merchant_growth.prospects p on p.id=c.prospect
 where i.user_id<>p.claimant and i.status in ('issued','claimed','redeemed','expired','fulfillment_pending') group by 1,2
), sales as (
 select prospect,sum(amount) paid,max(happened) filter(where amount is not null) paid_at,max(happened) filter(where action='review') reviewed,
 max(happened) filter(where action='contact') contacted from merchant_growth.history group by 1
)
select p.id,coalesce(l.drafts,0) drafts,coalesce(l.launches,0) launches,coalesce(l.live,0) live,l.closing,l.campaigns,
 coalesce(r.claims,0) claims,coalesce(r.redeemed,0) redeemed,coalesce(r.repeaters,0) repeaters,r.last_used,
 coalesce(s.paid,0) paid,s.paid_at,s.reviewed,s.contacted,
 (select jsonb_agg(to_jsonb(x)-'prospect') from sources x where x.prospect=p.id) channels
from merchant_growth.prospects p left join launches l on p.id=l.prospect left join results r on p.id=r.prospect left join sales s on p.id=s.prospect;

create function merchant_growth.refresh_queue() returns void language plpgsql security definer set search_path='' as $$
begin
 delete from merchant_growth.tasks t using merchant_growth.prospects p where t.prospect=p.id and p.stage in ('lost','suppressed');
 insert into merchant_growth.tasks(prospect,task,due)
 select p.id,case
 when p.stage='research' then 'Verify listing and fit'
 when p.stage='qualified' then 'Request permission'
 when p.stage='contacted' then 'Follow up'
 when p.stage='invited' and p.expires<=now() then 'Reconfirm invitation'
 when p.stage='invited' then 'Check invitation'
 when p.stage='requested' then 'Review ownership'
 when p.stage='approved' then 'Confirm pilot terms'
 when o.paid_at is not null and o.paid_at<=now()-interval '23 days' then 'Review renewal'
 when o.launches=0 and o.drafts=0 then 'Help create first draft'
 when o.launches=0 then 'Check activation'
 when o.live=0 then 'Plan next campaign'
 when o.closing<=now()+interval '48 hours' then 'Review before close'
 when o.claims=0 then 'Review distribution'
 when o.redeemed=0 then 'Check redemption friction'
 when o.paid=0 and o.reviewed is not null then 'Discuss paid plan'
 when o.repeaters>0 then 'Review repeat visits'
 else 'Review results' end,
 case when p.stage='accepted' and o.live>0 then least(p.due,o.closing-interval '1 day')
 when p.stage='invited' then least(p.due,p.expires) else p.due end
 from merchant_growth.prospects p join merchant_growth.outcomes o using(id) where p.stage not in ('lost','suppressed')
 on conflict(prospect) do update set task=excluded.task,due=excluded.due,updated=now()
 where (tasks.task,tasks.due) is distinct from (excluded.task,excluded.due);
end $$;
revoke all on function merchant_growth.refresh_queue() from public,anon,authenticated;

create function public.external_pipeline() returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not merchant_growth.operator() then raise exception 'Operator access required'; end if;
 perform merchant_growth.refresh_queue();
 return coalesce((select jsonb_agg(to_jsonb(p)||to_jsonb(o)||jsonb_build_object('task',t.task,'next_at',t.due,'mine',p.assigned=auth.uid(),
 'referrals',(select count(*) from merchant_growth.prospects x where x.referred_by=p.id),
 'venues',(select jsonb_agg(jsonb_build_object('id',v.id,'name',v.venue_name,'city',v.city)) from public.venues v where lower(v.venue_name)=lower(p.name) or right(regexp_replace(v.phone,'[^0-9]','','g'),10)=right(p.phone,10)),
 'timeline',(select jsonb_agg(to_jsonb(h) order by h.id desc) from merchant_growth.history h where h.prospect=p.id)) order by p.priority,t.due,p.name)
 from merchant_growth.prospects p join merchant_growth.outcomes o using(id) left join merchant_growth.tasks t on t.prospect=p.id),'[]'::jsonb);
end $$;
create function public.external_action(p_id uuid,p_action text,p_data jsonb default '{}') returns uuid
language plpgsql security definer set search_path='' as $$
declare
 a uuid:=auth.uid(); p merchant_growth.prospects; n text:=nullif(trim(p_data->>'note'),''); target text:=lower(trim(p_data->>'email'));
 owner_email text; account uuid; shop uuid; slug_ text; ref uuid; amt numeric; receipt_ text;
begin
 if not merchant_growth.operator() then raise exception 'Operator access required'; end if;
 if length(n)>1600 then raise exception 'Note too long'; end if;
 if p_action='add' then
   if nullif(trim(p_data->>'addr'),'') is null or nullif(trim(p_data->>'goal'),'') is null then raise exception 'Address and objective required'; end if;
   ref:=nullif(p_data->>'referrer','')::uuid;
   if ref is not null and not exists(select 1 from merchant_growth.prospects where id=ref and stage='accepted') then raise exception 'Select an active partner'; end if;
   insert into merchant_growth.prospects(name,city,sector,cat,addr,phone,url,contact,goal,perk,terms,assigned,referred_by,source_lead)
   values(trim(p_data->>'name'),p_data->>'city',p_data->>'sector',p_data->>'sector',p_data->>'addr',p_data->>'phone',p_data->>'url','business manager',p_data->>'goal',p_data->>'perk',p_data->>'terms',a,ref,nullif(p_data->>'lead','')::uuid) returning id into p_id;
 end if;
 select * into strict p from merchant_growth.prospects where id=p_id for update;
 if p.stage='suppressed' then raise exception 'Do not contact'; end if;
 if p_action not in ('add','assign','proposal') and n is null then raise exception 'Record the evidence or next step'; end if;
 case
 when p_action in ('add','assign') then p.assigned:=a;
 when p_action='qualify' and p.stage in ('research','lost') then p.stage:='qualified';p.assigned:=a;
 when p_action='proposal' and p.stage in ('research','qualified','contacted') then
   p.perk:=nullif(trim(p_data->>'perk'),'');p.terms:=nullif(trim(p_data->>'terms'),'');p.goal:=nullif(trim(p_data->>'goal'),'');
   p.phone:=coalesce(nullif(trim(p_data->>'phone'),''),p.phone);
 when p_action='contact' and p.stage in ('qualified','contacted') then p.stage:='contacted';p.due:=now()+interval '3 days';
 when p_action='invite' and p.stage in ('contacted','invited') then
   if target is null or target !~ '^[^ @]+@[^ @]+[.][^ @]+$' or length(target)>254 then raise exception 'Owner email required'; end if;
   p.email:=target;p.stage:='invited';p.expires:=now()+interval '7 days';p.due:=now()+interval '2 days';
 when p_action='reject' and p.stage in ('invited','requested') then
   p.stage:='contacted';p.claimant:=null;p.email:=null;p.evidence:=null;p.expires:=null;p.due:=now();
 when p_action='approve' and p.stage='requested' then
   select lower(email) into owner_email from auth.users where id=p.claimant and email_confirmed_at is not null and deleted_at is null and (banned_until is null or banned_until<now());
   if owner_email is null or owner_email<>p.email or p.claimant=a or length(n)<12 or p.expires<=now()
      or exists(select from public.user_roles where user_id=p.claimant and role::text in ('admin','master_admin') and revoked_at is null)
      or exists(select from public.user_roles where user_id=p.claimant and role::text='merchant' and revoked_at is not null)
   then raise exception 'Verify independent owner, current invite and review evidence'; end if;
   if exists(select from public.organizations where lower(name)=lower(p.name)) or exists(select from public.merchant_accounts where lower(name)=lower(p.name)) then raise exception 'Business already exists. Reconcile ownership first.'; end if;
   perform 1 from public.users where id=p.claimant for update;
   if not found then raise exception 'Complete the owner profile first'; end if;
   slug_:='partner-'||p.id::text;
   insert into public.organizations(name,slug,type,owner_id,created_by,currency,industry,claim_status,ownership_claimed_at)
   values(p.name,slug_,'merchant',p.claimant,a,'JMD',p.sector,'claimed',now()) returning id into p.org;
   insert into public.organization_members(organization_id,user_id,role) values(p.org,p.claimant,'owner');
   insert into public.merchant_accounts(name,slug,owner_id) values(p.name,slug_,p.claimant) returning id into account;
   insert into public.merchant_team_members(merchant_account_id,user_id,role,accepted_at) values(account,p.claimant,'owner',now());
   if not exists(select from public.merchant_stores where user_id=p.claimant) then
    insert into public.merchant_stores(user_id,store_name,store_slug,business_type,merchant_account_id,metadata)
    values(p.claimant,p.name,slug_,p.sector,account,jsonb_build_object('organization_id',p.org)) returning id into shop;
    update public.users set has_store=true,store_id=shop where id=p.claimant and store_id is null;
   end if;
   p.stage:='approved';p.due:=now()+interval '2 days';
 when p_action='review' and p.stage='accepted' then p.due:=now()+interval '7 days';
 when p_action in ('payment','renew') and p.stage='accepted' then
   if p_action='renew' and not exists(select from merchant_growth.history where prospect=p.id and action='payment') then raise exception 'Record the first payment before renewal'; end if;
   amt:=(p_data->>'amount')::numeric;receipt_:=lower(trim(p_data->>'receipt'));
   if amt is null or amt<=0 or amt>99999999 or amt<>round(amt,2) or coalesce(length(receipt_),0)<4 then raise exception 'Amount and unique receipt reference required'; end if;
   p.due:=now()+interval '23 days';
 when p_action='followup' and p.stage<>'lost' then p.due:=(p_data->>'due')::timestamptz;
   if p.due is null or not isfinite(p.due) or p.due<=now() then raise exception 'Choose a future date'; end if;
 when p_action='lost' and p.org is null then p.stage:='lost';p.email:=null;p.claimant:=null;p.evidence:=null;p.expires:=null;
 when p_action='suppress' then p.stage:='suppressed';p.email:=null;p.evidence:=null;p.expires:=null;
 else raise exception 'Action unavailable at this stage';
 end case;
 update merchant_growth.prospects set stage=p.stage,assigned=p.assigned,due=p.due,email=p.email,expires=p.expires,claimant=p.claimant,evidence=p.evidence,org=p.org,perk=p.perk,terms=p.terms,goal=p.goal,phone=p.phone where id=p.id;
 insert into merchant_growth.history(prospect,action,note,amount,receipt) values(p.id,p_action,n,amt,receipt_);
 return p.id;
end $$;

-- An invitation URL identifies the record only. A confirmed matching account is required.
create function public.external_partner(p_id uuid,p_action text default 'read',p_note text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 a uuid:=auth.uid(); p merchant_growth.prospects; result jsonb;
begin
 select x.* into p from merchant_growth.prospects x join auth.users u on u.id=a and u.email_confirmed_at is not null and u.deleted_at is null
 where x.id=p_id and ((x.stage in ('invited','requested') and x.email=lower(u.email) and x.expires>now() and (x.claimant is null or x.claimant=a))
 or (x.stage in ('approved','accepted') and x.claimant=a and exists(select from public.organization_members m where m.organization_id=x.org and m.user_id=a and m.role='owner'))) for update of x;
 if not found then raise exception 'Use the confirmed invitation email or request a new invitation.'; end if;
 if p_action='request' and p.stage='invited' and length(trim(p_note)) between 12 and 800 then
   p.stage:='requested';p.claimant:=a;p.evidence:=trim(p_note);
 elsif p_action='accept' and p.stage='approved' then p.stage:='accepted';
 elsif p_action='decline' and p.stage in ('invited','requested') then p.stage:='suppressed';p.email:=null;p.evidence:=null;
 elsif p_action<>'read' then raise exception 'Refresh the proposal and check the requested action'; end if;
 if p_action<>'read' then
   update merchant_growth.prospects set stage=p.stage,claimant=p.claimant,evidence=p.evidence,email=p.email,due=now() where id=p.id;
   insert into merchant_growth.history(prospect,action,note) values(p.id,p_action,p.evidence);
 end if;
 select jsonb_build_object('name',p.name,'city',p.city,'sector',p.sector,'perk',p.perk,'terms',p.terms,'goal',p.goal,'stage',p.stage,'org',p.org,'id',p.id,'outcomes',to_jsonb(o)-'paid'-'paid_at'-'contacted'-'reviewed') into result from merchant_growth.outcomes o where o.id=p.id;
 return result;
end $$;
create function public.external_memberships() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'name',p.name,'stage',p.stage,'org',p.org,'city',p.city)),'[]'::jsonb)
 from merchant_growth.prospects p where p.claimant=auth.uid() and p.stage in ('approved','accepted')
$$;
create function merchant_growth.guard_launch() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.status='active' and exists(select from merchant_growth.prospects p where p.org=new.organization_id and (p.claimant is distinct from new.owner_user_id or not exists(select from merchant_growth.history h where h.prospect=p.id and h.action='accept' and h.actor=p.claimant)))
 then raise exception 'The reviewed owner must accept the pilot before launch'; end if;
 return new;
end $$;
create trigger external_offer_approval before insert or update of status,organization_id,owner_user_id on public.offers for each row when (new.organization_id is not null) execute function merchant_growth.guard_launch();
revoke all on function public.external_pipeline(),public.external_action(uuid,text,jsonb),public.external_partner(uuid,text,text),public.external_memberships() from public,anon;
grant execute on function public.external_pipeline(),public.external_action(uuid,text,jsonb),public.external_partner(uuid,text,text),public.external_memberships() to authenticated;
select cron.schedule('external-merchant-queue','17 * * * *','select merchant_growth.refresh_queue()');
