-- Record already-applied, founder-approved legacy proof review RPC containment.
-- Hold the legacy SECURITY DEFINER RPC until canonical roles, pending-state
-- transition, owner/Moment linkage, reward idempotency and native error path
-- are independently verified. Preserve service_role and owner permission.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.review_moment_proof(uuid,text)
FROM PUBLIC, anon, authenticated;
COMMIT;
