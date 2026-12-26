-- Record the already-applied content and Pioneer point client write containment.
-- Preserve existing SELECT and service-role permissions; no historical row changes.
BEGIN;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
ON TABLE public.content_items, public.content_pieces
FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.record_pioneer_points(text,uuid,text,text,text,text,text,jsonb)
FROM PUBLIC, anon, authenticated;
COMMIT;
