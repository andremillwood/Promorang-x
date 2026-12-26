-- Restore the original service-only earned-value and referral award boundaries.
-- Existing trusted callers and transaction-triggered referral behavior remain unchanged.
REVOKE ALL PRIVILEGES ON FUNCTION public.credit_user_earning(uuid,text,numeric,text,text,uuid,jsonb),
  public.award_direct_referral_commission(uuid,text,numeric,text,uuid,text,jsonb)
  FROM PUBLIC, anon, authenticated;
