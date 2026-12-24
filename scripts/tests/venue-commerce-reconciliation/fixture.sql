CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
CREATE SCHEMA auth;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
GRANT USAGE ON SCHEMA auth TO anon,authenticated;
CREATE FUNCTION public.slugify(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$SELECT lower(regexp_replace($1,'[^a-zA-Z0-9]+','-','g'))$$;
CREATE TABLE public.merchant_products (id uuid, listing_kind text, fulfillment_mode text, name text, description text, category text, price numeric(10,2), price_usd numeric(10,2), currency text, compare_at_price numeric(12,2), points_cost integer, price_points integer, is_redeemable_with_points boolean, discount_type text, discount_value numeric(10,2), inventory_quantity integer, inventory_count integer, inventory_policy text, low_stock_threshold integer, image_url text, images jsonb, variants jsonb, sku text, merchant_id uuid, organization_id uuid, linked_moment_id uuid, visibility text, moment_exclusive boolean, auto_redeem_on_participation boolean, booking_url text, service_duration_minutes integer, service_capacity integer, total_sales integer, total_redemptions integer, expires_at timestamp with time zone, is_active boolean, created_at timestamp with time zone, updated_at timestamp with time zone, venue_id uuid, PRIMARY KEY(id));
CREATE TABLE public.profiles (display_name text, username text, id uuid, email text, gems_balance integer, stripe_customer_id text, PRIMARY KEY(id));
CREATE TABLE public.organizations (name text, slug text, avatar_url text, website text, id uuid, PRIMARY KEY(id));
CREATE TABLE public.venues (id uuid, name text, category text, address text, PRIMARY KEY(id));
CREATE TABLE public.venue_profiles (id uuid, slug text, name text, venue_type text, address text, city text, country text, location text, PRIMARY KEY(id));
CREATE TABLE public.moments (slug text, title text, id uuid, PRIMARY KEY(id));
CREATE TABLE public.products (id uuid, type text, metadata jsonb, name text, description text, price numeric(12,2), currency text, image_url text, organization_id uuid, status text, created_at timestamp with time zone, updated_at timestamp with time zone, PRIMARY KEY(id));
CREATE TABLE public.users(id uuid PRIMARY KEY,display_name text,username text,email text);
CREATE TABLE public.moment_participants(moment_id uuid,user_id uuid);
GRANT SELECT ON public.merchant_products, public.organizations, public.venues,public.venue_profiles,public.moments,public.products,public.moment_participants TO anon,authenticated;
GRANT SELECT(id,display_name,username) ON public.profiles TO anon,authenticated;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY public_profiles ON public.profiles FOR SELECT USING (true);
ALTER TABLE public.merchant_products ENABLE ROW LEVEL SECURITY;
CREATE POLICY merchant_product_access ON public.merchant_products FOR SELECT USING (merchant_id=auth.uid() OR (is_active AND coalesce(visibility,'public')='public') OR (is_active AND visibility='moment_participants' AND linked_moment_id IN (SELECT moment_id FROM public.moment_participants WHERE user_id=auth.uid())));
ALTER TABLE public.moment_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY participants_self ON public.moment_participants FOR SELECT USING(user_id=auth.uid());
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
CREATE POLICY products_public ON public.products FOR SELECT USING(status='active');
INSERT INTO public.profiles VALUES ('Public Merchant','merchant','00000000-0000-0000-0000-000000000001','PRIVATE_EMAIL',999,'PRIVATE_STRIPE');
INSERT INTO public.users VALUES ('00000000-0000-0000-0000-000000000001','Private Merchant','private_user','PRIVATE_EMAIL');
INSERT INTO public.merchant_products(id,merchant_id,name,is_active,visibility,expires_at,linked_moment_id) VALUES
('00000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000001','public',true,'public',null,null),
('00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000001','restricted',true,'moment_participants',null,'00000000-0000-0000-0000-000000000003'),
('00000000-0000-0000-0000-000000000013','00000000-0000-0000-0000-000000000001','inactive',false,'public',null,null),
('00000000-0000-0000-0000-000000000014','00000000-0000-0000-0000-000000000001','expired',true,'public','2000-01-01',null);
INSERT INTO public.moment_participants VALUES ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002');
