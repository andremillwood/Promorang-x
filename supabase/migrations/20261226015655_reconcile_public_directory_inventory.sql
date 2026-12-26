-- Preserve the public directory abstraction and existing active row identities.
-- Report actual stock; no sale, activation, or business terms are changed.
CREATE OR REPLACE VIEW public.view_public_commerce_directory WITH (security_invoker = true) AS
SELECT 'merchant_product:'::text || mp.id::text AS listing_id,
    mp.id AS source_id,
    'merchant_products'::text AS source_table,
    COALESCE(mp.listing_kind, 'product'::text) AS listing_kind,
    COALESCE(mp.fulfillment_mode, 'pickup'::text) AS fulfillment_mode,
    mp.name,
    mp.description,
    mp.category,
    public.slugify(mp.category) AS category_slug,
    COALESCE(mp.price, mp.price_usd) AS price,
    COALESCE(mp.currency, 'USD'::text) AS currency,
    mp.compare_at_price,
    COALESCE(mp.points_cost, mp.price_points) AS points_cost,
    COALESCE(mp.is_redeemable_with_points, COALESCE(mp.points_cost, mp.price_points) IS NOT NULL) AS is_redeemable_with_points,
    mp.discount_type,
    mp.discount_value,
    COALESCE(mp.inventory_quantity, mp.inventory_count) AS inventory_quantity,
        CASE
            WHEN COALESCE(mp.inventory_policy, 'deny'::text) = 'continue'::text
              AND COALESCE(mp.inventory_quantity, mp.inventory_count) IS NULL THEN true
            ELSE false
        END AS is_unlimited,
    mp.low_stock_threshold,
    COALESCE(mp.image_url, mp.images ->> 0) AS image_url,
    COALESCE(mp.images, '[]'::jsonb) AS images,
    mp.variants,
    mp.sku,
    mp.merchant_id AS merchant_user_id,
    mp.organization_id,
    COALESCE(o.name, storefront.store_name, 'Local merchant'::text) AS merchant_name,
    o.slug AS merchant_slug,
    o.avatar_url AS merchant_logo_url,
    o.website AS merchant_website,
    COALESCE(vp.id, v.id) AS venue_id,
    COALESCE(vp.slug, (public.slugify(v.name) || '-'::text) || "left"(v.id::text, 8)) AS venue_slug,
    COALESCE(vp.name, v.name) AS venue_name,
    COALESCE(vp.venue_type, v.category) AS venue_type,
    COALESCE(vp.address, v.address) AS address,
    COALESCE(vp.city, NULLIF(split_part(v.address, ','::text, 1), ''::text)) AS city,
    public.slugify(COALESCE(vp.city, NULLIF(split_part(v.address, ','::text, 1), ''::text))) AS city_slug,
    vp.country,
    public.slugify(vp.country) AS country_slug,
    COALESCE(vp.location, v.address) AS location,
    mp.linked_moment_id,
    m.slug AS linked_moment_slug,
    m.title AS linked_moment_title,
    COALESCE(mp.visibility, 'public'::text) AS visibility,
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
     LEFT JOIN LATERAL ( SELECT NULLIF(btrim(s.store_name), ''::text) AS store_name
           FROM public.merchant_stores s
          WHERE s.user_id = mp.merchant_id AND s.status = 'active'::text AND NULLIF(btrim(s.store_name), ''::text) IS NOT NULL
          ORDER BY s.updated_at DESC NULLS LAST, s.id
         LIMIT 1) storefront ON true
     LEFT JOIN public.organizations o ON o.id = mp.organization_id
     LEFT JOIN public.venues v ON v.id = mp.venue_id
     LEFT JOIN public.venue_profiles vp ON vp.id = mp.venue_id
     LEFT JOIN public.moments m ON m.id = mp.linked_moment_id
  WHERE COALESCE(mp.is_active, true) = true AND (mp.expires_at IS NULL OR mp.expires_at >= now())
    AND (COALESCE(mp.visibility, 'public'::text) = 'public'::text OR
      (auth.uid() IS NOT NULL AND (mp.merchant_id = auth.uid() OR
        (mp.visibility = 'moment_participants'::text AND EXISTS (
          SELECT 1 FROM public.moment_participants mp_member
          WHERE mp_member.moment_id = mp.linked_moment_id AND mp_member.user_id = auth.uid()
        )))))
UNION ALL
 SELECT 'organization_product:'::text || p.id::text AS listing_id,
    p.id AS source_id,
    'products'::text AS source_table,
    COALESCE(p.type::text, p.metadata ->> 'listing_kind'::text, 'product'::text) AS listing_kind,
    COALESCE(p.metadata ->> 'fulfillment_mode'::text, 'online'::text) AS fulfillment_mode,
    p.name,
    p.description,
    COALESCE(p.metadata ->> 'category'::text, p.type::text) AS category,
    public.slugify(COALESCE(p.metadata ->> 'category'::text, p.type::text)) AS category_slug,
    p.price,
    COALESCE(p.currency, 'USD'::text) AS currency,
    NULL::numeric AS compare_at_price,
    NULL::integer AS points_cost,
    false AS is_redeemable_with_points,
    NULL::text AS discount_type,
    NULL::numeric AS discount_value,
    p.inventory_count AS inventory_quantity,
    COALESCE(p.is_unlimited, false) AS is_unlimited,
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
    COALESCE(o.name, 'Organization'::text) AS merchant_name,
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
    p.metadata ->> 'booking_url'::text AS booking_url,
        CASE
            WHEN (p.metadata ->> 'service_duration_minutes'::text) ~ '^[0-9]+$'::text THEN (p.metadata ->> 'service_duration_minutes'::text)::integer
            ELSE NULL::integer
        END AS service_duration_minutes,
        CASE
            WHEN (p.metadata ->> 'service_capacity'::text) ~ '^[0-9]+$'::text THEN (p.metadata ->> 'service_capacity'::text)::integer
            ELSE NULL::integer
        END AS service_capacity,
    0 AS total_sales,
    0 AS total_redemptions,
    NULL::timestamp with time zone AS expires_at,
    COALESCE(p.status, 'active'::text) = 'active'::text AS is_active,
    p.created_at,
    p.updated_at
   FROM public.products p
     LEFT JOIN public.organizations o ON o.id = p.organization_id
  WHERE COALESCE(p.status, 'active'::text) = 'active'::text;
