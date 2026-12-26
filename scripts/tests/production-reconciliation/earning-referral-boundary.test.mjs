import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {PGlite} from '@electric-sql/pglite';
const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002',SOURCE='20000000-0000-4000-8000-000000000001',D='20000000-0000-4000-8000-000000000002';
const credit='public.credit_user_earning(uuid,text,numeric,text,text,uuid,jsonb)',award='public.award_direct_referral_commission(uuid,text,numeric,text,uuid,text,jsonb)';
const read=p=>readFile(new URL('./'+p,import.meta.url),'utf8');
test('earning and referral service-only boundary on synthetic fixtures',async t=>{
 const db=new PGlite(); const q=(s,a=[])=>db.query(s,a);const one=async(s,a=[]) => (await q(s,a)).rows[0];
 const actor=async(r,uid='')=>{await db.exec('reset role');await q("select set_config('qa.actor',$1,false)",[uid]);if(r)await db.exec("set role "+r)};
 const snapshot=async()=>{const out={};for(const t of ['economy_wallets','economy_transactions','user_earning_credits','referral_commissions','user_referrals'])out[t]=(await q('select * from public.'+t+' order by 1')).rows;return out};
 try{
 const fixture=await read('earning-referral-boundary-fixture.sql');
 const priorMigration=await readFile(new URL('../../../supabase/migrations/20261226060052_contain_canonical_economy_ledger_access.sql',import.meta.url));
 assert.equal(createHash('sha256').update(priorMigration).digest('hex'),'1434454f777fc77b372bf5ee88646787241bef2925b864b5e6b3e8fed7b99aa2','Prior applied ledger migration is immutable');
 assert.ok(fixture.includes(priorMigration.toString('utf8')),'Synthetic referral fixture must include exact prior ledger boundary');
 await db.exec(fixture);
 await q('insert into public.users(id) values($1),($2)',[A,B]);
 await q("insert into public.user_referrals(referrer_id,referred_id,referral_code) values($1,$2,'SYNTHETIC')",[A,B]);
 const before=await snapshot(), hashes=[];for(const sig of [credit,award])hashes.push((await one('select md5(pg_get_functiondef($1::regprocedure)) hash',[sig])).hash);
 const appliedMigration=await readFile(new URL('../../../supabase/migrations/20261226060532_contain_earning_referral_primitives.sql',import.meta.url));
 assert.equal(createHash('sha256').update(appliedMigration).digest('hex'),'c5f5a99a73bba6112fe755e6643091bb5bd5408f3a8342c703a33e9a7ac60417','Do not edit an already applied migration; reconcile via a new approved migration');
 await db.exec(appliedMigration.toString('utf8'));assert.deepEqual(await snapshot(),before);
 await t.test('literal only-server primitive execution without definition change',async()=>{
  for(const[i,sig]of [credit,award].entries()){
   assert.equal((await one('select md5(pg_get_functiondef($1::regprocedure)) hash',[sig])).hash,hashes[i]);
   for(const role of ['anon','authenticated','service_role'])assert.equal((await one("select has_function_privilege($1,$2,'EXECUTE') ok",[role,sig])).ok,role==='service_role');
  }
 });
 await t.test('both anonymous and authenticated own/foreign direct RPC calls denied before any state change',async()=>{
  for(const r of ['anon','authenticated']){
   await actor(r,r==='authenticated'?B:'');
   for(const uid of [A,B]){
    await assert.rejects(q("select public.credit_user_earning($1,'fixture',100,'points','fixture',$2,'{}')",[uid,SOURCE]),/permission denied/);
    await assert.rejects(q("select public.award_direct_referral_commission($1,'fixture',100,'points',$2,'fixture','{}')",[uid,SOURCE]),/permission denied/);
   }
  }
  await actor(null);assert.deepEqual(await snapshot(),before);
 });
 await t.test('existing service earning, nested referral trigger and 5% rate remain intact',async()=>{
  await actor('service_role');
  assert.equal((await one("select public.credit_user_earning($1,'fixture',100,'points','fixture',$2,'{}') ok",[B,SOURCE])).ok,true);
  await actor(null);
  assert.equal(Number((await one('select points from public.economy_wallets where user_id=$1',[B])).points),100);
  assert.equal(Number((await one('select points from public.economy_wallets where user_id=$1',[A])).points),5);
  const commission=await one('select commission_rate,commission_amount,status from public.referral_commissions');
  assert.equal(Number(commission.commission_rate),0.05);assert.equal(Number(commission.commission_amount),5);assert.equal(commission.status,'paid');
  const r=await one('select status,total_commission_paid from public.user_referrals');assert.equal(r.status,'active');assert.equal(Number(r.total_commission_paid),5);
  assert.equal(Number((await one('select referral_earnings_points from public.users where id=$1',[A])).referral_earnings_points),5);
  assert.equal(Number((await one('select count(*) n from public.economy_reconciliation where difference<>0')).n),0);
 });
 await t.test('same stable source is idempotent and prior service direct commission call still authorized',async()=>{
  await actor(null);const prior=await snapshot();
  await actor('service_role');assert.equal((await one("select public.credit_user_earning($1,'fixture',100,'points','fixture',$2,'{}') ok",[B,SOURCE])).ok,false);
  await actor(null);assert.deepEqual(await snapshot(),prior);
  await actor('service_role');assert.equal((await q("select * from public.award_direct_referral_commission($1,'fixture-service',20,'points',$2,'fixture','{}')",[B,D])).rows.length,1);
  await actor(null);assert.equal(Number((await one('select points from public.economy_wallets where user_id=$1',[A])).points),6);
 });
 await t.test('synthetic rollback restores old direct execute grants but changes no records',async()=>{
  await actor(null);const prior=await snapshot();await db.exec(await read('earning-referral-boundary-rollback-fixture.sql'));assert.deepEqual(await snapshot(),prior);
  for(const role of ['anon','authenticated'])for(const sig of [credit,award])assert.equal((await one("select has_function_privilege($1,$2,'EXECUTE') ok",[role,sig])).ok,true);
 });
 }finally{await db.close()}
});
