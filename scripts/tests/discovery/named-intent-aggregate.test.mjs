import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFile} from 'node:fs/promises';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const city='Kingston & St. Andrew';
const uid=n=>`11111111-1111-4111-8111-${String(n).padStart(12,'0')}`;
test('named-intent aggregation exposes only approved labels for five distinct recent signed-in accounts',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create table public.discovery_named_intents(id uuid default gen_random_uuid(),city text not null,query_raw text not null,query_key text not null,user_id uuid,anonymous_id text,created_at timestamptz not null);alter table public.discovery_named_intents enable row level security;revoke all on public.discovery_named_intents from public,anon,authenticated;grant select on public.discovery_named_intents to service_role;`);
  await db.exec(await readFile(new URL('../../../supabase/migrations/20260920010000_public_want_aggregates.sql',import.meta.url),'utf8'));
  await db.exec(await readFile(new URL('../../../supabase/migrations/20261224055146_repair_public_discovery_named_intent_counts.sql',import.meta.url),'utf8'));
  async function row(key,n,days=1,location=city){await db.query('insert into public.discovery_named_intents(city,query_raw,query_key,user_id,anonymous_id,created_at) values($1,$2,$3,$4,$5,now()-($6::int * interval \'1 day\'))',[location,'private raw text '+String(n),key,n===null?null:uid(n),'synthetic-anonymous',days]);}
  for(let n=1;n<=5;n++)await row('live music',n);
  for(let n=0;n<5;n++)await row('live music',1);
  for(let n=6;n<=9;n++)await row('hiking kids',n);
  await row('hiking kids',10,31);await row('hiking kids',null);await row('hiking kids',null);await row('hiking kids',11,1,'Other city');
  for(let n=12;n<=17;n++)await row('unapproved private term',n);
  await db.exec('set role anon');
  const result=await db.query("select city,query_key,query_raw,ask_count, last_asked_at=date_trunc('day',last_asked_at) as day_bucket from public.list_public_discovery_named_intent_counts($1)",[city]);
  assert.equal(result.rows.length,1);assert.equal(result.rows[0].query_key,'live music');assert.equal(result.rows[0].query_raw,'live music');assert.equal(result.rows[0].ask_count,5);assert.equal(result.rows[0].day_bucket,true);
  assert.ok(!JSON.stringify(result.rows).includes('private raw text'));
  await assert.rejects(db.query('select query_raw from public.discovery_named_intents'),/permission denied/);
  await assert.rejects(db.query('select * from public.list_discovery_named_intent_counts($1)',[city]),/permission denied/);
  await db.exec('reset role;set role authenticated');
  const legacy=await db.query('select query_key,query_raw,ask_count from public.list_discovery_named_intent_counts($1)',[city]);
  assert.deepEqual(legacy.rows,[{query_key:'live music',query_raw:'live music',ask_count:5}]);
  await assert.rejects(db.query('select query_raw from public.discovery_named_intents'),/permission denied/);
 }finally{await db.close()}
});
