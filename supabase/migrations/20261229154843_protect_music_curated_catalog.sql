-- PRIVATE T158H candidate: preserve independently deployed editorial catalog and reviewed artist claims.
-- Apply only after service-only raw table ACL and server publication gate.
-- No historical rows, votes, follows, playlists, mail or balances are changed.
create or replace view music_private.songs as
select c.id, c.title, c.owner_id publisher, c.created_at, c.ends_at,
  nullif(btrim(c.metadata->>'creator'),'') artist,
  nullif(lower(btrim(c.metadata->>'genre')),'') genre,
  a.target_url url,
  case when a.media_url ~ '^https://[A-Za-z0-9.-]+(/[^?#[:space:]]*)?$' then a.media_url else null end cover,
  null::uuid moment
from public.content_distribution_campaigns c
join lateral (
 select target_url,media_url from public.content_distribution_assets
 where campaign_id=c.id and status='active'
 and (target_url ~ '^https://[A-Za-z0-9.-]+(/[^?#[:space:]]*)?$'
 or target_url ~ '^https://(www[.]|m[.])?youtube[.]com/watch[?]v=[A-Za-z0-9_-]{11}$')
 order by id limit 1
) a on true
where c.status='active' and c.metadata->>'release_kind'='song'
 and c.metadata->>'publication_authority'='owner_attested_v1'
 and char_length(btrim(c.title)) between 1 and 200
 and c.owner_id is not null
 and (c.starts_at is null or c.starts_at<=now())
 and (c.ends_at is null or c.ends_at>now())
 and (c.starts_at is null or c.ends_at is null or c.starts_at<c.ends_at);

create or replace function music_private.blocked_pair(actor uuid, owner_id uuid)
returns boolean language sql stable set search_path='' as $$
 select actor is not null and exists(select from public.user_blocks b
 where (b.blocker_id=actor and b.blocked_id=owner_id)
 or (b.blocker_id=owner_id and b.blocked_id=actor))
$$;
revoke all on function music_private.blocked_pair(uuid,uuid) from public,anon,authenticated;

-- Use existing opt-in showcase/creator identity, rather than matching artist credit.
create or replace function music_private.public_manager(actor uuid,manager_id uuid)
returns uuid language sql stable set search_path='' as $$
 select case when manager_id is not null and not music_private.blocked_pair(actor,manager_id)
 and exists(select from public.profiles p join public.user_profile_showcases s
 on s.user_id=p.user_id and s.is_public is true
 where p.user_id=manager_id and p.id=p.user_id
 and lower(btrim(p.username)) ~ '^[a-z0-9][a-z0-9_.-]{0,63}$'
 and exists(select from public.user_roles r where r.user_id=p.user_id and r.role='creator' and r.revoked_at is null))
 then manager_id else null end
$$;
revoke all on function music_private.public_manager(uuid,uuid) from public,anon,authenticated;

create or replace function public.music_library()
returns jsonb language sql stable security definer set search_path='' as $$
with clock as (
 select (date_trunc('week',timezone('America/Jamaica',now())+interval '3 days')-interval '3 days')::date as friday
), curated as materialized (
 select c.* from music_private.catalog c
 where c.curated and not exists(select from music_private.songs o where o.id=c.id)
 and char_length(btrim(c.title)) between 1 and 200
 order by c.created_at desc,c.id limit 30
), owned as materialized (
 select c.* from music_private.catalog c
 where not c.curated and not music_private.blocked_pair(auth.uid(),c.publisher)
 and not exists(select from music_private.picks p where p.id=c.id)
 order by c.created_at desc,c.id limit (100-(select count(*) from curated))
), songs as materialized (select * from curated union all select * from owned),
scores as (
 select v.song,count(*) votes,bool_or(v.voter=auth.uid()) voted
 from (select voter,song,week,false as curated from music_private.votes
 union all select voter,song,week,true as curated from music_private.pick_votes) v
 join songs s on s.id=v.song and s.curated=v.curated cross join clock
 where v.week=friday and not music_private.blocked_pair(auth.uid(),v.voter) group by v.song
), playlists as materialized (
 select p.id,p.title,p.curator,p.created_at,
 array(select t from unnest(p.tracks) t where t in (select id from songs)) tracks
 from music_private.playlists p
 where not music_private.blocked_pair(auth.uid(),p.curator)
 and (p.curator=auth.uid() or p.tracks && array(select id from songs))
 order by (p.curator=auth.uid()) desc nulls last,p.created_at desc,p.id limit 50
)
select jsonb_build_object(
 'week',friday,
 'songs',coalesce((select jsonb_agg(jsonb_build_object(
  'id',s.id,'title',s.title,'publisher',s.publisher,'created_at',s.created_at,
  'ends_at',s.ends_at,'artist',s.artist,'genre',s.genre,'url',s.url,'cover',s.cover,'moment',null,
  'curated',s.curated,'manager',case when s.curated then music_private.public_manager(auth.uid(),s.manager) else null end,
  'claimable',s.curated and s.manager is null,
  'request_status',(select r.status from music_private.artist_requests r where r.member=auth.uid() and r.artist_id=s.publisher and s.curated),
  'votes',coalesce(votes,0),'voted',coalesce(voted,false),'following',f.fan is not null
 ) order by s.created_at desc,s.id)
 from songs s left join scores on scores.song=s.id
 left join music_private.follows f on not s.curated and f.publisher=s.publisher and f.fan=auth.uid()),'[]'),
 'lists',coalesce((select jsonb_agg(jsonb_build_object(
 'id',p.id,'title',p.title,'mine',coalesce(p.curator=auth.uid(),false),'tracks',p.tracks
 ) order by p.created_at desc,p.id) from playlists p),'[]')
) from clock
$$;

create or replace function public.music_action(action text,target uuid default null,
 name text default null,tracks uuid[] default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 result uuid := target;
 friday date := (date_trunc('week',timezone('America/Jamaica',now())+interval '3 days')-interval '3 days')::date;
begin
 if actor is null then raise exception 'Sign in required'; end if;
 case action
  when 'artist_request' then
   perform pg_advisory_xact_lock(hashtextextended(actor::text,43));
   perform 1 from music_private.artists where id=target and manager is null for update;
   if not found or not exists(select from music_private.picks where artist_id=target and visible)
    or (select count(*) from music_private.artist_requests where member=actor and status='pending')>=3
    or not exists(select from auth.users where id=actor and email_confirmed_at is not null and deleted_at is null and is_anonymous is false)
   then raise exception 'Unavailable'; end if;
   insert into music_private.artist_requests(artist_id,member,evidence) values(target,actor,btrim(name));
  when 'vote' then
   if exists(select from music_private.picks where id=target and visible)
     and not exists(select from music_private.songs where id=target) then
    insert into music_private.pick_votes values(actor,target,friday) on conflict do nothing;
    return target;
   end if;
   if not exists(select from music_private.songs s where s.id=target and not music_private.blocked_pair(actor,s.publisher))
    or exists(select from music_private.picks where id=target) then raise exception 'Inactive song'; end if;
   insert into music_private.votes(voter,song,week) values(actor,target,friday) on conflict do nothing;
  when 'follow' then
   if not exists(select from music_private.songs s where s.publisher=target and not music_private.blocked_pair(actor,s.publisher)) then raise exception 'Unknown publisher'; end if;
   insert into music_private.follows(fan,publisher) values(actor,target) on conflict do nothing;
  when 'unfollow' then delete from music_private.follows where fan=actor and publisher=target;
  when 'publish' then
   perform pg_advisory_xact_lock(hashtextextended(actor::text,42));
   if (select count(*) from music_private.playlists where curator=actor)>=20
    or tracks is null or array_ndims(tracks)<>1 or cardinality(tracks)<1 or cardinality(tracks)>50
    or cardinality(tracks)<>(select count(distinct t) from unnest(tracks) t)
    or cardinality(tracks)<>(select count(*) from music_private.catalog s where s.id=any(tracks)
      and ((s.curated and not exists(select from music_private.songs o where o.id=s.id))
       or (not s.curated and not music_private.blocked_pair(actor,s.publisher) and not exists(select from music_private.picks p where p.id=s.id))))
    then raise exception 'Check playlist limits and availability'; end if;
   insert into music_private.playlists(curator,title,tracks) values(actor,btrim(name),tracks) returning id into result;
  when 'remove' then
   delete from music_private.playlists where id=target and curator=actor;
   if not found then raise exception 'Playlist unavailable'; end if;
  else raise exception 'Unknown action';
 end case;
 return result;
end
$$;
revoke all on function public.music_library(), public.music_action(text,uuid,text,uuid[]) from public,anon,authenticated;
grant execute on function public.music_library() to anon,authenticated;
grant execute on function public.music_action(text,uuid,text,uuid[]) to authenticated;
NOTIFY pgrst, 'reload schema';
