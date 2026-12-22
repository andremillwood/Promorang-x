begin;
create schema acquisition;
revoke all on schema acquisition from public,anon,authenticated;
create table acquisition.offers(
 id uuid primary key default gen_random_uuid(), org uuid references public.organizations not null,
 title text not null check(length(trim(title)) between 3 and 100),
 kind text not null check(kind in ('paid','ticket','gate','rsvp','table','hotel','appointment','quote','callback','purchase','sample','coupon')),
 terms text not null check(length(trim(terms)) between 5 and 500),
 outlet text not null check(length(trim(outlet)) between 2 and 100),
 brand text, sku text, capacity int not null check(capacity between 1 and 5000),
 ends timestamptz not null, closed boolean default false not null,
 price_jmd integer,
 check(kind <> 'paid' or (price_jmd is not null and price_jmd between 1 and 10000000)),
 check(kind <> 'ticket' or capacity<=100),
 check(kind not in ('purchase','sample') or (length(trim(coalesce(brand,'')))>0 and length(trim(coalesce(sku,'')))>0))
);
create table acquisition.requests(
 id uuid primary key default gen_random_uuid(), offer uuid not null references acquisition.offers,
 customer uuid not null, contact text not null check(length(contact) between 5 and 100),
 details text not null check(length(details)<=300), source text check(length(source)<=60),
 proof text, state text not null, credential uuid unique,
 submitted timestamptz not null default now(), updated timestamptz not null default now(),
 value_jmd numeric(12,2) check(value_jmd>=0 and value_jmd<'Infinity'::numeric)
);
create unique index unique_proof on acquisition.requests(offer,proof) where state <> 'declined';
create table acquisition.collections(
 request_id uuid primary key references acquisition.requests,
 org uuid not null, reference text not null check(reference ~ '^[A-Z0-9-]{3,60}$'),
 amount_jmd int not null, confirmed_by uuid not null, confirmed_at timestamptz not null default now(),
 unique(org,reference)
);
create index requests_wallet on acquisition.requests(customer,submitted desc);
create index requests_queue on acquisition.requests(offer,submitted desc);
create table acquisition.history(request_id uuid references acquisition.requests, actor uuid, status text, happened timestamptz default now());
create function public.acquisition_action(op text, d jsonb default '{}') returns jsonb
language plpgsql security definer set search_path=pg_catalog,acquisition as $$
declare
 a uuid:=auth.uid(); f offers; r requests; target uuid:=(d->>'offer')::uuid;
 business uuid:=(d->>'org')::uuid; s text:=d->>'state'; proof_id text;
begin
 if op='view' then
 return (select (to_jsonb(o)-'org')||jsonb_build_object('business',b.name)
 from offers o join public.organizations b on b.id=o.org and b.status='active' where o.id=target);
 end if;
 if a is null then raise exception 'Sign in first'; end if;
 if op='wallet' then
 return coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'offer',o.id,'title',o.title,'state',q.state,'business',b.name) order by q.submitted desc)
 from requests q join offers o on o.id=q.offer join public.organizations b on b.id=o.org where q.customer=a),'[]');
 end if;
 if op='mine' then
 return coalesce((select jsonb_agg(to_jsonb(q) order by submitted desc) from requests q where customer=a and offer=target),'[]');
 end if;
 if op='businesses' then
 return coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'name',b.name)) from public.organizations b
 join public.organization_members m on m.organization_id=b.id where m.user_id=a and m.role in ('owner','manager') and b.status='active'),'[]');
 end if;
 if op='create' then
 if not exists(select from public.organization_members m join public.organizations b on b.id=m.organization_id
 where b.id=business and b.status='active' and m.user_id=a and m.role in ('owner','manager')) then raise exception 'Manager required'; end if;
 insert into offers(org,title,kind,terms,outlet,brand,sku,capacity,ends,price_jmd)
 values(business,d->>'title',d->>'kind',d->>'terms',d->>'outlet',left(d->>'brand',100),left(d->>'sku',80),(d->>'capacity')::int,(d->>'ends')::timestamptz,case when d->>'kind'='paid' then (d->>'price')::int end) returning * into f;
 if f.ends<=now() then raise exception 'Choose a future deadline'; end if;
 return to_jsonb(f);
 end if;
 if op='list' then
 return coalesce((select jsonb_agg(to_jsonb(o) order by ends desc) from offers o where o.org=business and exists(
 select from public.organization_members m join public.organizations b on b.id=m.organization_id
 where b.id=o.org and b.status='active' and m.user_id=a and m.role in ('owner','manager'))),'[]');
 end if;
 select * into f from offers where id=target for update;
 if not found or not exists(select from public.organizations where id=f.org and status='active') then raise exception 'Unavailable'; end if;
 if op='submit' then
 if f.closed or f.ends<=now() then raise exception 'Closed'; end if;
 if d->>'consent' is distinct from 'yes' then raise exception 'Contact permission required'; end if;
 if (select count(*) from requests where offer=target and state<>'declined')>=f.capacity then raise exception 'Full'; end if;
 if exists(select from requests where offer=target and customer=a and state<>'declined' and (f.kind<>'purchase' or state<>'completed')) then raise exception 'Already submitted'; end if;
 if f.kind='purchase' then
 proof_id:=upper(trim(d->>'proof'));
 if coalesce(proof_id,'') !~ '^[A-Z0-9-]{3,60}$' then raise exception 'Enter a receipt number'; end if;
 end if;
 if f.kind in ('table','hotel','appointment') then
 if (d->>'arrival') is null or (d->>'arrival')::date < (now() at time zone 'America/Jamaica')::date
 or coalesce((d->>'party')::int,0) not between 1 and 100 then raise exception 'Check date and party size'; end if;
 if f.kind='hotel' then
 if (d->>'departure') is null or (d->>'departure')::date <= (d->>'arrival')::date then raise exception 'Check departure date'; end if;
 else
 if (d->>'slot') is null or (d->>'slot')::time is null then raise exception 'Select a time'; end if;
 end if;
 d:=jsonb_set(d,'{details}',to_jsonb(concat((d->>'arrival')::date,' ',case when f.kind='hotel' then 'to '||(d->>'departure')::date else (d->>'slot')::time::text end,' · party of ',(d->>'party')::int)));
 end if;
 if f.kind='quote' and coalesce(length(trim(d->>'details')),0)<3 then raise exception 'Add request details'; end if;
 s:=case when f.kind in ('ticket','coupon','sample') then 'issued' else 'pending' end;
 insert into requests(offer,customer,contact,details,source,proof,state,credential)
 values(target,a,trim(d->>'contact'),coalesce(d->>'details',''),d->>'source',proof_id,s,case when s='issued' then gen_random_uuid() end) returning * into r;
 else
 if not exists(select from public.organization_members where organization_id=f.org and user_id=a and role in ('owner','manager')) then raise exception 'Manager required'; end if;
 if op='close' then update offers set closed=true where id=target; return 'true'; end if;
 if op='inbox' then return coalesce((select jsonb_agg((to_jsonb(q)-'credential')||jsonb_build_object('reference',(select c.reference from collections c where c.request_id=q.id)) order by submitted desc) from requests q where offer=target),'[]'); end if;
 if op='scan' then
 update requests set state='completed',updated=now() where offer=target and credential=(d->>'code')::uuid and state='issued' and customer<>a returning * into r;
 if not found then raise exception 'Invalid or already used'; end if;
 elsif op='collect' and f.kind='paid' then
 update requests set state='issued',credential=gen_random_uuid(),updated=now(),value_jmd=f.price_jmd
 where id=(d->>'request')::uuid and offer=target and customer<>a and state='accepted' returning * into r;
 if not found then raise exception 'Only accepted unpaid reservations qualify'; end if;
 insert into collections(request_id,org,reference,amount_jmd,confirmed_by)
 values(r.id,f.org,upper(trim(d->>'reference')),f.price_jmd,a);
 elsif op='review' then
 if f.kind='paid' and s='completed' then raise exception 'Confirm collection before scanning'; end if;
 update requests set state=s,updated=now(),value_jmd=case when s='completed' then nullif(d->>'value','')::numeric end
 where id=(d->>'request')::uuid and offer=target and customer<>a and
 ((state='pending' and s in ('accepted','declined')) or (state='accepted' and s in ('completed','declined'))) returning * into r;
 if not found then raise exception 'Invalid transition'; end if;
 else raise exception 'Unknown operation'; end if;
 end if;
 insert into history values(r.id,a,r.state,now());
 return to_jsonb(r)-'credential';
end $$;
revoke all on function public.acquisition_action(text,jsonb) from public;
grant execute on function public.acquisition_action(text,jsonb) to anon,authenticated;
commit;
