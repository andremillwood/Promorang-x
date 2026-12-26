-- DO NOT APPLY without explicit separate approval: restores prior exposure.
ALTER TABLE public.email_notification_queue DISABLE ROW LEVEL SECURITY;
GRANT ALL ON TABLE public.email_notification_queue TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.get_pending_email_notifications(integer),public.mark_email_sent(uuid),public.mark_email_failed(uuid,text) TO PUBLIC,anon,authenticated;

