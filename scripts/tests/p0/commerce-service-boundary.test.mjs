import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const read = p => readFile(new URL('../../../'+p,import.meta.url),'utf8');
const base = await read('supabase/migrations/202607280008_payment_commerce_hardening.sql');
const direct = await read('supabase/migrations/202607280009_merchant_direct_commerce.sql');
const migration = await read('supabase/migrations/20261224151049_contain_commerce_service_boundary.sql');
const BUYER='10000000-0000-4000-8000-000000000001';
const MERCHANT='10000000-0000-4000-8000-000000000002';
const OTHER='10000000-0000-4000-8000-000000000003';
const PRODUCT='20000000-0000-4000-8000-000000000001';
const X='30000000-0000-4000-8000-000000000001';
const items=JSON.stringify([{product_id:PRODUCT,quantity:2}]);
const rpc=[
  ['reserve_commerce_order(uuid,jsonb,text,integer)',`reserve_commerce_order('${BUYER}','${items}'::jsonb,'USD',30)`],
  ['capture_commerce_order(uuid,text,text)',`capture_commerce_order('${X}','synthetic-intent',null)`],
  ['capture_direct_commerce_order(uuid,text,text,text,text,numeric,numeric,jsonb)',`capture_direct_commerce_order('${X}','synthetic-intent',null,null,null,0,0,null)`],
  ['release_commerce_order(uuid,text)',`release_commerce_order('${X}','test')`]
];
const privateTables=['stripe_events','stripe_event_processing','stripe_webhook_events','commerce_inventory_reservations','merchant_settlement_ledger'];
const fixture=`create role anon; create role authenticated; create role service_role BYPASSRLS;
create schema auth; create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth to anon,authenticated,service_role;
grant execute on function auth.uid() to anon,authenticated,service_role;
create table auth.users(id uuid primary key,raw_user_meta_data jsonb not null default '{}'::jsonb);
create table public.users(id uuid primary key);
create table public.merchant_products(id uuid primary key, merchant_id uuid, is_active boolean, name text,price numeric(12,2),price_usd numeric(12,2),inventory_quantity integer,inventory_count integer);
create table public.stripe_events(id uuid primary key default gen_random_uuid(),payload jsonb,created_at timestamptz default now());
create table public.stripe_webhook_events(id uuid primary key default gen_random_uuid(),stripe_event_id text unique not null,event_type text not null,event_data jsonb not null,processed boolean default false,processing_error text,created_at timestamptz default now(),processed_at timestamptz);
create table public.stripe_payment_intents(id uuid primary key default gen_random_uuid(),user_id uuid references auth.users(id),stripe_payment_intent_id text unique not null,amount numeric(10,2),currency text,status text,payment_method_types text[],metadata jsonb,last_payment_error jsonb,created_at timestamptz default now(),updated_at timestamptz default now());
alter table public.stripe_webhook_events enable row level security;
alter table public.stripe_payment_intents enable row level security;
create policy "Only admins can view webhook events" on public.stripe_webhook_events for select using (exists (select 1 from auth.users where id=auth.uid() and raw_user_meta_data->>'role'='admin'));
create policy "System can manage webhook events" on public.stripe_webhook_events for all using (true) with check (true);
create policy "System can manage all payment intents" on public.stripe_payment_intents for all using (true) with check (true);
create policy "Users can view their own payment intents" on public.stripe_payment_intents for select using (user_id=auth.uid());
`;
async function role(db,r,id='') {await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);if(r)await db.exec('set role '+r);}
async function one(db,q,args=[]){return (await db.query(q,args)).rows[0];}
async function reserve(db){return one(db,"select (public.reserve_commerce_order($1,$2::jsonb,'USD',30)).id as id",[BUYER,items]);}
test('commerce service-boundary contract',async t=>{
 const db=new PGlite();
 try{
  await db.exec(fixture);await db.exec(base);await db.exec(direct);
  await db.exec('GRANT ALL ON ALL TABLES IN SCHEMA public TO anon,authenticated,service_role');
  for(const [sig] of rpc) await db.exec('GRANT EXECUTE ON FUNCTION public.'+sig+' TO PUBLIC,anon,authenticated,service_role');
  await db.exec(`INSERT INTO auth.users(id) VALUES('${BUYER}'),('${MERCHANT}'),('${OTHER}');
INSERT INTO public.users(id) VALUES('${BUYER}'),('${MERCHANT}'),('${OTHER}');
INSERT INTO public.merchant_products(id,merchant_id,is_active,name,price,inventory_quantity,inventory_count) VALUES('${PRODUCT}','${MERCHANT}',true,'Synthetic item',50,8,8);
INSERT INTO public.stripe_payment_intents(user_id,stripe_payment_intent_id,amount,currency,status) VALUES('${BUYER}','fixture-a',50,'USD','processing'),('${OTHER}','fixture-b',10,'USD','processing');`);
  await db.exec(migration);
  await t.test('provider and accounting internals remain service-only',async()=>{
   for(const name of privateTables){
    assert.equal((await one(db,'select relrowsecurity as r from pg_class where oid=$1::regclass',['public.'+name])).r,true);
    for(const perm of ['SELECT','INSERT','UPDATE','DELETE']){
     assert.equal((await one(db,"select has_table_privilege('anon',$1,$2) as ok",['public.'+name,perm])).ok,false);
     assert.equal((await one(db,"select has_table_privilege('authenticated',$1,$2) as ok",['public.'+name,perm])).ok,false);
     assert.equal((await one(db,"select has_table_privilege('service_role',$1,$2) as ok",['public.'+name,perm])).ok,true);
    }
   }
  });
  await t.test('elevated order state transitions are not client-callable',async()=>{
   for(const [sig] of rpc){
    for(const r of ['anon','authenticated','service_role']) assert.equal((await one(db,"select has_function_privilege($1,$2,'EXECUTE') ok",[r,'public.'+sig])).ok,r==='service_role');
   }
   for(const r of ['anon','authenticated']){
    await role(db,r,r==='authenticated'?BUYER:'');
    for(const [,fn] of rpc) await assert.rejects(db.query('select public.'+fn),/permission denied/i);
   }
   await role(db,null);
  });
  await t.test('customer sees only own existing provider intent and cannot change status',async()=>{
   await role(db,'authenticated',BUYER);
   assert.deepEqual((await db.query('select stripe_payment_intent_id from public.stripe_payment_intents')).rows.map(x=>x.stripe_payment_intent_id),['fixture-a']);
   await assert.rejects(db.exec("update public.stripe_payment_intents set status='succeeded' where stripe_payment_intent_id='fixture-a'"),/permission denied/i);
   await role(db,'anon'); await assert.rejects(db.query('select * from public.stripe_payment_intents'),/permission denied/i);
   await role(db,null);
  });
  await t.test('service records synthetic provider events using existing tables',async()=>{
   await role(db,'service_role');
   await db.exec("insert into public.stripe_webhook_events(stripe_event_id,event_type,event_data) values('synthetic','fixture','{}'); update public.stripe_webhook_events set processed=true where stripe_event_id='synthetic'");
   assert.equal((await one(db,"select processed p from public.stripe_webhook_events where stripe_event_id='synthetic'")).p,true);
   await role(db,'authenticated',BUYER);await assert.rejects(db.query('select * from public.stripe_webhook_events'),/permission denied/i);
   await role(db,null);
  });
  await t.test('synthetic server reservation and release preserve stock and cancellation state',async()=>{
   await role(db,'service_role'); const {id}=await reserve(db);
   assert.equal((await one(db,"select inventory_quantity q from public.merchant_products where id=$1",[PRODUCT])).q,6);
   await db.query("select public.release_commerce_order($1,'fixture-cancel')",[id]);
   assert.equal((await one(db,"select payment_status s from public.commerce_orders where id=$1",[id])).s,'cancelled');
   assert.equal((await one(db,"select inventory_quantity q from public.merchant_products where id=$1",[PRODUCT])).q,8);
   await role(db,null);
  });
  await t.test('server capture persists blocked settlement exactly once and customer can read own order',async()=>{
   await role(db,'service_role'); const {id}=await reserve(db);
   await db.query("select public.capture_commerce_order($1,'synthetic-intent-a','synthetic-charge-a')",[id]);
   await db.query("select public.capture_commerce_order($1,'synthetic-intent-a','synthetic-charge-a')",[id]);
   assert.equal((await one(db,"select payment_status s from public.commerce_orders where id=$1",[id])).s,'paid');
   const ledger=await one(db,"select count(*)::int n,min(status) s from public.merchant_settlement_ledger where order_id=$1",[id]); assert.equal(ledger.n,1);assert.equal(ledger.s,'blocked');
   await role(db,'authenticated',BUYER); assert.equal((await one(db,'select count(*)::int n from public.commerce_orders where id=$1',[id])).n,1);
   await role(db,'authenticated',OTHER);assert.equal((await one(db,'select count(*)::int n from public.commerce_orders where id=$1',[id])).n,0);
   await role(db,null);
  });
  await t.test('server direct capture persists the existing merchant-direct contract without platform payout',async()=>{
   await role(db,'service_role'); const {id}=await reserve(db);
   await db.query("select public.capture_direct_commerce_order($1,'synthetic-intent-b','synthetic-charge-b','synthetic-session','synthetic-account',0,0,null)",[id]);
   assert.equal((await one(db,"select payment_status s from public.commerce_orders where id=$1",[id])).s,'paid');
   assert.equal((await one(db,"select count(*)::int n from public.merchant_settlement_ledger where order_id=$1",[id])).n,0);
   await role(db,null);
  });
 }finally{await db.close();}
});
