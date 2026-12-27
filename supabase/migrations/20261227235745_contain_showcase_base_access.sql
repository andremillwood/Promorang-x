-- PRIVATE PROPOSAL. Requires separate exact founder approval.
-- Preserve existing records, the consent-filtered creator projection and service-role access.
-- The base showcase contains private location, identifiers, preferences, internal counters and timestamps.
REVOKE ALL ON TABLE public.user_profile_showcases FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_profile_showcases TO authenticated;
GRANT INSERT (user_id, headline, bio, is_public), UPDATE (headline, bio, is_public) ON TABLE public.user_profile_showcases TO authenticated;
DROP POLICY "Public showcases visible" ON public.user_profile_showcases;
-- Existing "Users manage own showcase" policy still permits only the owner; table above has no DELETE or TRUNCATE grant.
ALTER TABLE public.user_profile_showcases ALTER COLUMN allow_moment_discovery SET DEFAULT false;
-- Require canonical identity before explicit publication; draft editing/withdrawal remain possible.
CREATE POLICY "Showcase publish requires canonical identity on insert" ON public.user_profile_showcases
  AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (
    is_public IS NOT TRUE OR EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.user_id=auth.uid()
      AND lower(btrim(p.username)) ~ '^[a-z0-9][a-z0-9_.-]{0,63}$'
    )
  );
CREATE POLICY "Showcase publish requires canonical identity on update" ON public.user_profile_showcases
  AS RESTRICTIVE FOR UPDATE TO authenticated USING (true) WITH CHECK (
    is_public IS NOT TRUE OR EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.user_id=auth.uid()
      AND lower(btrim(p.username)) ~ '^[a-z0-9][a-z0-9_.-]{0,63}$'
    )
  );
