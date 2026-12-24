-- P1 production reconciliation bundle: restore the two absent canonical privacy-scoped objects.
-- Sources: existing 202609080001_promocard_member_aims.sql and 20260920023000_participant_preference_signals.sql.
-- Exact bundle for reviewed connector migration and local role tests. The two original historical files remain unchanged.
-- Apply only to catalog-verified compatible target; record actual migration version in the reconciliation register.
-- Interest that aims a member PromoCard. Not a balance and not a second unlock table.
-- Unlock still lives on discovery_card_unlocks. This only remembers what the card is watching.

CREATE TABLE IF NOT EXISTS public.promocard_member_aims (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  aim text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT promocard_member_aims_known CHECK (
    aim IN ('kingston-after-dark', 'barbican', 'food', 'tonight')
  )
);

ALTER TABLE public.promocard_member_aims ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.promocard_member_aims FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.promocard_member_aims TO service_role;

CREATE TABLE IF NOT EXISTS public.participant_preference_signals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  object_type text NOT NULL,
  object_key text NOT NULL,
  label text,
  signal_type text NOT NULL CHECK (signal_type IN ('more_like_this','not_for_me','motivation')),
  source_surface text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, object_type, object_key)
);

ALTER TABLE public.participant_preference_signals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "preference_signals_select_own" ON public.participant_preference_signals;
CREATE POLICY "preference_signals_select_own"
  ON public.participant_preference_signals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "preference_signals_insert_own" ON public.participant_preference_signals;
CREATE POLICY "preference_signals_insert_own"
  ON public.participant_preference_signals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "preference_signals_update_own" ON public.participant_preference_signals;
CREATE POLICY "preference_signals_update_own"
  ON public.participant_preference_signals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "preference_signals_delete_own" ON public.participant_preference_signals;
CREATE POLICY "preference_signals_delete_own"
  ON public.participant_preference_signals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

COMMENT ON TABLE public.participant_preference_signals IS
  'Private participant taste/motivation signals. These records personalize PROMORANG and MUST NOT be counted as public Wants unless a separate explicit demand action is recorded.';

-- PostgREST grants must be explicit. RLS contains all direct authenticated
-- reads/writes to their owner; do not grant TRUNCATE, REFERENCES or TRIGGER.
REVOKE ALL ON public.participant_preference_signals FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.participant_preference_signals TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.participant_preference_signals TO service_role;

-- Existing aims intentionally use the backend authenticated route only.
-- No browser-role grants and no public policies.
REVOKE ALL ON public.promocard_member_aims FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE ON public.promocard_member_aims TO service_role;

NOTIFY pgrst, 'reload schema';
