-- Internal ledger. Only service-role calls may attach or confirm Stripe objects.
create table acquisition.terms (
 offer uuid primary key references acquisition.offers, accepted_by uuid not null,
 since timestamptz not null default clock_timestamp(), version text not null default 'jm-1'
);
create table acquisition.dues (
 id uuid primary key default gen_random_uuid(), org uuid not null references public.organizations,
 offer uuid references acquisition.offers, request_id uuid unique references acquisition.requests,
 kind text not null check(kind in ('lead','booking','sponsor','plan')),
 amount int not null check(amount between 1 and 99999999), fee int not null check(fee between 0 and amount),
 actor uuid not null, destination text, state text not null default 'due' check(state in ('due','paid','expired','review','ended')),
 attempt int not null default 0, session_id text unique, canceling boolean not null default false, sub text unique, until_at timestamptz, created timestamptz not null default now()
);
create index commercial_org on acquisition.dues(org,created);
create unique index commercial_plan on acquisition.dues(org) where kind='plan' and state in ('due','paid','review');
create unique index commercial_sponsor on acquisition.dues(actor,offer) where kind='sponsor' and state in ('due','paid','review');
create table acquisition.receipts (
 reference text primary key, due uuid not null references acquisition.dues, paid_at timestamptz not null,
 held boolean not null default false
);

revoke all on acquisition.terms, acquisition.dues, acquisition.receipts from public,anon,authenticated;
create function acquisition.meter() returns trigger language plpgsql security definer set search_path=pg_catalog,acquisition as $$
declare f offers; category text; price int;
begin
 select * into f from offers where id=new.offer;
 if f.kind in ('quote','callback') and old.state='pending' and new.state='accepted' then category:='lead'; price:=50000;
 elsif f.kind in ('appointment','table','hotel') and old.state='accepted' and new.state='completed' then category:='booking'; price:=20000;
 else return new; end if;
 if exists(select from terms where offer=f.id and since<=new.submitted) then
 insert into dues(org,offer,request_id,kind,amount,fee,actor) values(f.org,f.id,new.id,category,price,price,auth.uid()) on conflict(request_id) do nothing;
 end if;
 return new;
end $$;
create trigger meter_after_review after update of state on acquisition.requests for each row execute function acquisition.meter();

create function public.commercial_jm(op text,d jsonb) returns jsonb language plpgsql security definer set search_path=pg_catalog,acquisition as $$
declare
 a uuid:=(d->>'actor')::uuid; g uuid:=(d->>'org')::uuid; f offers; b dues;
 dest text; price int; expiry timestamptz; result jsonb;
begin
 if op='founder' then
 if not exists(select from public.user_roles where user_id=a and role::text='master_admin' and revoked_at is null) then raise exception 'Forbidden'; end if;
 return jsonb_build_object(
 'organizations',(select count(*) from public.organizations where status='active'),
 'offers',(select count(*) from offers),'requests',(select count(*) from requests),
 'completed',(select count(*) from requests where state='completed'),
 'repeatCustomers',(select count(*) from (select customer from requests where state='completed' group by customer having count(*)>1) x),
 'ticketFees',coalesce((select sum(fee) from bills where status in ('paid','settled') and request_id is not null),0),
 'passBlocks',coalesce((select sum(amount) from bills where status='settled' and request_id is null),0),
 'outstanding',coalesce((select sum(amount) from dues where kind in ('booking','lead') and state='due'),0),
 'review',(select count(*) from bills where status='review')+(select count(*) from dues where state='review'),
 'streams',(select coalesce(jsonb_agg(x),'[]') from (select kind,count(*) as payments,sum(fee) fees,sum(amount-fee) allocated from receipts r join dues u on u.id=r.due where not held group by kind) x),
 'shop',(select coalesce(jsonb_agg(x),'[]') from (select currency,sum(platform_fee) fees from public.commerce_orders where payment_status='paid' group by currency) x));
 end if;
 if op='lookup' then
 select * into b from dues where id=(d->>'id')::uuid;
 if not found or (a is not null and (b.kind<>'sponsor' or a<>b.actor) and not exists(select from public.organization_members where organization_id=b.org and user_id=a and role='owner' and b.kind<>'sponsor')) then raise exception 'Forbidden'; end if;
 return to_jsonb(b);
 end if;
 if op in ('attach','paid','hold','expire','end','canceling') then
 select * into strict b from dues where id=(d->>'id')::uuid for update;
 if op='attach' then
 update dues set session_id=d->>'session' where id=b.id and state='due' and session_id is null returning * into strict b;
 elsif op='canceling' and b.kind='plan' and b.sub=d->>'sub' then
 update dues set canceling=true where id=b.id;
 elsif op='hold' then
 update dues set state='review' where id=b.id;
 update receipts set held=true where due=b.id and (b.kind<>'plan' or reference=d->>'invoice');
 elsif op='end' and b.kind='plan' and b.sub=d->>'sub' and b.state='paid' then
 update dues set state='ended',until_at=now() where id=b.id;
 elsif op='expire' and b.state='due' and b.session_id=d->>'session' then
 update dues set session_id=null,attempt=attempt+1,state=case when kind in ('booking','lead') then 'due' else 'expired' end where id=b.id;
 elsif op='paid' then
 if b.state in ('review','ended') then return to_jsonb(b); end if;
 if b.session_id is distinct from d->>'session' or b.session_id is null or b.state='expired' or b.amount is distinct from (d->>'amount')::int then raise exception 'Mismatch'; end if;
 if b.kind='plan' and (d->>'sub' is null or d->>'until' is null or (b.sub is not null and b.sub<>d->>'sub')) then raise exception 'Subscription mismatch'; end if;
 insert into receipts(reference,due,paid_at) values(d->>'reference',b.id,to_timestamp((d->>'time')::bigint)) on conflict do nothing;
 if not exists(select from receipts where reference=d->>'reference' and due=b.id) then raise exception 'Receipt mismatch'; end if;
 update dues set state='paid',sub=d->>'sub',until_at=greatest(until_at,to_timestamp((d->>'until')::bigint)) where id=b.id returning * into b;
 end if;
 return to_jsonb(b);
 end if;
 if a is null then raise exception 'Forbidden'; end if;
 if op='sponsors' then
 return (select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,z.name,o.ends,o.terms from offers o join public.organizations z on z.id=o.org join recipients r on r.org=o.org join terms t on t.offer=o.id where z.status='active' and not o.closed and o.ends>now() and o.kind in ('sample','coupon','ticket','rsvp','purchase') order by o.ends limit 100) x);
 end if;
 if op='sponsor' then
 select o.* into strict f from offers o join terms t on t.offer=o.id join public.organizations z on z.id=o.org and z.status='active' where o.id=(d->>'offer')::uuid and not o.closed and o.ends>now() and o.kind in ('sample','coupon','ticket','rsvp','purchase') for update of o;
 if exists(select from public.organization_members where organization_id=f.org and user_id=a) then raise exception 'Self funding'; end if;
 select account into strict dest from recipients where org=f.org;
 price:=(d->>'jmd')::int*100;
 if price<10000 then raise exception 'Too small'; end if;
 select * into b from dues where actor=a and offer=f.id and kind='sponsor' and state in ('due','paid','review');
 if not found then
 insert into dues(org,offer,kind,amount,fee,actor,destination) values(f.org,f.id,'sponsor',price,price*15/100,a,dest) returning * into b;
 elsif b.amount<>price or b.state<>'due' then raise exception 'Existing sponsorship'; end if;
 return to_jsonb(b);
 end if;
 if op='mine' then
 return (select coalesce(jsonb_agg(x),'[]') from (select u.id,o.title,u.state,u.amount,u.fee,
 (select count(*) from requests where offer=u.offer and state='completed') as completions
 from dues u join offers o on o.id=u.offer where u.actor=a and u.kind='sponsor') x);
 end if;
 if not exists(select from public.organization_members m join public.organizations z on z.id=m.organization_id where z.status='active' and m.organization_id=g and m.user_id=a and m.role='owner') then raise exception 'Owner required'; end if;
 if op='enroll' then
 select * into strict f from offers where org=g and id=(d->>'offer')::uuid and kind not in ('paid','gate') and not closed and ends>now() for update;
 insert into terms(offer,accepted_by) values(f.id,a) on conflict do nothing;
 return 'true';
 elsif op='plan' then
 perform pg_advisory_xact_lock(hashtext(g::text));
 select * into b from dues where org=g and kind='plan' and state in ('due','paid','review');
 if not found then insert into dues(org,actor,kind,amount,fee) values(g,a,'plan',500000,500000) returning * into b; end if;
 if b.state<>'due' then raise exception 'Existing subscription'; end if;
 return to_jsonb(b);
 elsif op='desk' then
 select max(until_at) into expiry from dues where org=g and kind='plan' and state='paid';
 return jsonb_build_object('expiry',expiry,'active',coalesce(expiry>now(),false),
 'offers',(select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,o.kind,t.since from offers o left join terms t on t.offer=o.id where o.org=g and o.kind not in ('paid','gate') and not closed and ends>now()) x),
 'bills',(select coalesce(jsonb_agg(x),'[]') from (select u.id,u.kind,u.amount,u.fee,u.state,u.created,u.canceling,o.title from dues u left join offers o on o.id=u.offer where u.org=g order by created desc) x),
 'report',case when expiry>now() then (select coalesce(jsonb_agg(x),'[]') from (select o.id,o.title,o.kind,count(r.id) requests,count(r.id) filter(where r.state='completed') completed,count(distinct r.customer) filter(where r.state='completed') customers,coalesce(sum(r.value_jmd) filter(where r.state='completed'),0) reported_jmd from offers o left join requests r on r.offer=o.id where o.org=g group by o.id) x) end);
 end if;
 raise exception 'Unknown operation';
end $$;
revoke all on function public.commercial_jm(text,jsonb) from public,anon,authenticated;
grant execute on function public.commercial_jm(text,jsonb) to service_role;
