-- Candidate only. Raw paid placement, analytics, click and wildcard public view
-- are not publication/settlement authority. Retain service role and RLS.
REVOKE ALL PRIVILEGES ON TABLE
  public.featured_placements,
  public.active_featured_placements,
  public.featured_placement_analytics,
  public.featured_placement_clicks
FROM PUBLIC, anon, authenticated;
NOTIFY pgrst, 'reload schema';
