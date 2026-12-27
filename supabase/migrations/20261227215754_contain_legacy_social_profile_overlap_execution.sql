-- Scoped containment of privacy-unsafe legacy social discovery functions.
-- Preserve definitions and service-role execution; no row or balance changes.
REVOKE EXECUTE ON FUNCTION public.find_users_by_moment_overlap(uuid,integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_public_profile(uuid) FROM PUBLIC, anon, authenticated;
