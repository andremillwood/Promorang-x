-- The public response contains active song Releases only. No tracking or reward writes.
begin;
create schema if not exists music_private;
revoke all on schema music_private from public,anon,authenticated;
create table music_private.votes (
  voter uuid references auth.users on delete cascade,
  song uuid references public.content_distribution_campaigns(id) on delete cascade,
  week date not null, primary key(week,song,voter)
);
create table music_private.playlists (
  id uuid primary key default gen_random_uuid(),
  curator uuid not null references auth.users on delete cascade,
  title text not null check(char_length(btrim(title)) between 1 and 60),
  tracks uuid[] not null check(cardinality(tracks) between 1 and 50),
  created_at timestamptz not null default now()
);
create index on music_private.playlists(curator);
create table music_private.follows (
  fan uuid references auth.users on delete cascade,
  publisher uuid references auth.users on delete cascade,
  primary key(fan,publisher)
);
alter table music_private.votes enable row level security;
alter table music_private.playlists enable row level security;
alter table music_private.follows enable row level security;

create view music_private.songs as
select c.id, c.title, c.owner_id publisher, c.created_at, c.ends_at,
  nullif(btrim(c.metadata->>'creator'),'') artist,
  nullif(lower(btrim(c.metadata->>'genre')),'') genre, a.target_url url, a.media_url cover,
  c.linked_moment_id moment
from public.content_distribution_campaigns c
join lateral (
  select target_url, media_url from public.content_distribution_assets
  where campaign_id=c.id and status='active' and target_url like 'https://%'
  order by id limit 1
) a on true
where c.status='active' and c.metadata->>'release_kind'='song'
  and (c.starts_at is null or c.starts_at<=now())
  and (c.ends_at is null or c.ends_at>now());

create function public.music_library()
returns jsonb language sql stable security definer set search_path='' as $$
with clock as (
  select (date_trunc('week',timezone('America/Jamaica',now())+interval '3 days')-interval '3 days')::date as friday
), songs as materialized (select * from music_private.songs),
scores as (
  select song,count(*) votes,bool_or(voter=auth.uid()) voted
  from music_private.votes,clock where week=friday group by song
)
select jsonb_build_object(
  'week',friday,
  'songs',coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object(
    'votes',coalesce(votes,0),'voted',coalesce(voted,false),'following',f.fan is not null
  ) order by s.created_at desc,s.id)
  from songs s left join scores on scores.song=s.id
  left join music_private.follows f on f.publisher=s.publisher and f.fan=auth.uid()),'[]'),
  'lists',coalesce((select jsonb_agg(jsonb_build_object(
    'id',p.id,'title',p.title,'mine',coalesce(p.curator=auth.uid(),false),
    'tracks',array(select t from unnest(p.tracks) t where t in (select id from songs))
  ) order by p.created_at desc) from music_private.playlists p
  where p.curator=auth.uid() or p.tracks && array(select id from songs)),'[]')
) from clock
$$;

create function public.music_action(action text, target uuid default null,
  name text default null, tracks uuid[] default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare
  actor uuid := auth.uid();
  result uuid := target;
  friday date := (date_trunc('week',timezone('America/Jamaica',now())+interval '3 days')-interval '3 days')::date;
begin
  if actor is null then raise exception 'Sign in required'; end if;
  case action
    when 'vote' then
      if not exists(select from music_private.songs where id=target) then raise exception 'Inactive song'; end if;
      insert into music_private.votes values(actor,target,friday) on conflict do nothing;
    when 'follow' then
      if not exists(select from music_private.songs where publisher=target) then raise exception 'Unknown publisher'; end if;
      insert into music_private.follows values(actor,target) on conflict do nothing;
    when 'unfollow' then delete from music_private.follows where fan=actor and publisher=target;
    when 'publish' then
      perform pg_advisory_xact_lock(hashtextextended(actor::text,42));
      if (select count(*) from music_private.playlists where curator=actor)>=20
        or array_ndims(tracks)<>1 or cardinality(tracks)>50
        or cardinality(tracks)<>(select count(*) from music_private.songs where id=any(tracks))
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
commit;
