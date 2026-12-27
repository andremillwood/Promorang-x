-- Draft, not applied: preserve server-only subscription allocation.
-- Current production ACL explicitly grants EXECUTE to service_role and function owner.
REVOKE EXECUTE ON FUNCTION public.apply_participant_subscription_payment(uuid,text,numeric,text,text,text,text,jsonb)
  FROM PUBLIC, anon, authenticated;
