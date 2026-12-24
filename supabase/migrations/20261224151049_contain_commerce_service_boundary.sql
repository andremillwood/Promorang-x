-- P0 commerce access: retain existing business contracts and service operations.
-- Browser reads remain scoped to the account; system state changes remain server-owned.
-- No data changes or payment operations are performed by this migration.
ALTER TABLE public.stripe_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_event_processing ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stripe_payment_intents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.commerce_inventory_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_settlement_ledger ENABLE ROW LEVEL SECURITY;

-- Existing frontend does not require direct reads of provider webhook payloads,
-- reservations, or settlement internals.
REVOKE ALL ON TABLE
  public.stripe_events, public.stripe_event_processing, public.stripe_webhook_events,
  public.commerce_inventory_reservations, public.merchant_settlement_ledger,
  public.stripe_payment_intents
  FROM PUBLIC, anon, authenticated;

-- Preserve the original intended customer-visible payment-intent read contract.
GRANT SELECT ON TABLE public.stripe_payment_intents TO authenticated;
DROP POLICY IF EXISTS "Only admins can view webhook events" ON public.stripe_webhook_events;
DROP POLICY IF EXISTS "System can manage webhook events" ON public.stripe_webhook_events;
DROP POLICY IF EXISTS "System can manage all payment intents" ON public.stripe_payment_intents;
DROP POLICY IF EXISTS "Users can view their own payment intents" ON public.stripe_payment_intents;
CREATE POLICY stripe_intent_owner_read ON public.stripe_payment_intents
  AS PERMISSIVE FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));
CREATE POLICY stripe_intent_owner_boundary ON public.stripe_payment_intents
  AS RESTRICTIVE FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- The existing backend requires verified identity and uses the service client;
-- the browser does not invoke these privileged order transitions directly.
REVOKE ALL ON FUNCTION
  public.reserve_commerce_order(uuid,jsonb,text,integer),
  public.capture_commerce_order(uuid,text,text),
  public.capture_direct_commerce_order(uuid,text,text,text,text,numeric,numeric,jsonb),
  public.release_commerce_order(uuid,text)
  FROM PUBLIC, anon, authenticated;
ALTER FUNCTION public.reserve_commerce_order(uuid,jsonb,text,integer) SET search_path = '';
ALTER FUNCTION public.capture_commerce_order(uuid,text,text) SET search_path = '';
ALTER FUNCTION public.capture_direct_commerce_order(uuid,text,text,text,text,numeric,numeric,jsonb) SET search_path = '';
ALTER FUNCTION public.release_commerce_order(uuid,text) SET search_path = '';

NOTIFY pgrst, 'reload schema';
