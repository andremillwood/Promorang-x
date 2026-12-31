-- PRIVATE REVIEW ONLY; restoring the pre-change grants reopens confirmed
-- authority defects. Prefer a forward repair; rollback requires separate approval.
begin;
grant insert on table public.moment_participants to anon, authenticated;
create policy "Users can join moments" on public.moment_participants
  for insert to authenticated with check (auth.uid() = user_id);
grant execute on function public.record_access_unlock(uuid,text,text,text,integer,text,jsonb)
  to public, anon, authenticated, service_role;
commit;
