-- Synthetic fixture for the existing projection, not a production migration.
create table public.merchant_products (id uuid, listing_kind text, fulfillment_mode text, name text, description text, category text, price numeric(10,2), price_usd numeric(10,2), currency text, compare_at_price numeric(12,2), points_cost integer, price_points integer, is_redeemable_with_points boolean, discount_type text, discount_value numeric(10,2), inventory_quantity integer, inventory_count integer, inventory_policy text, low_stock_threshold integer, image_url text, images jsonb, variants jsonb, sku text, merchant_id uuid, organization_id uuid, linked_moment_id uuid, visibility text, moment_exclusive boolean, auto_redeem_on_participation boolean, booking_url text, service_duration_minutes integer, service_capacity integer, total_sales integer, total_redemptions integer, expires_at timestamp with time zone, is_active boolean, created_at timestamp with time zone, updated_at timestamp with time zone, venue_id uuid);
create table public.organizations (name text, slug text, avatar_url text, website text, id uuid);
create table public.venue_profiles (id uuid, slug text, name text, venue_type text, address text, city text, country text, location text);
create table public.venues (id uuid, name text, category text, address text);
create table public.moments (slug text, title text, id uuid);
create table public.merchant_stores (store_name text, user_id uuid, status text, updated_at timestamp with time zone, id uuid);
create table public.moment_participants (moment_id uuid, user_id uuid);
create table public.products (id uuid, type text, metadata jsonb, name text, description text, price numeric(12,2), currency text, inventory_count integer, is_unlimited boolean, image_url text, organization_id uuid, status text, created_at timestamp with time zone, updated_at timestamp with time zone);
create function public.slugify(v text) returns text language sql immutable as 'select lower(v)';
CREATE VIEW public.view_public_commerce_directory WITH (security_invoker = true) AS
SELECT 'merchant_product:'::text || mp.id::text AS listing_id,
    mp.id AS source_id,
    'merchant_products'::text AS source_table,
    COALESCE(mp.listing_kind, 'product'::text) AS listing_kind,
    COALESCE(mp.fulfillment_mode, 'pickup'::text) AS fulfillment_mode,
    mp.name,
    mp.description,
    mp.category,
    slugify(mp.category) AS category_slug,
    COALESCE(mp.price, mp.price_usd) AS price,
    COALESCE(mp.currency, 'USD'::text) AS currency,
    mp.compare_at_price,
    COALESCE(mp.points_cost, mp.price_points) AS points_cost,
    COALESCE(mp.is_redeemable_with_points, COALESCE(mp.points_cost, mp.price_points) IS NOT NULL) AS is_redeemable_with_points,
    mp.discount_type,
    mp.discount_value,
    COALESCE(mp.inventory_quantity, mp.inventory_count) AS inventory_quantity,
        CASE
            WHEN COALESCE(mp.inventory_policy, 'deny'::text) = 'continue'::text THEN true
            WHEN mp.inventory_count IS NULL AND mp.inventory_quantity IS NULL THEN true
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
    COALESCE(vp.slug, (slugify(v.name) || '-'::text) || "left"(v.id::text, 8)) AS venue_slug,
    COALESCE(vp.name, v.name) AS venue_name,
    COALESCE(vp.venue_type, v.category) AS venue_type,
    COALESCE(vp.address, v.address) AS address,
    COALESCE(vp.city, NULLIF(split_part(v.address, ','::text, 1), ''::text)) AS city,
    slugify(COALESCE(vp.city, NULLIF(split_part(v.address, ','::text, 1), ''::text))) AS city_slug,
    vp.country,
    slugify(vp.country) AS country_slug,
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
   FROM merchant_products mp
     LEFT JOIN LATERAL ( SELECT NULLIF(btrim(s.store_name), ''::text) AS store_name
           FROM merchant_stores s
          WHERE s.user_id = mp.merchant_id AND s.status = 'active'::text AND NULLIF(btrim(s.store_name), ''::text) IS NOT NULL
          ORDER BY s.updated_at DESC NULLS LAST, s.id
         LIMIT 1) storefront ON true
     LEFT JOIN organizations o ON o.id = mp.organization_id
     LEFT JOIN venues v ON v.id = mp.venue_id
     LEFT JOIN venue_profiles vp ON vp.id = mp.venue_id
     LEFT JOIN moments m ON m.id = mp.linked_moment_id
  WHERE COALESCE(mp.is_active, true) = true AND (mp.expires_at IS NULL OR mp.expires_at >= now())
UNION ALL
 SELECT 'organization_product:'::text || p.id::text AS listing_id,
    p.id AS source_id,
    'products'::text AS source_table,
    COALESCE(p.type::text, p.metadata ->> 'listing_kind'::text, 'product'::text) AS listing_kind,
    COALESCE(p.metadata ->> 'fulfillment_mode'::text, 'online'::text) AS fulfillment_mode,
    p.name,
    p.description,
    COALESCE(p.metadata ->> 'category'::text, p.type::text) AS category,
    slugify(COALESCE(p.metadata ->> 'category'::text, p.type::text)) AS category_slug,
    p.price,
    COALESCE(p.currency, 'USD'::text) AS currency,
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
   FROM products p
     LEFT JOIN organizations o ON o.id = p.organization_id
  WHERE COALESCE(p.status, 'active'::text) = 'active'::text;
