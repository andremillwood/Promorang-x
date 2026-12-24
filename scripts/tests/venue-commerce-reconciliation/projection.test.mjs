import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

const migration=await readFile(new URL('../../reconciliation/p1_public_commerce_projection.sql',import.meta.url),'utf8');
const fixture=await readFile(new URL('./fixture.sql',import.meta.url),'utf8');
const expected=[["listing_id","text"],["source_id","uuid"],["source_table","text"],["listing_kind","text"],["fulfillment_mode","text"],["name","text"],["description","text"],["category","text"],["category_slug","text"],["price","numeric"],["currency","text"],["compare_at_price","numeric"],["points_cost","integer"],["is_redeemable_with_points","boolean"],["discount_type","text"],["discount_value","numeric"],["inventory_quantity","integer"],["is_unlimited","boolean"],["low_stock_threshold","integer"],["image_url","text"],["images","jsonb"],["variants","jsonb"],["sku","text"],["merchant_user_id","uuid"],["organization_id","uuid"],["merchant_name","text"],["merchant_slug","text"],["merchant_logo_url","text"],["merchant_website","text"],["venue_id","uuid"],["venue_slug","text"],["venue_name","text"],["venue_type","text"],["address","text"],["city","text"],["city_slug","text"],["country","text"],["country_slug","text"],["location","text"],["linked_moment_id","uuid"],["linked_moment_slug","text"],["linked_moment_title","text"],["visibility","text"],["moment_exclusive","boolean"],["auto_redeem_on_participation","boolean"],["booking_url","text"],["service_duration_minutes","integer"],["service_capacity","integer"],["total_sales","integer"],["total_redemptions","integer"],["expires_at","timestamp with time zone"],["is_active","boolean"],["created_at","timestamp with time zone"],["updated_at","timestamp with time zone"]];
test('public commerce projection retains schema, row policies and private-column denial',async()=>{
  const db=new PGlite();
  try {
    await db.exec(fixture);
    const old=migration.replace('public.profiles u','public.users u');
    assert.notEqual(old,migration);
    await db.exec(old);
    await db.exec('GRANT SELECT ON public.view_public_commerce_directory TO anon,authenticated');
    const fields=async()=> (await db.query("SELECT attname,format_type(atttypid,atttypmod) type FROM pg_attribute WHERE attrelid='public.view_public_commerce_directory'::regclass AND attnum>0 AND NOT attisdropped ORDER BY attnum")).rows.map(x=>[x.attname,x.type]);
    const oldFields=await fields();
    await db.exec('SET ROLE anon');
    await assert.rejects(db.query('SELECT * FROM public.view_public_commerce_directory'),{code:'42501'});
    await db.exec('RESET ROLE');
    await db.exec(migration); await db.exec(migration);
    assert.deepEqual(await fields(),oldFields);
    assert.deepEqual(await fields(),expected);
    assert.equal((await db.query("SELECT reloptions FROM pg_class WHERE oid='public.view_public_commerce_directory'::regclass")).rows[0].reloptions[0],'security_invoker=true');
    await db.exec('SET ROLE anon');
    const publicRows=(await db.query('SELECT * FROM public.view_public_commerce_directory ORDER BY name')).rows;
    assert.deepEqual(publicRows.map(x=>x.name),['public']);
    assert.match(JSON.stringify(publicRows),/Public Merchant/);
    assert.doesNotMatch(JSON.stringify(publicRows),/PRIVATE_|Private Merchant/);
    await assert.rejects(db.query('SELECT email FROM public.profiles'),{code:'42501'});
    await assert.rejects(db.query('SELECT * FROM public.users'),{code:'42501'});
    await db.exec("RESET ROLE; SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false)");
    assert.deepEqual((await db.query('SELECT name FROM public.view_public_commerce_directory ORDER BY name')).rows.map(x=>x.name),['public','restricted']);
    await db.exec("SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',false)");
    assert.deepEqual((await db.query('SELECT name FROM public.view_public_commerce_directory ORDER BY name')).rows.map(x=>x.name),['public']);
  } finally {await db.close();}
});
