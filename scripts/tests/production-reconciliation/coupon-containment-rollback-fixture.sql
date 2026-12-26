-- SYNTHETIC rollback proof only. Restores prior broad access; do not execute
-- in production without separate explicit authorization and risk review.
ALTER TABLE public.coupons DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertiser_coupons DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertiser_coupon_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertiser_coupon_redemptions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_cron_logs DISABLE ROW LEVEL SECURITY;
GRANT ALL PRIVILEGES ON TABLE public.coupons,
    public.coupon_usage,
    public.advertiser_coupons,
    public.advertiser_coupon_assignments,
    public.advertiser_coupon_redemptions,
    public.coupon_cron_logs,
    public.coupon_analytics,
    public.unified_coupons TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.assign_leaderboard_coupons(text,integer),
    public.assign_leaderboard_coupons_with_logging(text,integer),
    public.check_content_engagement_coupons(uuid,uuid,text),
    public.track_content_engagement(uuid,uuid,text,jsonb),
    public.queue_expiry_warning_emails() TO PUBLIC, anon, authenticated;
