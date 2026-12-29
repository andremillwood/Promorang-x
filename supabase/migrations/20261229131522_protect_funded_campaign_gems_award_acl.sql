-- Scope: this exact legacy award RPC only. No functions or data changed.
REVOKE EXECUTE ON FUNCTION public.award_funded_campaign_gems(uuid,uuid,uuid,numeric)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.award_funded_campaign_gems(uuid,uuid,uuid,numeric)
  TO service_role;
NOTIFY pgrst, 'reload schema';
