-- Reconcile missing interaction tables without changing legacy public.reactions.
create table if not exists public.moment_comments (
  id uuid primary key default gen_random_uuid(),
  moment_id uuid not null references public.moments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid,
  unique(id,moment_id),
  foreign key(parent_id,moment_id) references public.moment_comments(id,moment_id) on delete cascade,
  content text not null check (char_length(btrim(content)) between 1 and 1000),
  is_edited boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.moment_reactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null check (entity_type in ('moment', 'comment')),
  entity_id uuid not null,
  moment_ref uuid generated always as (case when entity_type='moment' then entity_id end) stored references public.moments(id) on delete cascade,
  comment_ref uuid generated always as (case when entity_type='comment' then entity_id end) stored references public.moment_comments(id) on delete cascade,
  reaction_type text not null check (reaction_type in ('❤️', '🔥', '👏', '✨')),
  created_at timestamptz not null default now(),
  unique(user_id, entity_type, entity_id)
);


CREATE TABLE IF NOT EXISTS public.moment_collaborators (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    moment_id UUID NOT NULL REFERENCES public.moments(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    role_type VARCHAR(50) NOT NULL DEFAULT 'talent',
    stage_name VARCHAR(255),
    avatar_url TEXT,
    split_percentage NUMERIC(5,2) DEFAULT 0.00,
    bounty_fee_amount NUMERIC(10,2) DEFAULT 0.00,
    status VARCHAR(50) DEFAULT 'confirmed',
    custom_promo_code VARCHAR(50),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_moment_collaborators_moment_id ON public.moment_collaborators(moment_id);
CREATE INDEX IF NOT EXISTS idx_moment_collaborators_user_id ON public.moment_collaborators(user_id);
CREATE INDEX IF NOT EXISTS idx_moment_collaborators_role_type ON public.moment_collaborators(role_type);


CREATE TABLE IF NOT EXISTS public.saved_moments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  moment_id UUID NOT NULL REFERENCES public.moments(id) ON DELETE CASCADE,
  collection_name TEXT NOT NULL DEFAULT 'Saved',
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, moment_id)
);
create index if not exists moment_comments_time on public.moment_comments(moment_id,created_at);
create index if not exists moment_comments_parent_idx on public.moment_comments(parent_id);
create index if not exists moment_reactions_target on public.moment_reactions(entity_id,entity_type);
create index if not exists saved_moments_target on public.saved_moments(moment_id);

alter table public.saved_moments enable row level security;
revoke all on public.saved_moments from public, anon, authenticated;
grant all on public.saved_moments to service_role;
alter table public.moment_comments enable row level security;
revoke all on public.moment_comments from public, anon, authenticated;
grant all on public.moment_comments to service_role;
alter table public.moment_collaborators enable row level security;
revoke all on public.moment_collaborators from public, anon, authenticated;
grant all on public.moment_collaborators to service_role;
alter table public.moment_reactions enable row level security;
revoke all on public.moment_reactions from public, anon, authenticated;
grant all on public.moment_reactions to service_role;
grant select,delete,insert(user_id,moment_id,collection_name,notes),update(collection_name,notes) on public.saved_moments to authenticated;
create policy own_saves on public.saved_moments for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid() and exists (select 1 from public.moments m where m.id=saved_moments.moment_id and ((m.is_active and m.visibility = 'open' and m.status not in ('draft','cancelled')) or (m.host_id=auth.uid() or m.organizer_id=auth.uid()))));

grant select on public.moment_comments to anon,authenticated;
grant insert(user_id,moment_id,content,parent_id),delete on public.moment_comments to authenticated;
create policy read_wall on public.moment_comments for select using (exists (select 1 from public.moments m where m.id=moment_comments.moment_id and ((m.is_active and m.visibility = 'open' and m.status not in ('draft','cancelled')) or (m.host_id=auth.uid() or m.organizer_id=auth.uid()))));
create policy post_wall on public.moment_comments for insert to authenticated with check (user_id=auth.uid() and exists (select 1 from public.moments m where m.id=moment_comments.moment_id and ((m.is_active and m.visibility = 'open' and m.status not in ('draft','cancelled')) or (m.host_id=auth.uid() or m.organizer_id=auth.uid())) and ((m.host_id=auth.uid() or m.organizer_id=auth.uid()) or exists (select 1 from public.moment_participants p where p.moment_id=m.id and p.user_id=auth.uid() and p.status::text in ('joined','checked_in','confirmed','attended')))));
create policy delete_own on public.moment_comments for delete to authenticated using (user_id=auth.uid());

grant select(id,moment_id,user_id,name,stage_name,role_type,avatar_url,status,custom_promo_code) on public.moment_collaborators to anon,authenticated;
grant insert,update,delete on public.moment_collaborators to authenticated;
create policy read_lineup on public.moment_collaborators for select using (status='confirmed' and exists (select 1 from public.moments m where m.id=moment_collaborators.moment_id and ((m.is_active and m.visibility = 'open' and m.status not in ('draft','cancelled')) or (m.host_id=auth.uid() or m.organizer_id=auth.uid()))));
create policy manage_lineup on public.moment_collaborators for all to authenticated using (exists(select from public.moments m where m.id=moment_collaborators.moment_id and (m.host_id=auth.uid() or m.organizer_id=auth.uid())));

grant select on public.moment_reactions to anon,authenticated;
grant insert(user_id,entity_type,entity_id,reaction_type),update(user_id,entity_type,entity_id,reaction_type),delete on public.moment_reactions to authenticated;
create policy view_reactions on public.moment_reactions for select using (exists (select 1 from public.moments m where m.id=moment_ref and ((m.is_active and m.visibility = 'open' and m.status not in ('draft','cancelled')) or (m.host_id=auth.uid() or m.organizer_id=auth.uid()))) or exists(select from public.moment_comments c where c.id=comment_ref));
create policy own_reactions on public.moment_reactions for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid() and exists (select 1 from public.moments m where m.id=case when entity_type='moment' then entity_id else (select c.moment_id from public.moment_comments c where c.id=entity_id) end and ((m.is_active and m.visibility = 'open' and m.status not in ('draft','cancelled')) or (m.host_id=auth.uid() or m.organizer_id=auth.uid())) and ((m.host_id=auth.uid() or m.organizer_id=auth.uid()) or exists (select 1 from public.moment_participants p where p.moment_id=m.id and p.user_id=auth.uid() and p.status::text in ('joined','checked_in','confirmed','attended')))));

alter publication supabase_realtime add table public.moment_comments,public.moment_reactions;
-- Check required columns and grants without reading any member rows.
create or replace function public.moment_schema_ready_v1() returns boolean
language sql stable security invoker set search_path = '' as $body$
  select bool_and(coalesce(has_column_privilege(r.role_name::name, to_regclass('public.'||r.rel), a.attnum, 'SELECT'),false))
  from (values
    ('anon','profiles','user_id display_name avatar_url created_at'),
    ('anon','moment_comments','id moment_id user_id parent_id content created_at updated_at'),
    ('anon','moment_collaborators','id moment_id user_id name stage_name role_type avatar_url status custom_promo_code'),
    ('anon','moment_reactions','entity_type entity_id reaction_type user_id'),
    ('authenticated','saved_moments','id moment_id user_id collection_name created_at')
  ) r(role_name,rel,cols)
  cross join lateral unnest(string_to_array(r.cols,' ')) col
  left join pg_catalog.pg_attribute a on a.attrelid=to_regclass('public.'||r.rel) and a.attname=col and not a.attisdropped
$body$;
grant execute on function public.moment_schema_ready_v1() to anon,authenticated;
notify pgrst,'reload schema';
