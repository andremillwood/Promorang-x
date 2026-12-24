-- Forward repair of the established mobile safety report contract.
-- Do not replay the bundled historical migration or recreate user_blocks.
CREATE TABLE IF NOT EXISTS public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('moment', 'content', 'product', 'offer', 'piece', 'user')),
  target_id text NOT NULL,
  reported_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reason text NOT NULL CHECK (reason IN ('spam', 'harassment', 'hate', 'nudity', 'violence', 'dangerous', 'fraud', 'intellectual_property', 'other')),
  details text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewing', 'actioned', 'dismissed')),
  source text NOT NULL DEFAULT 'mobile_feed',
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolution_notes text
);

CREATE INDEX IF NOT EXISTS idx_content_reports_review_queue
  ON public.content_reports (status, created_at);
CREATE INDEX IF NOT EXISTS idx_content_reports_target
  ON public.content_reports (target_type, target_id);

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;

-- Authenticated reporters may read their own report, but cannot read reports
-- submitted by others or supply moderation fields. The existing backend
-- may create and process reports with the service role.
REVOKE ALL ON TABLE public.content_reports FROM PUBLIC, anon, authenticated;
GRANT SELECT (id, reporter_user_id, target_type, target_id, reported_user_id, reason, details, status, source, created_at)
  ON TABLE public.content_reports TO authenticated;
GRANT INSERT (reporter_user_id, target_type, target_id, reported_user_id, reason, details)
  ON TABLE public.content_reports TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.content_reports TO service_role;

DROP POLICY IF EXISTS "Users can create reports" ON public.content_reports;
CREATE POLICY "Users can create reports"
  ON public.content_reports FOR INSERT TO authenticated
  WITH CHECK (
    (SELECT auth.uid()) = reporter_user_id
    AND status = 'pending'
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
    AND resolution_notes IS NULL
  );

DROP POLICY IF EXISTS "Users can read own reports" ON public.content_reports;
CREATE POLICY "Users can read own reports"
  ON public.content_reports FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = reporter_user_id);

COMMENT ON TABLE public.content_reports IS 'User-submitted UGC safety reports for moderation. User access is restricted to own reports and submission fields.';
NOTIFY pgrst, 'reload schema';
