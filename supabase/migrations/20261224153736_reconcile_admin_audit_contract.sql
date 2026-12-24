-- Forward repair of the existing administration audit contract.
-- Keep authorization based on the canonical active role assignments.
CREATE OR REPLACE FUNCTION public.is_claimable_page_admin(p_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT p_user_id IS NOT NULL
    AND p_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.user_roles AS ur
      WHERE ur.user_id = p_user_id
        AND ur.revoked_at IS NULL
        AND ur.role::text IN ('admin', 'master_admin')
    );
$$;

REVOKE ALL ON FUNCTION public.is_claimable_page_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_claimable_page_admin(uuid) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.is_platform_staff(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_staff(uuid) TO authenticated, service_role;

-- Keep the earlier review RPC signature as a compatibility wrapper so the
-- existing reviewed four-parameter procedure remains the single implementation.
CREATE OR REPLACE FUNCTION public.admin_review_page_ownership(
  p_claim_id uuid, p_decision text, p_review_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT public.admin_review_page_ownership(p_claim_id, p_decision, p_review_note, NULL::text);
$$;

REVOKE ALL ON FUNCTION public.admin_create_claimable_page(text,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_create_claimable_page(text,text,jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_review_page_ownership(uuid,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_page_ownership(uuid,text,text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_review_page_ownership(uuid,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_review_page_ownership(uuid,text,text,text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.request_page_ownership(uuid,text,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_page_ownership(uuid,text,jsonb) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.list_my_claimable_pages() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_my_claimable_pages() TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.claim_page_ownership(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_page_ownership(uuid) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text,
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_created
  ON public.admin_audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_actor
  ON public.admin_audit_log(actor_id, created_at DESC);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
-- Audit reads are served by the existing master-admin guarded backend endpoint.
-- Authorization at individual audited operations stays in their existing RPCs.
-- Keep audit history append-only for backend roles; no direct client grants.
DROP POLICY IF EXISTS "Platform admins can read admin audit log" ON public.admin_audit_log;
REVOKE ALL ON TABLE public.admin_audit_log FROM PUBLIC, anon, authenticated, service_role;
GRANT SELECT, INSERT ON TABLE public.admin_audit_log TO service_role;

COMMENT ON TABLE public.admin_audit_log IS 'Administration and ownership operation audit trail; server-side append-only access.';
NOTIFY pgrst, 'reload schema';
