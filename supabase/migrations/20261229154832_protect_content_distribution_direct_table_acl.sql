-- Candidate only. Raw Content Distribution tables are service-owned.
-- Preserve existing RLS policies, all service_role grants, and scoped RPC/API paths.
REVOKE ALL PRIVILEGES ON TABLE
  public.content_distribution_campaigns,
  public.content_distribution_assets,
  public.content_distribution_actions,
  public.content_distribution_user_stats,
  public.content_distribution_reward_ledger
FROM PUBLIC, anon, authenticated;
NOTIFY pgrst, 'reload schema';
