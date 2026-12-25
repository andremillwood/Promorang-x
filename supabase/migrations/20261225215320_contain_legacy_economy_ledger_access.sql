-- Preserve existing actor-scoped legacy read contracts, keep writes server controlled.
ALTER TABLE public.creator_rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.growth_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dynamic_points_ledger ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.creator_rewards, public.growth_ledger, public.dynamic_points_ledger FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.creator_rewards, public.growth_ledger TO authenticated;
CREATE POLICY "Creator reads own reward entries" ON public.creator_rewards FOR SELECT TO authenticated USING (creator_id = (SELECT auth.uid()));
CREATE POLICY "Member reads own growth ledger entries" ON public.growth_ledger FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()));
