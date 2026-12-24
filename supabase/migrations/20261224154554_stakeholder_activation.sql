begin;
-- Intent is distinct from evidence. Only authenticated users set their own
-- goal, without granting a workspace role or inserting an outcome.
create table promorang_internal.stakeholder_activation_intents (
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null, objective text not null,
 source text not null check(source in ('direct','referral','campaign','qr','external','mobile')),
 started_at timestamptz not null default now(), resumed_at timestamptz not null default now(),
 primary key(user_id,role,objective),
 check ((role='participant' and objective in ('discover','access'))
 or (role='merchant' and objective in ('leads','bookings','hotel','appointments','retail','sampling','perks','sales'))
 or (role='host' and objective in ('events','tickets','passes','rsvp','gate'))
 or (role='brand' and objective in ('campaign','sponsorship'))
 or (role='creator' and objective in ('content','promote'))
 or (role='promoter' and objective in ('promote','tickets'))
 or (role='agency' and objective in ('clients','programme'))
 or (role='marketing' and objective='campaign'))
);
revoke all on promorang_internal.stakeholder_activation_intents from public,anon,authenticated;
create index stakeholder_activation_cohort_idx on promorang_internal.stakeholder_activation_intents(started_at,role,objective);
create function public.start_stakeholder_activation(p_role text,p_objective text,p_source text)
returns void language plpgsql security definer set search_path=pg_catalog as $$
declare a uuid:=auth.uid();
begin
 if a is null then raise exception 'Authentication required'; end if;
 if p_role<>'participant' and not exists(select 1 from public.user_roles r where r.user_id=a and r.role::text=p_role and r.revoked_at is null) then raise exception 'Workspace role required'; end if;
 insert into promorang_internal.stakeholder_activation_intents(user_id,role,objective,source)
 values(a,p_role,p_objective,p_source)
 on conflict(user_id,role,objective) do update set resumed_at=now();
end $$;
revoke all on function public.start_stakeholder_activation(text,text,text) from public,anon;
grant execute on function public.start_stakeholder_activation(text,text,text) to authenticated;

-- Read an active agency relationship only if the existing backend agency
-- migration has been applied. No synthetic client programme.
create function promorang_internal.agency_activation_receipts(a uuid,s timestamptz)
returns table(receipt text,occurred_at timestamptz) language plpgsql stable security definer set search_path=pg_catalog as $$
begin
 if to_regclass('public.agency_clients') is null then return; end if;
 return query execute 'select ''client:''||c.id::text,c.created_at from public.agency_clients c
 where c.status=''active'' and c.created_at >= $2 and exists(select 1 from public.organization_members m join public.organizations o on o.id=m.organization_id
 where m.user_id=$1 and m.organization_id=c.agency_id and o.type::text=''agency'' and m.role::text in (''owner'',''admin'',''manager''))' using a,s;
end $$;
revoke all on function promorang_internal.agency_activation_receipts(uuid,timestamptz) from public,anon,authenticated;
-- Existing verified receipt ledgers are authoritative. Filter by objective,
-- exclude self-dealing, and deduplicate the same resource before counting repeat.
create function promorang_internal.stakeholder_activation_receipts(a uuid,r text,o text,s timestamptz)
returns table(receipt text,occurred_at timestamptz) language sql stable security definer set search_path=pg_catalog as $$
 select f.entity_type||':'||f.entity_id,f.occurred_at from public.platform_funnel_events f
 where f.user_id=a and f.occurred_at>=s and (
 (r='participant' and f.funnel='participant' and f.stage='verified') or
 (r='merchant' and o='perks' and f.funnel='operator' and f.stage='first_customer' and f.entity_type='offer') or
 (r='host' and o='events' and f.funnel='operator' and f.stage='first_customer' and f.entity_type='moment') or
 (r in ('brand','agency','marketing') and o in ('campaign','programme') and f.funnel='brand' and f.stage='funded'))
 union all
 select 'request:'||q.id::text,h.happened from acquisition.history h join acquisition.requests q on q.id=h.request_id join acquisition.offers f on f.id=q.offer
 where h.happened>=s and q.state<>'declined' and (
 (r='participant' and q.customer=a and h.status='completed') or
 (r in ('merchant','host') and q.customer<>a and exists(select 1 from public.organization_members m where m.user_id=a and m.organization_id=f.org and m.role::text in ('owner','manager')) and (
 (r='merchant' and o='leads' and f.kind in ('quote','callback') and h.status='accepted') or
 (r='merchant' and o='bookings' and f.kind='table' and h.status='completed') or
 (r='merchant' and o='hotel' and f.kind='hotel' and h.status='completed') or
 (r='merchant' and o='appointments' and f.kind='appointment' and h.status='completed') or
 (r='merchant' and o='retail' and f.kind='purchase' and h.status='completed') or
 (r='merchant' and o='sampling' and f.kind='sample' and h.status='completed') or
 (r='merchant' and o='perks' and f.kind='coupon' and h.status='completed') or
 (r='host' and o='tickets' and f.kind='paid' and (h.status='card_paid' or exists(select 1 from acquisition.collections c where c.request_id=q.id and c.confirmed_at=h.happened))) or
 (r='host' and o='passes' and f.kind='ticket' and h.status='completed') or
 (r='host' and o='rsvp' and f.kind='rsvp' and h.status='completed') or
 (r='host' and o='gate' and f.kind='gate' and h.status='completed'))))
 union all
 select 'sponsor:'||d.id::text,min(p.paid_at) from acquisition.dues d join acquisition.receipts p on p.due=d.id
 where r='brand' and o='sponsorship' and d.actor=a and d.kind='sponsor' and d.state='paid' and p.paid_at>=s group by d.id
 union all
 select 'ticket:'||b.id::text,h.happened from acquisition.bills b join acquisition.recipients rec on rec.account=b.promoter and rec.owner_id=a and rec.org is null
 join acquisition.history h on h.request_id=b.request_id and h.status='card_paid'
 where r='promoter' and o='tickets' and b.status in ('paid','settled') and b.commission>0 and h.happened>=s
 union all
 select 'proof:'||p.id::text,greatest(e.created_at,p.reviewed_at)
 from public.promopush_events e join public.promopush_channels c on c.id=e.channel_id join public.proof_submissions p on p.id=e.proof_submission_id
 where e.event_type::text='proof_verified' and p.submission_state::text='verified' and p.reviewed_at is not null
 and p.user_id=e.user_id and p.moment_id=e.moment_id and p.user_id<>a and greatest(e.created_at,p.reviewed_at)>=s and (
 (r='creator' and o in ('content','promote') and c.owner_user_id=a) or
 (r='promoter' and o='promote' and exists(select 1 from public.promopush_promoter_assignments x where x.promoter_id=a and x.channel_id=c.id and x.assigned_at<=e.created_at and x.status in ('active','completed','assigned'))))
 union all
 select x.receipt,x.occurred_at from promorang_internal.agency_activation_receipts(a,s) x where r='agency' and o='clients'
 union all
 select 'order:'||co.id::text,co.paid_at from public.commerce_orders co
 where r='merchant' and o='sales' and co.merchant_id=a and co.buyer_id<>a and co.payment_status='paid' and co.paid_at>=s;
$$;
revoke all on function promorang_internal.stakeholder_activation_receipts(uuid,text,text,timestamptz) from public,anon,authenticated;
create function promorang_internal.stakeholder_activation_progress(a uuid,r text,o text,s timestamptz)
returns table(first_at timestamptz,repeat_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 select min(t.at),(array_agg(t.at order by t.at,t.receipt))[2]
 from (select receipt,min(occurred_at) as at from promorang_internal.stakeholder_activation_receipts(a,r,o,s) group by receipt)t;
$$;
revoke all on function promorang_internal.stakeholder_activation_progress(uuid,text,text,timestamptz) from public,anon,authenticated;
create function public.my_stakeholder_activation()
returns table(role text,objective text,source text,started_at timestamptz,setup boolean,first_at timestamptz,repeat_at timestamptz)
language sql stable security definer set search_path=pg_catalog as $$
 select i.role,i.objective,i.source,i.started_at,exists(select 1 from public.user_preferences p where p.user_id=i.user_id),p.first_at,p.repeat_at
 from promorang_internal.stakeholder_activation_intents i
 cross join lateral promorang_internal.stakeholder_activation_progress(i.user_id,i.role,i.objective,i.started_at)p
 where i.user_id=auth.uid() order by i.resumed_at desc;
$$;
revoke all on function public.my_stakeholder_activation() from public,anon;
grant execute on function public.my_stakeholder_activation() to authenticated;
create function public.stakeholder_activation_summary()
returns table(role text,objective text,source text,started bigint,setup bigint,converted bigint,inactive bigint,repeated bigint,median_hours numeric)
language sql stable security definer set search_path=pg_catalog as $$
 select i.role,i.objective,i.source,count(*),count(*) filter(where exists(select 1 from public.user_preferences pr where pr.user_id=i.user_id)),
 count(p.first_at),count(*) filter(where p.first_at is null and i.started_at<=now()-interval '24 hours'),count(p.repeat_at),
 round((percentile_cont(0.5) within group(order by extract(epoch from (p.first_at-i.started_at))/3600))::numeric,1)
 from promorang_internal.stakeholder_activation_intents i
 cross join lateral promorang_internal.stakeholder_activation_progress(i.user_id,i.role,i.objective,i.started_at)p
 where i.started_at>=now()-interval '28 days' group by i.role,i.objective,i.source order by i.role,i.objective,i.source;
$$;
revoke all on function public.stakeholder_activation_summary() from public,anon,authenticated;
grant execute on function public.stakeholder_activation_summary() to service_role;
commit;
