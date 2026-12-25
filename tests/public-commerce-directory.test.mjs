import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";

test("public commerce directory repairs anon permissions without exposing private identities or inventory", async () => {
  const db = new PGlite();
  const merchant = "00000000-0000-4000-8000-000000000001";
  const stranger = "00000000-0000-4000-8000-000000000002";
  const org = "00000000-0000-4000-8000-000000000003";
  const moment = "00000000-0000-4000-8000-000000000004";
  try {
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated;
      CREATE SCHEMA auth;
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('app.actor', true),'')::uuid $$;
      CREATE FUNCTION public.slugify(t text) RETURNS text LANGUAGE sql IMMUTABLE AS
      $$ SELECT lower(replace(t,' ','-')) $$;
      CREATE TABLE public.users(id uuid PRIMARY KEY,display_name text,username text);
      CREATE TABLE public.organizations(id uuid PRIMARY KEY,name text,slug text,avatar_url text,website text);
      CREATE TABLE public.venues(id uuid PRIMARY KEY,name text,category text,address text);
      CREATE TABLE public.venue_profiles(id uuid PRIMARY KEY,slug text,name text,venue_type text,address text,city text,country text,location text);
      CREATE TABLE public.moments(id uuid PRIMARY KEY,slug text,title text);
      CREATE TABLE public.moment_participants(moment_id uuid,user_id uuid);
      CREATE TABLE public.merchant_stores(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),user_id uuid,
        store_name text,status text,updated_at timestamptz);
      CREATE TABLE public.merchant_products(
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),merchant_id uuid,organization_id uuid,venue_id uuid,
        listing_kind text,fulfillment_mode text,name text,description text,category text,price numeric,price_usd numeric,
        currency text,compare_at_price numeric,points_cost integer,price_points integer,is_redeemable_with_points boolean,
        discount_type text,discount_value numeric,inventory_quantity integer,inventory_count integer,inventory_policy text,
        low_stock_threshold integer,image_url text,images jsonb,variants jsonb,sku text,linked_moment_id uuid,
        visibility text,moment_exclusive boolean,auto_redeem_on_participation boolean,booking_url text,
        service_duration_minutes integer,service_capacity integer,total_sales integer,total_redemptions integer,
        expires_at timestamptz,is_active boolean,created_at timestamptz,updated_at timestamptz
      );
      CREATE TABLE public.products(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),organization_id uuid,
        type text,metadata jsonb,name text,description text,price numeric,currency text,image_url text,
        status text,created_at timestamptz,updated_at timestamptz);
      GRANT USAGE ON SCHEMA auth TO anon,authenticated;
      GRANT SELECT ON public.merchant_products,public.products,public.organizations,public.venues,
        public.venue_profiles,public.moments,public.moment_participants,public.merchant_stores TO anon,authenticated;
      GRANT SELECT ON public.users TO authenticated;
      ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
      CREATE POLICY users_own ON public.users FOR SELECT TO authenticated USING(id=auth.uid());
      ALTER TABLE public.merchant_stores ENABLE ROW LEVEL SECURITY;
      CREATE POLICY active_stores ON public.merchant_stores FOR SELECT USING(status='active');
      ALTER TABLE public.merchant_products ENABLE ROW LEVEL SECURITY;
      CREATE POLICY visible_products ON public.merchant_products FOR SELECT USING(
        merchant_id=auth.uid() OR (is_active AND coalesce(visibility,'public')='public')
        OR (is_active AND visibility='moment_participants' AND linked_moment_id IN
        (SELECT moment_id FROM public.moment_participants WHERE user_id=auth.uid())));
      ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
      CREATE POLICY active_products ON public.products FOR SELECT USING(status='active');
      INSERT INTO public.users VALUES ('${merchant}','Private personal name','private-handle');
      INSERT INTO public.organizations VALUES ('${org}','Public organization','org',NULL,NULL);
      INSERT INTO public.merchant_stores(user_id,store_name,status,updated_at) VALUES
        ('${merchant}','Older public store','active','2025-01-01'),
        ('${merchant}','Visible Store','active','2026-01-01'),
        ('${merchant}','Private inactive store','draft','2027-01-01');
      INSERT INTO public.merchant_products(merchant_id,organization_id,name,visibility,is_active,expires_at,linked_moment_id) VALUES
        ('${merchant}',NULL,'Public item','public',true,NULL,NULL),
        ('${merchant}','${org}','Organization item','public',true,NULL,NULL),
        ('${merchant}',NULL,'Private item','private',true,NULL,NULL),
        ('${merchant}',NULL,'Participants item','moment_participants',true,NULL,'${moment}'),
        ('${merchant}',NULL,'Expired item','public',true,'2020-01-01',NULL),
        ('${merchant}',NULL,'Inactive item','public',false,NULL,NULL),
        ('${stranger}',NULL,'No storefront item','public',true,NULL,NULL);
      INSERT INTO public.products(organization_id,name,type,status) VALUES
        ('${org}','Organization product','product','active'),
        ('${org}','Draft organization product','product','draft');
    `);
    const original = readFileSync("supabase/migrations/202605050006_public_commerce_directory.sql","utf8");
    const start = original.indexOf("CREATE OR REPLACE VIEW public.view_public_commerce_directory");
    await db.exec(original.slice(start));
    const columns = async () => (await db.query(`SELECT column_name, data_type, udt_name
      FROM information_schema.columns WHERE table_schema='public' AND table_name='view_public_commerce_directory'
      ORDER BY ordinal_position`)).rows;
    const contract = await columns();
    assert.ok(contract.length > 40);
    await db.exec("SET ROLE anon");
    await assert.rejects(db.query("SELECT * FROM public.view_public_commerce_directory"), err => err.code==="42501" && /users/.test(err.message));
    await db.exec("RESET ROLE");
    const migration = readdirSync("supabase/migrations").filter(name=>name.endsWith("_public_commerce_merchant_identity.sql"));
    assert.equal(migration.length,1);
    await db.exec(readFileSync("supabase/migrations/"+migration[0],"utf8"));
    assert.deepEqual(await columns(),contract);
    const check = (await db.query(`SELECT reloptions,has_table_privilege('anon','public.users','SELECT') as users_grant,
      has_table_privilege('anon','public.view_public_commerce_directory','SELECT') as view_grant
      FROM pg_class WHERE oid='public.view_public_commerce_directory'::regclass`)).rows[0];
    assert.deepEqual(check.reloptions,["security_invoker=true"]);
    assert.equal(check.users_grant,false);
    assert.equal(check.view_grant,true);
    await db.exec("SET ROLE anon");
    const anon = (await db.query("SELECT name, merchant_name, listing_id FROM public.view_public_commerce_directory ORDER BY name")).rows;
    assert.deepEqual(anon.map(({name,merchant_name})=>[name,merchant_name]),[
      ["No storefront item","Local merchant"],["Organization item","Public organization"],
      ["Organization product","Public organization"],["Public item","Visible Store"]
    ]);
    assert.ok(anon.every(r=>/^(merchant|organization)_product:[0-9a-f-]+$/.test(r.listing_id)));
    await assert.rejects(db.query("SELECT display_name FROM public.users"),err=>err.code==="42501");
    await db.exec("RESET ROLE");
    await db.query("INSERT INTO public.moment_participants VALUES ($1,$2)",[moment,stranger]);
    await db.exec("SET ROLE authenticated");
    await db.query("SELECT set_config('app.actor',$1,false)",[stranger]);
    const participant = (await db.query("SELECT name FROM public.view_public_commerce_directory ORDER BY name")).rows.map(x=>x.name);
    assert.ok(participant.includes("Participants item"));
    assert.ok(!participant.includes("Private item"));
    await db.query("SELECT set_config('app.actor',$1,false)",[merchant]);
    const own = (await db.query("SELECT name,merchant_name FROM public.view_public_commerce_directory ORDER BY name")).rows;
    assert.ok(own.some(x=>x.name==="Private item"));
    assert.ok(own.every(x=>x.merchant_name!=="Private personal name"));
    assert.ok(!own.some(x=>["Expired item","Inactive item"].includes(x.name)));
  } finally {
    await db.close();
  }
});
