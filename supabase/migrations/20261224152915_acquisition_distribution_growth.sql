begin;
-- Unlisted by default. No automatic payment, marketing or cross-organization access.
alter table acquisition.offers add column listed boolean not null default false,
 add column moment_id uuid references public.moments(id) on delete set null;
create index offer_deadlines on acquisition.offers(ends) where listed and not closed;
create table acquisition.distribution_links(
 id uuid primary key default gen_random_uuid(),
 offer uuid not null references acquisition.offers,
 partner uuid not null, label text not null check(length(trim(label)) between 2 and 40),
 rate integer check(rate between 0 and 1000000), approved_by uuid, disabled boolean default false not null,
 unique(offer,partner)
);
alter table acquisition.requests add column distribution_link_id uuid references acquisition.distribution_links;
create index request_distribution_links on acquisition.requests(distribution_link_id);
create table acquisition.follows(
 customer uuid, org uuid references public.organizations, created_at timestamptz default now(),
 primary key(customer,org)
);
create table acquisition.credits(
 request_id uuid primary key references acquisition.requests,
 amount integer not null check(amount>=0), reviewed_by uuid not null,
 reviewed_at timestamptz default now()
);
revoke all on acquisition.distribution_links,acquisition.follows,acquisition.credits from public,anon,authenticated;
create table acquisition.proposals(
 id uuid primary key default gen_random_uuid(),
 offer uuid not null references acquisition.offers,
 sponsor uuid not null references public.organizations,
 objective text not null check(length(trim(objective)) between 5 and 200),
 budget int not null check(budget between 1 and 100000000),
 state text not null default 'pending' check(state in ('pending','accepted','declined')),
 decision_at timestamptz, unique(offer,sponsor)
);
revoke all on acquisition.proposals from public,anon,authenticated;
-- Retain the original validations and locking for all twelve action types.
alter function public.acquisition_action(text,jsonb) set schema acquisition;
revoke execute on function acquisition.acquisition_action(text,jsonb) from public,anon,authenticated;
create function public.acquisition_action(op text,d jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,acquisition as $$
declare
 actor uuid:=auth.uid(); target uuid:=(d->>'offer')::uuid;
 f offers; result jsonb; partner_link distribution_links; manager boolean; available int;
begin
 if op in ('board','following','moment_actions') then
   if op='following' and actor is null then raise exception 'Sign in first'; end if;
   return coalesce((select jsonb_agg(x order by x.ends) from (
     select o.id,o.kind,o.title,o.outlet,o.ends,o.price_jmd,b.name as business,
       (o.closed or o.ends<=now() or (select count(*) from requests where offer=o.id and state<>'declined')>=o.capacity) as unavailable
     from offers o join public.organizations b on b.id=o.org and b.status='active'
     where o.listed and (op='moment_actions' or (not o.closed and o.ends>now()))
     and (op<>'moment_actions' or exists(select from public.moments m
       where m.id=o.moment_id and m.id=(d->>'moment')::uuid and m.organization_id=o.org and m.is_active and m.visibility='open'))
     and (op<>'following' or (exists(select from follows where customer=actor and org=o.org)
       and not exists(select from requests where customer=actor and offer=o.id and state<>'declined')))
     and (op='moment_actions' or (select count(*) from requests where offer=o.id and state<>'declined')<o.capacity)
     order by o.ends limit 60) x),'[]');
 end if;
 if op in ('pitch','decide','reports') then
   if actor is null then raise exception 'Sign in first'; end if;
   if op='pitch' then
     insert into proposals(offer,sponsor,objective,budget)
     select o.id,b.id,d->>'objective',(d->>'budget')::int from offers o
       join public.organizations host on host.id=o.org and host.status='active'
       join public.organizations b on b.id=(d->>'sponsor')::uuid and b.id<>o.org and b.status='active'
     where o.id=target and o.listed and not o.closed and o.ends>now()
       and exists(select from public.organization_members where organization_id=b.id and user_id=actor and role in ('owner','manager'));
     if not found then raise exception 'Select another business and a live listing'; end if;
     return 'true';
   end if;
   if op='decide' then
     update proposals p set state=d->>'decision',decision_at=now()
       from offers o join public.organizations b on b.id=o.org and b.status='active'
     where p.id=(d->>'proposal')::uuid and p.offer=o.id and p.state='pending' and d->>'decision' in ('accepted','declined')
       and exists(select from public.organization_members where organization_id=b.id and user_id=actor and role in ('owner','manager'))
       and not exists(select from public.organization_members where organization_id=p.sponsor and user_id=actor);
     if not found then raise exception 'Independent host approval required'; end if;
     return 'true';
   end if;
   return coalesce((select jsonb_agg(x) from (
     select p.id,p.state,p.objective,p.budget,o.title,b.name as sponsor,h.name as host,
       exists(select from public.organization_members where organization_id=o.org and user_id=actor and role in ('owner','manager')) as incoming,
       case when p.state='accepted' then (select count(*) from requests q where q.offer=p.offer
         and q.submitted>=p.decision_at and q.state='completed') end as completed
     from proposals p join offers o on o.id=p.offer
       join public.organizations b on b.id=p.sponsor and b.status='active'
       join public.organizations h on h.id=o.org and h.status='active'
     where exists(select from public.organization_members where organization_id in (o.org,p.sponsor) and user_id=actor and role in ('owner','manager'))
   ) x),'[]');
 end if;
 if op='portfolio' then
   if actor is null then raise exception 'Sign in first'; end if;
   return coalesce((select jsonb_agg(x) from (
     select l.id,l.offer,o.title,l.rate,l.disabled,o.closed,o.ends,
       count(q.id) as submitted,count(q.id) filter(where q.state='completed') as completed,
       count(c.request_id) as approved,coalesce(sum(c.amount),0) as credit
     from distribution_links l join offers o on o.id=l.offer join public.organizations b on b.id=o.org and b.status='active'
     left join requests q on q.distribution_link_id=l.id left join credits c on c.request_id=q.id
     where l.partner=actor group by l.id,o.id) x),'[]');
 end if;
 if op not in ('view','submit','publish','follow','apply','partners','approve','disable','credit') then
   return acquisition.acquisition_action(op,d);
 end if;
 select o.* into f from offers o join public.organizations b on b.id=o.org and b.status='active'
 where o.id=target;
 if not found then
   if op='view' then return null; end if;
   raise exception 'Unavailable';
 end if;
 if op='view' then
   select f.capacity-count(*) into available from requests where offer=target and state<>'declined';
   return (acquisition.acquisition_action(op,d)-'moment_id')||jsonb_build_object(
    'remaining',greatest(0,available),'following',exists(select from follows where customer=actor and org=f.org));
 end if;
 if actor is null then raise exception 'Sign in first'; end if;
 manager:=exists(select from public.organization_members where organization_id=f.org and user_id=actor and role in ('owner','manager'));
 if op='follow' then
   if d->>'enabled'='yes' then insert into follows(customer,org) values(actor,f.org) on conflict do nothing;
   else delete from follows where customer=actor and org=f.org; end if;
   return 'true';
 end if;
 if op='apply' then
   if manager or not f.listed or f.closed or f.ends<=now() then raise exception 'Partner application unavailable'; end if;
   insert into distribution_links(offer,partner,label) values(target,actor,trim(d->>'label')) on conflict do nothing;
   return 'true';
 end if;
 if op='submit' then
   if manager and nullif(d->>'partner','') is not null then raise exception 'Use a separate customer account for partner attribution'; end if;
   result:=acquisition.acquisition_action(op,d);
   if nullif(d->>'partner','') is not null then
     select * into partner_link from distribution_links where id=(d->>'partner')::uuid and offer=target
       and rate is not null and partner<>actor and not disabled for share;
     if not found then raise exception 'Invalid partner link. Open the direct offer instead.'; end if;
     update requests set distribution_link_id=partner_link.id where id=(result->>'id')::uuid;
   end if;
   return result;
 end if;
 if not manager then raise exception 'Manager required'; end if;
 if op='publish' then
   if nullif(d->>'moment','') is not null and not exists(select from public.moments m where
     m.id=(d->>'moment')::uuid and m.organization_id=f.org and m.is_active and m.visibility='open')
     then raise exception 'Choose a public Moment owned by this business'; end if;
   update offers set listed=d->>'listed'='yes',moment_id=nullif(d->>'moment','')::uuid where id=target;
   return 'true';
 end if;
 if op='partners' then
   return coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'label',l.label,'rate',l.rate,'disabled',l.disabled,
     'submitted',(select count(*) from requests where distribution_link_id=l.id),
     'completed',(select count(*) from requests where distribution_link_id=l.id and state='completed'),
     'credit',(select coalesce(sum(c.amount),0) from credits c join requests r on r.id=c.request_id where r.distribution_link_id=l.id),
     'review',(select coalesce(jsonb_agg(q.id),'[]') from requests q where q.distribution_link_id=l.id and q.state='completed'
       and not exists(select from credits c where c.request_id=q.id))))
     from distribution_links l where l.offer=target),'[]');
 end if;
 select * into partner_link from distribution_links where id=(d->>'link')::uuid and offer=target and partner<>actor for update;
 if not found then raise exception 'Unknown partner'; end if;
 if op='approve' and partner_link.rate is null and not partner_link.disabled and d->>'rate' is not null then
   update distribution_links set rate=(d->>'rate')::int,approved_by=actor where id=partner_link.id;
 elsif op='disable' then update distribution_links set disabled=true where id=partner_link.id;
 elsif op='credit' then
   insert into credits(request_id,amount,reviewed_by)
     select q.id,partner_link.rate,actor from requests q where q.id=(d->>'request')::uuid
     and q.offer=target and q.distribution_link_id=partner_link.id and q.state='completed' and q.customer<>actor
     and q.customer<>partner_link.partner and partner_link.rate is not null;
   if not found then raise exception 'Verified completion required'; end if;
 else raise exception 'Invalid partner transition'; end if;
 return 'true';
end $$;
revoke all on function public.acquisition_action(text,jsonb) from public;
grant execute on function public.acquisition_action(text,jsonb) to anon,authenticated;
commit;
