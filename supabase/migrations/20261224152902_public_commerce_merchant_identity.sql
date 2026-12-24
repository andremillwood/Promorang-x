-- Restore anon commerce directory access without granting any private user
-- table privileges or bypassing row-level security. Preserve the original
-- view contract, listing IDs, visibility, and existing grants.
BEGIN;
CREATE OR REPLACE VIEW public.view_public_commerce_directory
WITH (security_invoker = true) AS
SELECT
  ('merchant_product:' || mp.id::text) AS listing_id,
  mp.id AS source_id,
  'merchant_products'::text AS source_table,
  COALESCE(mp.listing_kind, 'product') AS listing_kind,
  COALESCE(mp.fulfillment_mode, 'pickup') AS fulfillment_mode,
  mp.name,
  mp.description,
  mp.category,
  public.slugify(mp.category) AS category_slug,
  COALESCE(mp.price, mp.price_usd) AS price,
  COALESCE(mp.currency, 'USD') AS currency,
  mp.compare_at_price,
  COALESCE(mp.points_cost, mp.price_points) AS points_cost,
  COALESCE(mp.is_redeemable_with_points, COALESCE(mp.points_cost, mp.price_points) IS NOT NULL) AS is_redeemable_with_points,
  mp.discount_type,
  mp.discount_value,
  COALESCE(mp.inventory_quantity, mp.inventory_count) AS inventory_quantity,
  CASE
    WHEN COALESCE(mp.inventory_policy, 'deny') = 'continue' THEN true
    WHEN mp.inventory_count IS NULL AND mp.inventory_quantity IS NULL THEN true
    ELSE false
  END AS is_unlimited,
  mp.low_stock_threshold,
  COALESCE(mp.image_url, mp.images->>0) AS image_url,
  COALESCE(mp.images, '[]'::jsonb) AS images,
  mp.variants,
  mp.sku,
  mp.merchant_id AS merchant_user_id,
  mp.organization_id,
  COALESCE(o.name, storefront.store_name, 'Local merchant') AS merchant_name,
  o.slug AS merchant_slug,
  o.avatar_url AS merchant_logo_url,
  o.website AS merchant_website,
  COALESCE(vp.id, v.id) AS venue_id,
  COALESCE(vp.slug, public.slugify(v.name) || '-' || left(v.id::text, 8)) AS venue_slug,
  COALESCE(vp.name, v.name) AS venue_name,
  COALESCE(vp.venue_type, v.category) AS venue_type,
  COALESCE(vp.address, v.address) AS address,
  COALESCE(vp.city, NULLIF(split_part(v.address, ',', 1), '')) AS city,
  public.slugify(COALESCE(vp.city, NULLIF(split_part(v.address, ',', 1), ''))) AS city_slug,
  vp.country,
  public.slugify(vp.country) AS country_slug,
  COALESCE(vp.location, v.address) AS location,
  mp.linked_moment_id,
  m.slug AS linked_moment_slug,
  m.title AS linked_moment_title,
  COALESCE(mp.visibility, 'public') AS visibility,
  COALESCE(mp.moment_exclusive, false) AS moment_exclusive,
  COALESCE(mp.auto_redeem_on_participation, false) AS auto_redeem_on_participation,
  mp.booking_url,
  mp.service_duration_minutes,
  mp.service_capacity,
  COALESCE(mp.total_sales, 0) AS total_sales,
  COALESCE(mp.total_redemptions, 0) AS total_redemptions,
  mp.expires_at,
  COALESCE(mp.is_active, true) AS is_active,
  mp.created_at,
  mp.updated_at
FROM public.merchant_products mp
-- Storefront names are intentionally public; no identity or contact columns
-- from private users/profiles are needed. One active store per listing avoids
-- duplicate directory rows when a merchant maintains multiple stores.
LEFT JOIN LATERAL (
  SELECT NULLIF(btrim(s.store_name), '') AS store_name
  FROM public.merchant_stores s
  WHERE s.user_id = mp.merchant_id AND s.status = 'active'
    AND NULLIF(btrim(s.store_name), '') IS NOT NULL
  ORDER BY s.updated_at DESC NULLS LAST, s.id
  LIMIT 1
) storefront ON true
LEFT JOIN public.organizations o
  ON o.id = mp.organization_id
LEFT JOIN public.venues v
  ON v.id = mp.venue_id
LEFT JOIN public.venue_profiles vp
  ON vp.id = mp.venue_id
LEFT JOIN public.moments m
  ON m.id = mp.linked_moment_id
WHERE COALESCE(mp.is_active, true) = true
  AND (mp.expires_at IS NULL OR mp.expires_at >= now())

UNION ALL

SELECT
  ('organization_product:' || p.id::text) AS listing_id,
  p.id AS source_id,
  'products'::text AS source_table,
  COALESCE(p.type::text, p.metadata->>'listing_kind', 'product') AS listing_kind,
  COALESCE(p.metadata->>'fulfillment_mode', 'online') AS fulfillment_mode,
  p.name,
  p.description,
  COALESCE(p.metadata->>'category', p.type::text) AS category,
  public.slugify(COALESCE(p.metadata->>'category', p.type::text)) AS category_slug,
  p.price,
  COALESCE(p.currency, 'USD') AS currency,
  NULL::numeric AS compare_at_price,
  NULL::integer AS points_cost,
  false AS is_redeemable_with_points,
  NULL::text AS discount_type,
  NULL::numeric AS discount_value,
  NULL::integer AS inventory_quantity,
  true AS is_unlimited,
  NULL::integer AS low_stock_threshold,
  p.image_url,
  CASE
    WHEN p.image_url IS NOT NULL THEN jsonb_build_array(p.image_url)
    ELSE '[]'::jsonb
  END AS images,
  '[]'::jsonb AS variants,
  NULL::text AS sku,
  NULL::uuid AS merchant_user_id,
  p.organization_id,
  COALESCE(o.name, 'Organization') AS merchant_name,
  o.slug AS merchant_slug,
  o.avatar_url AS merchant_logo_url,
  o.website AS merchant_website,
  NULL::uuid AS venue_id,
  NULL::text AS venue_slug,
  NULL::text AS venue_name,
  NULL::text AS venue_type,
  NULL::text AS address,
  NULL::text AS city,
  NULL::text AS city_slug,
  NULL::text AS country,
  NULL::text AS country_slug,
  NULL::text AS location,
  NULL::uuid AS linked_moment_id,
  NULL::text AS linked_moment_slug,
  NULL::text AS linked_moment_title,
  'public'::text AS visibility,
  false AS moment_exclusive,
  false AS auto_redeem_on_participation,
  p.metadata->>'booking_url' AS booking_url,
  CASE
    WHEN (p.metadata->>'service_duration_minutes') ~ '^[0-9]+$' THEN (p.metadata->>'service_duration_minutes')::integer
    ELSE NULL
  END AS service_duration_minutes,
  CASE
    WHEN (p.metadata->>'service_capacity') ~ '^[0-9]+$' THEN (p.metadata->>'service_capacity')::integer
    ELSE NULL
  END AS service_capacity,
  0 AS total_sales,
  0 AS total_redemptions,
  NULL::timestamptz AS expires_at,
  COALESCE(p.status, 'active') = 'active' AS is_active,
  p.created_at,
  p.updated_at
FROM public.products p
LEFT JOIN public.organizations o
  ON o.id = p.organization_id
WHERE COALESCE(p.status, 'active') = 'active';

-- CREATE OR REPLACE preserves existing grants and dependent objects.
COMMENT ON VIEW public.view_public_commerce_directory IS 'RLS-aware commerce directory using public organization/storefront names; no private identity joins.';
NOTIFY pgrst, 'reload schema';
COMMIT;
