-- Record already-applied, founder-approved direct proof submission write containment.
-- Preserve existing owner/host reads, RLS policies and service-role operation.
-- Native direct pending submission is also held because it bypasses the
-- current backend validateUniqueProof and source/attribution checks.
-- Existing legitimate submissions are not deleted, changed or reclassified.
BEGIN;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
ON TABLE public.proof_submissions
FROM PUBLIC, anon, authenticated;
COMMIT;
