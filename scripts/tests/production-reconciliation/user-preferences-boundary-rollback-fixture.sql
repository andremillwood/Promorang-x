-- SYNTHETIC FIXTURE ONLY. Do not restore unsafe production client privileges.
DROP POLICY user_preferences_update_own ON public.user_preferences;
DROP POLICY user_preferences_read_own ON public.user_preferences;
ALTER TABLE public.user_preferences DISABLE ROW LEVEL SECURITY;
GRANT ALL PRIVILEGES ON TABLE public.user_preferences TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_user_preferences(uuid,text,text,text,text,text,numeric,numeric,integer,boolean,text[],text[],text[],boolean,text)
  TO PUBLIC, anon;
