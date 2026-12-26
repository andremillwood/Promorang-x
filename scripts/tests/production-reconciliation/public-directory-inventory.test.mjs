import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const sql=readFileSync(new URL('../../../supabase/migrations/20261225100000_reconcile_public_directory_inventory.sql',import.meta.url),'utf8');
const fixture=readFileSync(new URL('./directory-fixture-base.sql',import.meta.url),'utf8');
const owner='11111111-1111-4111-8111-111111111111';
const member='22222222-2222-4222-8222-222222222222';
const unrelated='33333333-3333-4333-8333-333333333333';
const moment='44444444-4444-4444-8444-444444444444';
test('forward view replacement preserves rows, truthful stock and actor-scoped visibility',async()=>{
 const db=new PGlite();try{
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
   CREATE SCHEMA auth;
   CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE SQL STABLE AS $$ SELECT NULLIF(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
   GRANT USAGE ON SCHEMA auth TO anon,authenticated,service_role;`);
  await db.exec(fixture);
  await db.exec(`
   INSERT INTO public.products(id,name,inventory_count,is_unlimited,status,price,currency) VALUES
    ('00000000-0000-4000-8000-000000000001','legacy-zero',0,false,'active',1500,'JMD'),
    ('00000000-0000-4000-8000-000000000002','legacy-unknown',null,null,'active',1500,'JMD'),
    ('00000000-0000-4000-8000-000000000003','legacy-unlimited',null,true,'active',1500,'JMD'),
    ('00000000-0000-4000-8000-000000000004','legacy-inactive',5,false,'draft',1500,'JMD');
   INSERT INTO public.merchant_products(id,name,merchant_id,inventory_quantity,inventory_count,inventory_policy,visibility,is_active,linked_moment_id,price,currency) VALUES
    ('10000000-0000-4000-8000-000000000001','canonical-zero','${owner}',0,0,'continue','public',true,null,100,'JMD'),
    ('10000000-0000-4000-8000-000000000002','canonical-unknown','${owner}',null,null,'deny','public',true,null,100,'JMD'),
    ('10000000-0000-4000-8000-000000000003','canonical-explicit-unlimited','${owner}',null,null,'continue','public',true,null,100,'JMD'),
    ('10000000-0000-4000-8000-000000000004','canonical-positive','${owner}',3,3,'deny','public',true,null,100,'JMD'),
    ('10000000-0000-4000-8000-000000000005','private','${owner}',5,5,'deny','private',true,null,100,'JMD'),
    ('10000000-0000-4000-8000-000000000006','gated','${owner}',5,5,'deny','moment_participants',true,'${moment}',100,'JMD'),
    ('10000000-0000-4000-8000-000000000007','inactive','${owner}',5,5,'deny','public',false,null,100,'JMD');
   INSERT INTO public.moment_participants VALUES ('${moment}','${member}');
   GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon,authenticated,service_role;
   ALTER TABLE public.merchant_products ENABLE ROW LEVEL SECURITY;
   CREATE POLICY product_reach ON public.merchant_products FOR SELECT USING (merchant_id=auth.uid() OR (is_active AND (COALESCE(visibility,'public')='public' OR (visibility='moment_participants' AND linked_moment_id IN (SELECT moment_id FROM public.moment_participants WHERE user_id=auth.uid())))));
  `);
  const old=(await db.query("SELECT name,inventory_quantity,is_unlimited FROM public.view_public_commerce_directory WHERE name='legacy-zero'")).rows[0];
  assert.deepEqual(old,{name:'legacy-zero',inventory_quantity:null,is_unlimited:true});
  const publicIdentityBefore=(await db.query("SELECT listing_id,source_id,price::text,currency FROM public.view_public_commerce_directory WHERE visibility='public' ORDER BY listing_id")).rows;
  const beforeColumns=(await db.query("SELECT column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='view_public_commerce_directory' ORDER BY ordinal_position")).rows;
  await db.exec(sql); await db.exec(sql);
  const columns=(await db.query("SELECT column_name,data_type FROM information_schema.columns WHERE table_schema='public' AND table_name='view_public_commerce_directory' ORDER BY ordinal_position")).rows;
  assert.deepEqual(columns,beforeColumns);
  const publicIdentityAfter=(await db.query("SELECT listing_id,source_id,price::text,currency FROM public.view_public_commerce_directory WHERE visibility='public' ORDER BY listing_id")).rows;
  assert.deepEqual(publicIdentityAfter,publicIdentityBefore);
  const opts=(await db.query("SELECT reloptions FROM pg_class WHERE oid='public.view_public_commerce_directory'::regclass")).rows[0].reloptions;
  assert.ok(opts.includes('security_invoker=true'));
  async function browse(role,actor='') {
   await db.exec(`RESET ROLE; SET ROLE ${role}; SELECT set_config('request.jwt.claim.sub','${actor}',false);`);
   return (await db.query('SELECT name,inventory_quantity,is_unlimited,price::text,currency FROM public.view_public_commerce_directory ORDER BY name')).rows;
  }
  const anon=await browse('anon');
  const byName=Object.fromEntries(anon.map(row=>[row.name,row]));
  assert.equal(anon.length,7);
  assert.equal(byName['legacy-zero'].inventory_quantity,0);assert.equal(byName['legacy-zero'].is_unlimited,false);
  assert.equal(byName['legacy-unknown'].inventory_quantity,null);assert.equal(byName['legacy-unknown'].is_unlimited,false);
  assert.equal(byName['legacy-unlimited'].is_unlimited,true);
  assert.equal(byName['canonical-zero'].is_unlimited,false);
  assert.equal(byName['canonical-unknown'].is_unlimited,false);
  assert.equal(byName['canonical-explicit-unlimited'].is_unlimited,true);
  assert.equal(byName['canonical-positive'].inventory_quantity,3);
  assert.deepEqual([byName['legacy-zero'].price,byName['legacy-zero'].currency],['1500.00','JMD']);
  const svc=await browse('service_role');assert.deepEqual(svc,anon);
  const own=await browse('authenticated',owner);assert.equal(own.length,9);assert.ok(own.some(row=>row.name==='private'));
  const participant=await browse('authenticated',member);assert.ok(participant.some(row=>row.name==='gated'));assert.ok(!participant.some(row=>row.name==='private'));
  assert.deepEqual(await browse('authenticated',unrelated),anon);
  await db.exec('RESET ROLE');
  assert.equal((await db.query('SELECT count(*)::int AS n FROM public.products')).rows[0].n,4);
  assert.equal((await db.query('SELECT count(*)::int AS n FROM public.merchant_products')).rows[0].n,7);
 }finally{await db.close()}
});
