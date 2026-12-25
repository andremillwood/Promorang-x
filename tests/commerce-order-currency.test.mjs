import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const BUYER='10000000-0000-4000-8000-000000000001',MERCHANT='10000000-0000-4000-8000-000000000002',PRODUCT='20000000-0000-4000-8000-000000000001',MISSING='20000000-0000-4000-8000-000000000002';
const aliases=['devon-house-tasting-passport','devon-house-passport','fat-wednesday-vip-pack','fat-wednesday-pack','blue-mountain-coffee-flight','blue-mountain-flight','downtown-artwalk-reggae-pass','artwalk-reggae-pass'];
const fixture=`create role anon;create role authenticated;create role service_role bypassrls;
create schema auth;create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create table public.users(id uuid primary key);
create table public.merchant_products(id uuid primary key,merchant_id uuid,is_active boolean,name text,price numeric(12,2),price_usd numeric(12,2),currency text,inventory_quantity integer,inventory_count integer);
insert into public.users values ('${BUYER}'),('${MERCHANT}');
insert into public.merchant_products values ('${PRODUCT}','${MERCHANT}',true,'Synthetic product',50,50,'USD',8,8);`;
test('actual reservation routine accepts only canonical available products and rolls back duplicates',async()=>{
  const db=new PGlite();
  try {
    await db.exec(fixture);
    await db.exec(await readFile(new URL('../supabase/migrations/202607280008_payment_commerce_hardening.sql',import.meta.url),'utf8'));
    // Model the already deployed service-only privileges and pinned search path.
    await db.exec("revoke execute on function public.reserve_commerce_order(uuid,jsonb,text,integer) from public,anon,authenticated; grant execute on function public.reserve_commerce_order(uuid,jsonb,text,integer) to service_role; alter function public.reserve_commerce_order(uuid,jsonb,text,integer) set search_path = ''");
    const query=(items,currency='USD')=>db.query('select public.reserve_commerce_order($1,$2::jsonb,$3,30)',[BUYER,JSON.stringify(items),currency]);
    const state=async()=> (await db.query("select (select count(*)::int from commerce_orders) orders,(select count(*)::int from commerce_order_items) items,(select count(*)::int from commerce_inventory_reservations) holds,(select inventory_quantity from merchant_products where id='"+PRODUCT+"') stock")).rows[0];
    for (const id of [...aliases,MISSING]) {await assert.rejects(query([{product_id:id,quantity:1}]));assert.deepEqual(await state(),{orders:0,items:0,holds:0,stock:8});}
    await assert.rejects(query([{product_id:PRODUCT,quantity:5},{product_id:PRODUCT,quantity:5}]),/duplicate key|unique constraint/);
    assert.deepEqual(await state(),{orders:0,items:0,holds:0,stock:8});
    await db.exec(await readFile(new URL('../supabase/migrations/20261225180612_require_commerce_order_currency.sql',import.meta.url),'utf8'));
    const access=(await db.query("select has_function_privilege('anon','public.reserve_commerce_order(uuid,jsonb,text,integer)','execute') as anon, has_function_privilege('authenticated','public.reserve_commerce_order(uuid,jsonb,text,integer)','execute') as authenticated, has_function_privilege('service_role','public.reserve_commerce_order(uuid,jsonb,text,integer)','execute') as service, proconfig from pg_proc where oid=to_regprocedure('public.reserve_commerce_order(uuid,jsonb,text,integer)')")).rows[0];
    assert.deepEqual(access,{anon:false,authenticated:false,service:true,proconfig:['search_path=""']});
    await assert.rejects(query([{product_id:PRODUCT,quantity:1}], 'JPY'),/Product currency does not match/);
    assert.deepEqual(await state(),{orders:0,items:0,holds:0,stock:8});
    await query([{product_id:PRODUCT,quantity:1}], 'usd');
    let row=(await db.query('select currency,subtotal::text,platform_fee::text from commerce_orders')).rows[0];
    assert.deepEqual(row,{currency:'USD',subtotal:'50.00',platform_fee:'6.25'});
    assert.deepEqual(await state(),{orders:1,items:1,holds:1,stock:7});
    await db.exec("update merchant_products set currency='JMD'");
    await assert.rejects(query([{product_id:PRODUCT,quantity:1}], 'USD'),/Product currency does not match/);
    assert.deepEqual(await state(),{orders:1,items:1,holds:1,stock:7});
    await query([{product_id:PRODUCT,quantity:1}], 'JMD');
    row=(await db.query("select currency,subtotal::text,platform_fee::text from commerce_orders where currency='JMD'")).rows[0];
    assert.deepEqual(row,{currency:'JMD',subtotal:'50.00',platform_fee:'6.25'});
    assert.deepEqual(await state(),{orders:2,items:2,holds:2,stock:6});
    await db.query("insert into merchant_products values ($1,$2,true,'Synthetic second product',30,30,'USD',8,8)",[MISSING,MERCHANT]);
    await assert.rejects(query([{product_id:PRODUCT,quantity:1},{product_id:MISSING,quantity:1}], 'JMD'),/Product currency does not match/);
    assert.deepEqual(await state(),{orders:2,items:2,holds:2,stock:6});
    assert.equal((await db.query('select inventory_quantity from merchant_products where id=$1',[MISSING])).rows[0].inventory_quantity,8);
    await assert.rejects(query([{product_id:PRODUCT,quantity:1}], null),/Product currency does not match/);
    assert.deepEqual(await state(),{orders:2,items:2,holds:2,stock:6});

  } finally {await db.close();}
});
