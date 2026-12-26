-- Restrict private notification delivery queue to trusted backend and cron roles.
-- Coupon trigger and expiry-warning routine are managed separately; preserve service role.
ALTER TABLE public.email_notification_queue ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.email_notification_queue FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_pending_email_notifications(integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_email_sent(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.mark_email_failed(uuid,text) FROM PUBLIC, anon, authenticated;

