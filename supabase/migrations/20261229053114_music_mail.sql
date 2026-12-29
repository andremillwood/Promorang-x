-- Daily opt-in Music inbox. No sends or backfill on migration.
begin;
alter table music_private.follows add column followed_at timestamptz not null default now();
alter table music_private.votes add column cast_at timestamptz not null default now();
-- Remember actual activation even when a draft was created days before launch.
create table music_private.publications(
 song uuid primary key references public.content_distribution_campaigns on delete cascade,
 activated_at timestamptz not null default now()
);
alter table music_private.publications enable row level security;
create function music_private.note_publication() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into music_private.publications(song) values(new.id) on conflict do nothing;
 return new;
end $$;
revoke all on function music_private.note_publication() from public,anon,authenticated;
create trigger note_music_publication after insert or update of status on public.content_distribution_campaigns
 for each row when (new.status='active' and new.metadata->>'release_kind'='song')
 execute function music_private.note_publication();

create table music_private.subscriptions (
 member uuid primary key references auth.users on delete cascade,
 token uuid unique not null default gen_random_uuid(),
 language text not null check(language in ('en','es-419','pt-BR')),
 since_at timestamptz not null default now()
);
create table music_private.mail (
 id uuid primary key default gen_random_uuid(),
 member uuid not null references music_private.subscriptions on delete cascade,
 day date not null,
 items jsonb not null,
 audience text not null,
 state text not null default 'pending' check(state in ('pending','leased','accepted','failed','suppressed')),
 attempts int not null default 0,
 lease uuid, attempted_at timestamptz, provider_id text, created_at timestamptz not null default now(),
 unique(member,day)
);
alter table music_private.subscriptions enable row level security;
alter table music_private.mail enable row level security;
revoke all on music_private.subscriptions,music_private.mail from public,anon,authenticated;

create view music_private.eligible as
select a.id member,a.email, coalesce(u.email_preferences::jsonb#>>'{types,marketing}'='true',false) and coalesce(n.preferences->>'marketing','true')='true' marketing
from auth.users a join public.users u on u.id=a.id left join public.notification_preferences n on n.user_id=a.id
where a.email_confirmed_at is not null and a.email is not null and a.deleted_at is null
 and not coalesce(a.is_anonymous,false) and (a.banned_until is null or a.banned_until<now())
 and coalesce(n.preferences->>'digest_frequency','daily') in ('daily','immediate')
 and u.demo_email_recipient is null and u.email_preferences::jsonb->>'enabled'='true'
 and u.email_preferences::jsonb#>>'{types,social}'='true'
 and u.email_preferences::jsonb->>'frequency' in ('instant','daily');

create function public.music_email_preference(enabled boolean default null, language_code text default 'en')
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid := auth.uid();
begin
 if actor is null then raise exception 'Sign in required'; end if;
 if enabled is false then
   delete from music_private.subscriptions where member=actor;
 elsif enabled then
   if not exists(select from music_private.eligible where member=actor) then raise exception 'Email disabled'; end if;
   insert into music_private.subscriptions(member,language) values(actor,language_code)
   on conflict(member) do update set language=excluded.language;
 end if;
 return jsonb_build_object('enabled',exists(select from music_private.subscriptions where member=actor),
 'allowed',exists(select from music_private.eligible where member=actor),
 'marketing',coalesce((select marketing from music_private.eligible where member=actor),false));
end $$;

-- One immutable digest per member per completed Jamaica day. Retain only object IDs.
create function public.prepare_music_mail() returns integer
language plpgsql security definer set search_path='' as $$
declare
 d date := (now() at time zone 'America/Jamaica')::date - 1;
 lo timestamptz := d::timestamp at time zone 'America/Jamaica';
 hi timestamptz := lo + interval '24 hours';
 n integer;
begin
 delete from music_private.mail where created_at<now()-interval '30 days';
 update music_private.mail set state='failed'
 where state in ('pending','leased') and (created_at<now()-interval '23 hours' or
   (attempts>=3 and attempted_at<now()-interval '5 minutes'));
 with subs as (
   select s.member,s.since_at,e.marketing from music_private.subscriptions s
   join music_private.eligible e using(member) where s.since_at<hi
 ), activity as (
   select sub.member,'vote' kind,s.id song from subs sub
   join music_private.songs s on s.publisher=sub.member
   join music_private.votes v on v.song=s.id and v.voter<>sub.member
   where v.cast_at>=greatest(lo,sub.since_at) and v.cast_at<hi
   union
   select sub.member,'playlist',s.id from subs sub join music_private.songs s on s.publisher=sub.member
   join music_private.playlists p on s.id=any(p.tracks) and p.curator<>sub.member
   where p.created_at>=greatest(lo,sub.since_at) and p.created_at<hi
   union
   select sub.member,'release',s.id from subs sub join music_private.follows f on f.fan=sub.member
   join music_private.songs s on s.publisher=f.publisher
   join public.content_distribution_campaigns c on c.id=s.id
   left join music_private.publications pub on pub.song=s.id
   where sub.marketing and greatest(coalesce(pub.activated_at,c.created_at),c.starts_at)>=greatest(lo,sub.since_at,f.followed_at)
     and greatest(coalesce(pub.activated_at,c.created_at),c.starts_at)<hi
   union
   select sub.member,'chart',null::uuid from subs sub where sub.marketing and extract(isodow from hi at time zone 'America/Jamaica')=5
   and exists(select from music_private.votes v join music_private.songs s on s.id=v.song where v.week=d-6)
 ), ranked as (select *,row_number() over(partition by member order by kind,song) pos from activity)
 insert into music_private.mail(member,day,items,audience)
 select member,d,jsonb_agg(jsonb_build_object('kind',kind,'song',song) order by pos),
 case when bool_or(kind in ('chart','release')) then 'marketing' else 'social' end
 from ranked where pos<=10 group by member on conflict do nothing;
 get diagnostics n = row_count;
 return n;
end $$;

create function public.claim_music_mail() returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 with candidate as (
   select m.id from music_private.mail m
   join music_private.eligible e using(member)
   where (m.state='pending' or (m.state='leased' and m.attempted_at<now()-interval '5 minutes'))
     and m.attempts<3 and m.created_at>now()-interval '23 hours'
     and (m.audience='social' or e.marketing)
     and not exists(select from jsonb_to_recordset(m.items) i(kind text,song uuid)
       where i.song is not null and not exists(select from music_private.songs s where s.id=i.song
       and (i.kind<>'release' or exists(select from music_private.follows f where f.fan=m.member and f.publisher=s.publisher))))
   order by m.created_at,m.id limit 1 for update of m skip locked
 ), picked as (
   update music_private.mail m set state='leased', attempts=attempts+1,attempted_at=now(),lease=gen_random_uuid()
   from candidate c where m.id=c.id returning m.*
 )
 select jsonb_build_object('id',p.id,'lease',p.lease,'items',p.items,'email',e.email,'language',s.language,'token',s.token)
 into result from picked p join music_private.eligible e using(member) join music_private.subscriptions s using(member);
 return result;
end $$;

create function public.finish_music_mail(job uuid, claim uuid, receipt text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 update music_private.mail set state=case when nullif(receipt,'') is not null then 'accepted'
   when attempts>=3 then 'failed' else 'pending' end,provider_id=nullif(receipt,''),lease=null
 where id=job and lease=claim and state='leased';
 return found;
end $$;

create function public.stop_music_mail(secret uuid) returns void
language sql security definer set search_path='' as $$
 delete from music_private.subscriptions where token=secret
$$;
revoke all on function public.music_email_preference(boolean,text),public.prepare_music_mail(),public.claim_music_mail(),
public.finish_music_mail(uuid,uuid,text),public.stop_music_mail(uuid) from public,anon,authenticated;
grant execute on function public.music_email_preference(boolean,text) to authenticated;
grant execute on function public.prepare_music_mail(),public.claim_music_mail(),public.finish_music_mail(uuid,uuid,text),public.stop_music_mail(uuid) to service_role;
-- Keep legacy settings in the existing JSON object without clobbering other products.
create function public.merge_notification_options(member_id uuid, options jsonb) returns jsonb
language sql security definer set search_path='' as $$
 insert into public.notification_preferences as p(user_id,preferences,updated_at)
 values(member_id,'{"payouts":true,"security":true,"low_stock":true,"marketing":false,"budget_alerts":true,"moment_updates":true}'::jsonb||options,now())
 on conflict(user_id) do update set preferences=coalesce(p.preferences,'{}'::jsonb)||options,updated_at=now()
 returning preferences
$$;
revoke all on function public.merge_notification_options(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.merge_notification_options(uuid,jsonb) to service_role;
-- Service endpoint returns only safe history fields for the authenticated API caller.
create function public.notification_mail_history(member_id uuid, category text, page_size integer, page_offset integer)
returns table(id uuid,email_type text,status text,created_at timestamptz,sent_at timestamptz)
language sql stable security definer set search_path='' as $$
 select h.* from (
  select q.id,q.email_type::text,q.status::text,q.created_at,q.sent_at from public.email_notification_queue q where q.user_id=member_id
  union all
  select m.id,'music_digest',m.state,m.created_at,case when m.state='accepted' then m.attempted_at end
  from music_private.mail m where m.member=member_id
 ) h where category is null or h.email_type=category
 order by h.created_at desc,h.id limit greatest(1,least(100,page_size)) offset greatest(0,page_offset)
$$;
revoke all on function public.notification_mail_history(uuid,text,integer,integer) from public,anon,authenticated;
grant execute on function public.notification_mail_history(uuid,text,integer,integer) to service_role;
commit;
