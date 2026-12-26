-- Existing internal coupon state remains service-owned; no new rules or records.
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertiser_coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertiser_coupon_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.advertiser_coupon_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_cron_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL PRIVILEGES ON TABLE public.coupons,
    public.coupon_usage,
    public.advertiser_coupons,
    public.advertiser_coupon_assignments,
    public.advertiser_coupon_redemptions,
    public.coupon_cron_logs,
    public.coupon_analytics,
    public.unified_coupons
    FROM PUBLIC, anon, authenticated;

-- Keep existing explicit service execution grants. These are ordinary callable
-- invoker routines; no trigger function or SECURITY DEFINER is changed.
REVOKE ALL PRIVILEGES ON FUNCTION public.assign_leaderboard_coupons(text,integer),
    public.assign_leaderboard_coupons_with_logging(text,integer),
    public.check_content_engagement_coupons(uuid,uuid,text),
    public.track_content_engagement(uuid,uuid,text,jsonb),
    public.queue_expiry_warning_emails()
    FROM PUBLIC, anon, authenticated;
