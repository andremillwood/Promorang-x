-- Private provider ledger. Only the API service can mutate money or map recipients.
alter table acquisition.offers drop constraint offers_check1;
alter table acquisition.offers add column extra int not null default 0 check(extra>=0),
 add constraint prepaid_capacity check(kind<>'ticket' or capacity<=100+extra);
create table acquisition.recipients(
 id uuid primary key default gen_random_uuid(), owner_id uuid not null, org uuid,
 account text unique not null, unique(org)
);
create unique index one_personal_recipient on acquisition.recipients(owner_id) where org is null;
create table acquisition.links(
 id uuid primary key default gen_random_uuid(), offer uuid references acquisition.offers,
 recipient uuid references acquisition.recipients, unique(offer,recipient)
);
create table acquisition.bills(
 id uuid primary key default gen_random_uuid(), offer uuid not null references acquisition.offers,
 request_id uuid references acquisition.requests, payer uuid not null, amount integer not null check(amount>0),
 organizer text, promoter text, fee integer not null, commission integer not null,
 session_id text unique, charge text unique, status text not null default 'opening',
 created timestamptz default now(), touched timestamptz default now(),
 organizer_transfer text unique, promoter_transfer text unique,
 check(fee>=0 and commission>=0 and fee+commission<=amount)
);
create unique index one_checkout on acquisition.bills(request_id) where status<>'expired';
create unique index one_pack on acquisition.bills(offer) where request_id is null and status in ('opening','open');
create function public.ticket_billing(op text,d jsonb) returns jsonb
language plpgsql security definer set search_path=pg_catalog,acquisition as $$
declare
 a uuid:=(d->>'actor')::uuid; b bills; f offers; r requests; rec recipients;
 business uuid:=(d->>'org')::uuid; managed boolean; dest text; partner text; link uuid;
begin
 if op='due' then
 return coalesce((select jsonb_agg(to_jsonb(x)) from (select * from bills where status in ('open','opening','paid') order by touched limit 25) x),'[]');
 end if;
 if op in ('recipient','register') then
 if a is null or (business is not null and not exists(select from public.organization_members where organization_id=business and user_id=a and role='owner')) then raise exception 'Owner required'; end if;
 if op='register' then
 insert into recipients(owner_id,org,account) values(a,business,d->>'account') on conflict do nothing;
 end if;
 select * into rec from recipients where owner_id=a and org is not distinct from business;
 return to_jsonb(rec);
 end if;
 if op in ('find','attach','expire','paid','record','hold','touch') then
 select * into b from bills where id=(d->>'bill')::uuid for update;
 if not found then raise exception 'Unknown checkout'; end if;
 if op='find' and a is not null and a<>b.payer then raise exception 'Wrong payer'; end if;
 if op='attach' and b.status='opening' then
 update bills set status='open',session_id=d->>'session' where id=b.id returning * into b;
 elsif op='expire' and b.status in ('opening','open') then
 update bills set status='expired' where id=b.id;
 update requests set state='declined',updated=now() where id=b.request_id and state='checkout';
 elsif op='paid' and b.status='open' then
 if b.session_id is distinct from d->>'session' or b.amount is distinct from (d->>'amount')::int or d->>'charge' is null then raise exception 'Payment mismatch'; end if;
 if b.request_id is null then
 update offers set capacity=capacity+100,extra=extra+100 where id=b.offer;
 else
 update requests set state='issued',credential=gen_random_uuid(),updated=now(),value_jmd=b.amount/100
 where id=b.request_id and state='checkout';
 if not found then raise exception 'Invalid reservation'; end if;
 insert into history values(b.request_id,b.payer,'card_paid',now());
 end if;
 update bills set status=case when request_id is null then 'settled' else 'paid' end,charge=d->>'charge',touched=now() where id=b.id returning * into b;
 elsif op='record' and b.status='paid' then
 update bills set organizer_transfer=coalesce(organizer_transfer,d->>'organizer_transfer'),
 promoter_transfer=coalesce(promoter_transfer,d->>'promoter_transfer') where id=b.id;
 update bills set status=case when organizer_transfer is not null and (commission=0 or promoter_transfer is not null) then 'settled' else 'paid' end where id=b.id returning * into b;
 elsif op='hold' then
 update bills set status='review' where id=b.id;
 update requests set state='review',credential=null where id=b.request_id and state in ('checkout','issued');
 elsif op='touch' then update bills set touched=now() where id=b.id;
 end if;
 return to_jsonb(b);
 end if;
 select * into f from offers where id=(d->>'offer')::uuid for update;
 if a is null or not found or not exists(select from public.organizations where id=f.org and status='active') then raise exception 'Unavailable'; end if;
 managed:=exists(select from public.organization_members where organization_id=f.org and user_id=a and role in ('owner','manager'));
 if op='summary' and managed then
 return coalesce((select jsonb_agg(jsonb_build_object('status',status,'gross',amount,'fee',fee,'commission',commission,'pack',request_id is null,'request',request_id)) from bills where offer=f.id and status<>'expired'),'[]');
 end if;
 if f.closed or f.ends<=now() then raise exception 'Closed'; end if;
 if op='link' and managed and f.kind='paid' then
 select * into rec from recipients where id=(d->>'recipient')::uuid and org is null and owner_id<>a;
 if not found then raise exception 'Unknown promoter'; end if;
 insert into links(offer,recipient) values(f.id,rec.id) on conflict(offer,recipient) do update set recipient=excluded.recipient returning id into link;
 return to_jsonb(link);
 end if;
 if op='pack' and managed and f.kind='ticket' and f.capacity<=4900 then
 select * into b from bills where offer=f.id and request_id is null and status in ('opening','open');
 if found and b.payer<>a then raise exception 'Another manager started checkout'; end if;
 if not found then
 insert into bills(offer,payer,amount,fee,commission) values(f.id,a,(d->>'pack')::int,(d->>'pack')::int,0) returning * into b;
 end if;
 elsif op='ticket' and f.kind='paid' and not managed then
 select * into r from requests where id=(d->>'request')::uuid and offer=f.id and customer=a for update;
 if not found or r.state not in ('pending','accepted','checkout') then raise exception 'Unavailable reservation'; end if;
 if r.state='checkout' then select * into strict b from bills where request_id=r.id and status in ('opening','open');
 else
 select account into dest from recipients where org=f.org and owner_id<>a;
 if dest is null then raise exception 'Organizer onboarding required'; end if;
 select p.account into partner from links l join recipients p on p.id=l.recipient
 where l.offer=f.id and l.id::text=r.source and p.owner_id<>a and not exists(select from public.organization_members where organization_id=f.org and user_id=p.owner_id);
 insert into bills(offer,request_id,payer,amount,organizer,promoter,fee,commission)
 values(f.id,r.id,a,f.price_jmd*100,dest,partner,round(f.price_jmd*(d->>'fee')::numeric/100),case when partner is null then 0 else round(f.price_jmd*(d->>'commission')::numeric/100) end) returning * into b;
 update requests set state='checkout' where id=r.id;
 end if;
 else raise exception 'Unauthorized action'; end if;
 return to_jsonb(b);
end $$;
revoke all on function public.ticket_billing(text,jsonb) from public,anon,authenticated;
grant execute on function public.ticket_billing(text,jsonb) to service_role;
