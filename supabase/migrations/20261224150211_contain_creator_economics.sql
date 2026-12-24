-- P0: contain creator-economic data and privileged earning transitions.
-- Existing creator dashboard reads its own profile and earnings; all writes and
-- reward rules belong to the server and existing mission-verification trigger.
-- No data mutation, price/rate change, financial transaction, or new ledger.
ALTER TABLE public.creator_economic_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_revenue_share_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_earnings_ledger ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.creator_economic_profiles, public.creator_revenue_share_rules, public.creator_earnings_ledger
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.creator_economic_profiles, public.creator_earnings_ledger TO authenticated;

-- Fail closed even if a later migration introduces additional permissive read policies.
CREATE POLICY creator_economic_profiles_owner_read ON public.creator_economic_profiles
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY creator_economic_profiles_owner_boundary ON public.creator_economic_profiles
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = user_id);
CREATE POLICY creator_earnings_ledger_owner_read ON public.creator_earnings_ledger
  AS PERMISSIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = creator_id);
CREATE POLICY creator_earnings_ledger_owner_boundary ON public.creator_earnings_ledger
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = creator_id);

-- These elevated operations are referenced only by server code or internal
-- triggers, not by the active web/mobile clients. Revoke PUBLIC explicitly.
REVOKE ALL ON FUNCTION
  public.approve_creator_earnings(uuid, uuid),
  public.batch_approve_creator_earnings(uuid, numeric),
  public.calculate_creator_earnings(uuid, public.creator_revenue_source, uuid, uuid, uuid),
  public.get_base_unit_amount(public.creator_revenue_source),
  public.on_mission_attribution_verified(),
  public.record_creator_earnings(uuid, public.creator_revenue_source, integer),
  public.settle_creator_earnings(uuid, uuid)
  FROM PUBLIC, anon, authenticated;

-- Pin the existing SECURITY DEFINER code's lookup path. All its relation,
-- type, and user-defined function references are already schema-qualified.
ALTER FUNCTION public.approve_creator_earnings(uuid, uuid) SET search_path = '';
ALTER FUNCTION public.batch_approve_creator_earnings(uuid, numeric) SET search_path = '';
ALTER FUNCTION public.calculate_creator_earnings(uuid, public.creator_revenue_source, uuid, uuid, uuid) SET search_path = '';
ALTER FUNCTION public.get_base_unit_amount(public.creator_revenue_source) SET search_path = '';
ALTER FUNCTION public.on_mission_attribution_verified() SET search_path = '';
ALTER FUNCTION public.record_creator_earnings(uuid, public.creator_revenue_source, integer) SET search_path = '';
ALTER FUNCTION public.settle_creator_earnings(uuid, uuid) SET search_path = '';

-- Existing service_role grants and bypass remain untouched.
NOTIFY pgrst, 'reload schema';
