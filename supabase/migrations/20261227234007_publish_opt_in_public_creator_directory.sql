-- PRIVATE PROPOSAL ONLY. Do not apply without exact founder approval.
-- Intentionally exposes a narrow, opt-in public projection; no base grants,
-- no write or owner expansion. The view owner can read base rows, therefore
-- the role, publication and unique handle predicates are mandatory.
CREATE VIEW public.view_public_creator_directory WITH (security_barrier = true, security_invoker = false) AS
WITH eligible AS (
  SELECT p.user_id, lower(btrim(p.username)) AS handle,
    CASE WHEN NULLIF(btrim(p.display_name),'') IS NOT NULL AND p.display_name NOT LIKE '%@%'
         THEN left(btrim(p.display_name),120) ELSE lower(btrim(p.username)) END AS display_name,
    CASE WHEN p.avatar_url ~ '^https://[A-Za-z0-9.-]+/[^?#@[:space:]]+$' THEN p.avatar_url ELSE NULL END AS avatar_url,
    left(NULLIF(btrim(s.headline),''),160) AS headline,
    left(NULLIF(btrim(s.bio),''),1500) AS bio
  FROM public.profiles p
  JOIN public.user_profile_showcases s ON s.user_id = p.user_id AND s.is_public IS TRUE
  WHERE p.user_id IS NOT NULL AND p.id=p.user_id AND lower(btrim(p.username)) ~ '^[a-z0-9][a-z0-9_.-]{0,63}$'
    AND EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id=p.user_id AND r.role='creator' AND r.revoked_at IS NULL)
), unique_handles AS (
  SELECT e.*, count(*) OVER (PARTITION BY e.handle) AS handle_count
  FROM eligible e
)
SELECT c.handle,c.display_name,c.avatar_url,c.headline,c.bio,
  ARRAY(
    SELECT v.id
    FROM (
      SELECT d.id,max(d.posted_at) AS posted_at
      FROM public.view_public_content_directory d
      JOIN public.content_items ci ON ci.id=d.id AND ci.creator_id=c.user_id
      WHERE d.posted_at IS NOT NULL AND d.posted_at <= now()
        AND NULLIF(btrim(d.title),'') IS NOT NULL
      GROUP BY d.id
    ) v ORDER BY v.posted_at DESC,v.id LIMIT 12
  ) AS content_ids
FROM unique_handles c WHERE c.handle_count=1;
REVOKE ALL ON public.view_public_creator_directory FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.view_public_creator_directory TO anon,authenticated,service_role;
