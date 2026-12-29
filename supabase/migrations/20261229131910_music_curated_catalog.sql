begin;
create table music_private.artists(
 id uuid primary key default gen_random_uuid(),
 credit text not null, channel text unique not null,
 manager uuid references auth.users on delete set null
);
create table music_private.picks(
 id uuid primary key default gen_random_uuid(),
 artist_id uuid not null references music_private.artists,
 title text not null, genre text not null,
 video text unique not null check(video~'^[A-Za-z0-9_-]{11}$'),
 checked_at timestamptz not null default now(), visible boolean not null default false
);
create table music_private.artist_requests(
 artist_id uuid references music_private.artists, member uuid references auth.users on delete cascade,
 evidence text not null check(length(evidence)<=400 and evidence~'^https://[^[:space:]]+$'),
 requested_at timestamptz not null default now(),
 status text not null default 'pending' check(status in ('pending','approved','declined')),
 primary key(artist_id,member)
);
create table music_private.pick_votes(
 voter uuid references auth.users on delete cascade, song uuid references music_private.picks on delete cascade,
 week date, primary key(week,song,voter)
);
alter table music_private.artists enable row level security;
alter table music_private.picks enable row level security;
alter table music_private.artist_requests enable row level security;
alter table music_private.pick_votes enable row level security;
create index on music_private.artist_requests(member);
create index on music_private.picks(artist_id);
create view music_private.catalog as
 select s.*, false as curated, null::uuid as manager from music_private.songs s
 union all
 select p.id,p.title,a.id,p.checked_at,null::timestamptz,a.credit,p.genre,
 'https://www.youtube.com/watch?v='||p.video,
 'https://i.ytimg.com/vi/'||p.video||'/hqdefault.jpg',null::uuid,true,a.manager
 from music_private.picks p join music_private.artists a on a.id=p.artist_id where p.visible;
-- Only an operator in the private schema can record an independently verified decision.
create function music_private.review_artist(a uuid,m uuid,approve boolean)
returns void language plpgsql set search_path='' as $$
begin
 perform 1 from music_private.artists where id=a and manager is null for update;
 if not found or approve is null then raise exception 'Unavailable'; end if;
 update music_private.artist_requests set status=case when approve then 'approved' else 'declined' end
 where artist_id=a and member=m and status='pending';
 if not found then raise exception 'Unknown request'; end if;
 if approve then
   update music_private.artists set manager=m where id=a;
   update music_private.artist_requests set status='declined' where artist_id=a and status='pending';
 end if;
end $$;
revoke all on function music_private.review_artist(uuid,uuid,boolean) from public,anon,authenticated;
create or replace function public.music_library()
returns jsonb language sql stable security definer set search_path='' as $$
with clock as (
  select (date_trunc('week',timezone('America/Jamaica',now())+interval '3 days')-interval '3 days')::date as friday
), songs as materialized (select * from music_private.catalog),
scores as (
  select song,count(*) votes,bool_or(voter=auth.uid()) voted
  from (select voter,song,week from music_private.votes union all select voter,song,week from music_private.pick_votes) v,clock where week=friday group by song
)
select jsonb_build_object(
  'week',friday,
  'songs',coalesce((select jsonb_agg(to_jsonb(s) || jsonb_build_object(
    'request_status',(select r.status from music_private.artist_requests r where r.member=auth.uid() and r.artist_id=s.publisher and s.curated),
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

create or replace function public.music_action(action text, target uuid default null,
  name text default null, tracks uuid[] default null)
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
      if exists(select from music_private.picks where id=target and visible) then
        insert into music_private.pick_votes values(actor,target,friday) on conflict do nothing;
        return target;
      end if;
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
        or cardinality(tracks)<>(select count(*) from music_private.catalog where id=any(tracks))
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
