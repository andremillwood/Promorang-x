-- SYNTHETIC FIXTURE ONLY; never restore unsafe production EXECUTE grants.
GRANT EXECUTE ON FUNCTION public.credit_user_earning(uuid,text,numeric,text,text,uuid,jsonb),
  public.award_direct_referral_commission(uuid,text,numeric,text,uuid,text,jsonb)
  TO anon, authenticated;
