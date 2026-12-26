-- Preserve verified owner preference reads/updates and existing actor-bound creation.
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.user_preferences FROM PUBLIC, anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.user_preferences TO authenticated;

CREATE POLICY user_preferences_read_own
  ON public.user_preferences FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);

CREATE POLICY user_preferences_update_own
  ON public.user_preferences FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

-- Existing authenticated and service execution grants remain unchanged.
REVOKE EXECUTE ON FUNCTION public.upsert_user_preferences(uuid,text,text,text,text,text,numeric,numeric,integer,boolean,text[],text[],text[],boolean,text)
  FROM PUBLIC, anon;
