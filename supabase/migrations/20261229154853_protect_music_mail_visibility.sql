-- Service digest guard; no new queue rows or sends by applying this candidate.
-- Requires the safe music projection and private blocked_pair helper first.
create or replace function music_private.digest_item_visible(member_id uuid,digest_day date,item_kind text,song_id uuid)
returns boolean language sql stable set search_path='' as $$
 select case
 when item_kind='chart' and song_id is null then exists(
   select from music_private.votes v join music_private.songs s on s.id=v.song
   where v.week=digest_day-6
   and not music_private.blocked_pair(member_id,s.publisher)
   and not music_private.blocked_pair(member_id,v.voter))
 when item_kind='release' then exists(
   select from music_private.songs s join music_private.follows f on f.publisher=s.publisher
   where s.id=song_id and f.fan=member_id and not music_private.blocked_pair(member_id,s.publisher))
 when item_kind='vote' then exists(
   select from music_private.songs s join music_private.votes v on v.song=s.id
   where s.id=song_id and s.publisher=member_id and v.voter<>member_id
   and (v.cast_at at time zone 'America/Jamaica')::date=digest_day
   and not music_private.blocked_pair(member_id,v.voter))
 when item_kind='playlist' then exists(
   select from music_private.songs s join music_private.playlists p on s.id=any(p.tracks)
   where s.id=song_id and s.publisher=member_id and p.curator<>member_id
   and (p.created_at at time zone 'America/Jamaica')::date=digest_day
   and not music_private.blocked_pair(member_id,p.curator))
 else false end
$$;
revoke all on function music_private.digest_item_visible(uuid,date,text,uuid) from public,anon,authenticated;

create or replace function public.prepare_music_mail() returns integer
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
   where not music_private.blocked_pair(sub.member,v.voter) and v.cast_at>=greatest(lo,sub.since_at) and v.cast_at<hi
   union
   select sub.member,'playlist',s.id from subs sub join music_private.songs s on s.publisher=sub.member
   join music_private.playlists p on s.id=any(p.tracks) and p.curator<>sub.member
   where not music_private.blocked_pair(sub.member,p.curator) and p.created_at>=greatest(lo,sub.since_at) and p.created_at<hi
   union
   select sub.member,'release',s.id from subs sub join music_private.follows f on f.fan=sub.member
   join music_private.songs s on s.publisher=f.publisher
   join public.content_distribution_campaigns c on c.id=s.id
   left join music_private.publications pub on pub.song=s.id
   where sub.marketing and not music_private.blocked_pair(sub.member,s.publisher) and greatest(coalesce(pub.activated_at,c.created_at),c.starts_at)>=greatest(lo,sub.since_at,f.followed_at)
     and greatest(coalesce(pub.activated_at,c.created_at),c.starts_at)<hi
   union
   select sub.member,'chart',null::uuid from subs sub where sub.marketing and extract(isodow from hi at time zone 'America/Jamaica')=5
   and exists(select from music_private.votes v join music_private.songs s on s.id=v.song where v.week=d-6 and not music_private.blocked_pair(sub.member,s.publisher) and not music_private.blocked_pair(sub.member,v.voter))
 ), ranked as (select *,row_number() over(partition by member order by kind,song) pos from activity)
 insert into music_private.mail(member,day,items,audience)
 select member,d,jsonb_agg(jsonb_build_object('kind',kind,'song',song) order by pos),
 case when bool_or(kind in ('chart','release')) then 'marketing' else 'social' end
 from ranked where pos<=10 group by member on conflict do nothing;
 get diagnostics n = row_count;
 return n;
end $$;

create or replace function public.claim_music_mail() returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 with candidate as (
   select m.id from music_private.mail m
   join music_private.eligible e using(member)
   where (m.state='pending' or (m.state='leased' and m.attempted_at<now()-interval '5 minutes'))
     and m.attempts<3 and m.created_at>now()-interval '23 hours'
     and (m.audience='social' or e.marketing)
     -- Recheck the immutable queued digest against today's actual source,
     -- current subscription/global consent, blocks and surviving activity.
     and not exists(select from jsonb_to_recordset(m.items) i(kind text,song uuid)
       where not music_private.digest_item_visible(m.member,m.day,i.kind,i.song))

   order by m.created_at,m.id limit 1 for update of m skip locked
 ), picked as (
   update music_private.mail m set state='leased', attempts=attempts+1,attempted_at=now(),lease=gen_random_uuid()
   from candidate c where m.id=c.id returning m.*
 )
 select jsonb_build_object('id',p.id,'lease',p.lease,'items',p.items,'email',e.email,'language',s.language,'token',s.token)
 into result from picked p join music_private.eligible e using(member) join music_private.subscriptions s using(member);
 return result;
end $$;


revoke all on function public.prepare_music_mail(),public.claim_music_mail() from public,anon,authenticated;
grant execute on function public.prepare_music_mail(),public.claim_music_mail() to service_role;
NOTIFY pgrst, 'reload schema';
