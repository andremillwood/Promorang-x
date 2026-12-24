-- Restore the established request-only account deletion intake. This migration
-- performs no deletion, credential modification, or external communication.
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  email text NOT NULL,
  source text NOT NULL DEFAULT 'mobile' CHECK (source IN ('mobile', 'web', 'support')),
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verifying', 'processing', 'completed', 'cancelled', 'rejected')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  acknowledged_at timestamptz,
  completed_at timestamptz,
  retention_notes text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_account_deletion_requests_email
  ON public.account_deletion_requests (lower(email), requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_account_deletion_requests_status
  ON public.account_deletion_requests (status, requested_at);
CREATE INDEX IF NOT EXISTS idx_account_deletion_requests_user
  ON public.account_deletion_requests (user_id, requested_at DESC)
  WHERE user_id IS NOT NULL;

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.account_deletion_requests FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT (id, user_id, status, requested_at, acknowledged_at, completed_at)
  ON TABLE public.account_deletion_requests TO authenticated;
GRANT SELECT, UPDATE ON TABLE public.account_deletion_requests TO service_role;
DROP POLICY IF EXISTS "Users can read own deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Users can read own deletion requests"
  ON public.account_deletion_requests FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can create own deletion requests" ON public.account_deletion_requests;

-- The existing API provides the authenticated actor and verified email, then
-- calls this service-only request RPC. Anonymous web intake is kept separate
-- from verified member receipts. A duplicate request returns the prior receipt,
-- not another queue entry. No account is deleted or modified by this function.
CREATE OR REPLACE FUNCTION public.submit_account_deletion_request(
  p_user_id uuid, p_email text, p_source text, p_reason text DEFAULT NULL
)
RETURNS TABLE(id uuid, status text, requested_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_email text := lower(trim(coalesce(p_email, '')));
  v_request public.account_deletion_requests%ROWTYPE;
BEGIN
  IF v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
    OR length(v_email) > 320 THEN
    RAISE EXCEPTION 'A valid email is required' USING ERRCODE = '22023';
  END IF;
  IF p_source IS NULL OR p_source NOT IN ('mobile','web')
    OR (p_source = 'mobile' AND p_user_id IS NULL)
    OR (p_source = 'web' AND p_user_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Invalid deletion request context' USING ERRCODE = '22023';
  END IF;
  IF p_user_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM auth.users u WHERE u.id = p_user_id
        AND lower(trim(u.email)) = v_email AND u.email_confirmed_at IS NOT NULL
    ) THEN
      RAISE EXCEPTION 'A verified account email is required' USING ERRCODE = '42501';
    END IF;
    PERFORM pg_advisory_xact_lock(hashtextextended('deletion:user:' || p_user_id::text, 0));
    SELECT r.* INTO v_request FROM public.account_deletion_requests r
      WHERE r.user_id = p_user_id AND r.status IN ('pending','verifying','processing')
      ORDER BY r.requested_at DESC LIMIT 1 FOR UPDATE;
  ELSE
    PERFORM pg_advisory_xact_lock(hashtextextended('deletion:email:' || v_email, 0));
    SELECT r.* INTO v_request FROM public.account_deletion_requests r
      WHERE r.user_id IS NULL AND r.source = 'web' AND lower(r.email) = v_email
        AND r.status IN ('pending','verifying','processing')
      ORDER BY r.requested_at DESC LIMIT 1 FOR UPDATE;
  END IF;
  IF v_request.id IS NULL THEN
    INSERT INTO public.account_deletion_requests
      (user_id,email,source,reason,acknowledged_at,metadata)
    VALUES
      (p_user_id,v_email,p_source,nullif(left(trim(p_reason),1000),''),now(),
       jsonb_build_object('acknowledgement_window_days',30))
    RETURNING * INTO v_request;
  END IF;
  RETURN QUERY SELECT v_request.id, v_request.status, v_request.requested_at;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_account_deletion_request(uuid,text,text,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.submit_account_deletion_request(uuid,text,text,text) TO service_role;
COMMENT ON TABLE public.account_deletion_requests IS 'Request-only privacy intake; account verification and fulfillment remain separate operations.';
NOTIFY pgrst, 'reload schema';
