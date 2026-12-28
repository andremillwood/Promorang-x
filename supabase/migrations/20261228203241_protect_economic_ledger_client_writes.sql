-- Preserve the existing RLS read policies and service authority; prevent direct client value mutations.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON TABLE
  public.moment_economics, public.moment_ledger,
  public.gem_purchase_fulfillments, public.gem_funding_balances,
  public.participant_subscription_allocations, public.promoshare_revenue_ledger,
  public.user_participant_tier_status, public.ecosystem_pool_ledger
FROM PUBLIC, anon, authenticated;
