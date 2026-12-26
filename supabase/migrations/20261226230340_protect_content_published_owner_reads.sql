-- Record already-applied, founder-approved content published/owner read protection.
-- Content write containment is already live; do not restore client DML here.
-- Keep existing public published reads and actual owner reads, including canonical unrevoked admin review.
-- No stale legacy user_type/email grants; no new public read of unpublished/proof rows.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

ALTER TABLE public.content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_pieces ENABLE ROW LEVEL SECURITY;

CREATE POLICY content_items_public_published ON public.content_items
  FOR SELECT TO anon, authenticated
  USING (status = 'published' AND content_origin = 'stakeholder_created');

CREATE POLICY content_items_owner_or_canonical_admin ON public.content_items
  FOR SELECT TO authenticated
  USING (creator_id = (SELECT auth.uid()) OR (SELECT public.check_is_admin()));

CREATE POLICY content_pieces_public_published ON public.content_pieces
  FOR SELECT TO anon, authenticated
  USING (status = 'published');

CREATE POLICY content_pieces_owner_or_canonical_admin ON public.content_pieces
  FOR SELECT TO authenticated
  USING (creator_id = (SELECT auth.uid()) OR (SELECT public.check_is_admin()));

-- Preserve every exposed view field, type, join, and the owner-definer access
-- needed by existing directory consumers. Explicitly filter published status at
-- the view boundary; do not expose a draft to anonymous callers through the view.
CREATE OR REPLACE VIEW public.view_public_content_directory AS
SELECT
  ci.id, ci.slug, ci.title, ci.description, ci.media_url, ci.platform, ci.posted_at,
  COALESCE(ci.seo_title, ci.title, 'Content on Promorang') AS seo_title,
  COALESCE(ci.seo_description, left(COALESCE(ci.description, ''), 155)) AS seo_description,
  vmd.category, vmd.category_slug,
  COALESCE(ci.city, vmd.city) AS city,
  public.slugify(COALESCE(ci.city, vmd.city)) AS city_slug,
  COALESCE(ci.country, vmd.country) AS country,
  public.slugify(COALESCE(ci.country, vmd.country)) AS country_slug,
  vmd.location, vmd.venue_id, vmd.venue_name, vmd.venue_slug,
  array_remove(array_cat(array_agg(DISTINCT o.slug), COALESCE(vmd.associated_brand_slugs, ARRAY[]::text[])), NULL) AS associated_brand_slugs,
  array_remove(array_cat(array_agg(DISTINCT o.name), COALESCE(vmd.associated_brand_names, ARRAY[]::text[])), NULL) AS associated_brand_names,
  vmd.id AS linked_moment_id, vmd.slug AS linked_moment_slug, vmd.title AS linked_moment_title
FROM public.content_items ci
LEFT JOIN public.content_brand_links cbl ON cbl.content_item_id = ci.id
LEFT JOIN public.organizations o ON o.id = cbl.brand_organization_id
LEFT JOIN public.content_moment_links cml ON cml.content_item_id = ci.id
LEFT JOIN public.view_public_moment_directory vmd ON vmd.id = cml.moment_id
WHERE ci.content_origin = 'stakeholder_created'
  AND ci.status = 'published'
GROUP BY
  ci.id, ci.slug, ci.title, ci.description, ci.media_url, ci.platform,
  ci.posted_at, ci.seo_title, ci.seo_description, ci.city, ci.country,
  vmd.category, vmd.category_slug, vmd.city, vmd.country, vmd.location,
  vmd.venue_id, vmd.venue_name, vmd.venue_slug, vmd.associated_brand_slugs,
  vmd.associated_brand_names, vmd.id, vmd.slug, vmd.title;

-- Aggregate view is not directly updatable; eliminate residual unnecessary grants anyway.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER, MAINTAIN
  ON TABLE public.view_public_content_directory FROM PUBLIC, anon, authenticated;
COMMIT;
