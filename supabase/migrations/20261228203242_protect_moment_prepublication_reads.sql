-- Restrictive policy intersects all existing permissive SELECT/ALL policies.
-- Preserve current owner/organizer and canonical non-revoked admin access.
CREATE POLICY moments_prepublication_read_guard ON public.moments
AS RESTRICTIVE FOR SELECT TO anon, authenticated
USING (
  status::text NOT IN ('draft','submitted','reviewed')
  OR (
    auth.uid() IS NOT NULL
    AND (host_id = auth.uid() OR organizer_id = auth.uid() OR public.check_is_admin())
  )
);
