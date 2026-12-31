-- PRIVATE REVIEW DRAFT; no production application or migration ledger entry.
-- Scope: server-only participation inserts and access unlock issuance.
-- Live read-only metadata: only the authenticated self-INSERT policy remains;
-- SELECT policy is independent. No SELECT/UPDATE/DELETE grants changed.
begin;
drop policy if exists "Users can join moments" on public.moment_participants;
revoke insert on table public.moment_participants from public, anon, authenticated;
grant insert on table public.moment_participants to service_role;

-- The exact existing SECURITY DEFINER signature is deliberately preserved.
-- The service calls this after its access quote and economic checks.
revoke execute on function public.record_access_unlock(uuid,text,text,text,integer,text,jsonb)
  from public, anon, authenticated;
grant execute on function public.record_access_unlock(uuid,text,text,text,integer,text,jsonb)
  to service_role;
commit;
