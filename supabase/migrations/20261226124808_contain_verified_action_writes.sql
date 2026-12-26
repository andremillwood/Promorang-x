-- Keep existing owner-scoped reads and the service path; no records or economic values are changed.
-- The prior public INSERT policy was unconditional and table ACLs granted client writes.
ALTER POLICY "Service can insert actions" ON public.verified_actions TO service_role WITH CHECK (true);
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.verified_actions FROM PUBLIC, anon, authenticated;
