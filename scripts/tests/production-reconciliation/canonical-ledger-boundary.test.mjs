import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002';
const post='public.post_economy_transaction(uuid,text,numeric,text,text,text,uuid,text,text,jsonb)',convert='public.convert_points_to_promokeys(uuid,integer,text)';
const tables=['economy_wallets','economy_transactions','economy_reconciliation'];
const read=p=>readFile(new URL('./'+p,import.meta.url),'utf8');
test('canonical economy access boundary on synthetic-only database',async t=>{
 const db=new PGlite();const q=(s,a=[])=>db.query(s,a);const one=async(s,a=[]) => (await q(s,a)).rows[0];
 const actor=async(r,uid='')=>{await db.exec('reset role');await q("select set_config('qa.actor',$1,false)",[uid]);if(r)await db.exec("set role "+r)};
 const snapshot=async()=>({wallets:(await q('select * from public.economy_wallets order by user_id')).rows,tx:(await q('select * from public.economy_transactions order by id')).rows});
 try{
 await db.exec(await read('canonical-ledger-boundary-fixture.sql'));
 await q('insert into public.users(id) values($1),($2)',[A,B]);
 // Synthetic ledger setup through existing service primitive; no provider or real-value operation.
 await actor('service_role');
 await q("select public.post_economy_transaction($1,'points',1600,'earn','qa_fixture','qa-opening-a')",[A]);
 await q("select public.post_economy_transaction($1,'points',500,'earn','qa_fixture','qa-opening-b')",[B]);
 await actor(null);const before=await snapshot();
 const hashes=[];for(const sig of [post,convert])hashes.push((await one('select md5(pg_get_functiondef($1::regprocedure)) hash',[sig])).hash);
 const appliedMigration=await readFile(new URL('../../../supabase/migrations/20261226060052_contain_canonical_economy_ledger_access.sql',import.meta.url));
 assert.equal(createHash('sha256').update(appliedMigration).digest('hex'),'1434454f777fc77b372bf5ee88646787241bef2925b864b5e6b3e8fed7b99aa2','Do not edit an already applied migration; reconcile via a new approved migration');
 await db.exec(appliedMigration.toString('utf8'));assert.deepEqual(await snapshot(),before);
 await t.test('unchanged owner RLS and function logic, exact client/server privilege boundaries',async()=>{
  for(const t of tables)for(const p of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'])for(const r of ['anon','authenticated','service_role']){
   assert.equal((await one('select has_table_privilege($1,$2,$3) ok',[r,'public.'+t,p])).ok,r==='service_role'||r==='authenticated'&&t!=='economy_reconciliation'&&p==='SELECT');
  }
  for(const t of tables.slice(0,2))assert.equal((await one('select relrowsecurity from pg_class where oid=$1::regclass',['public.'+t])).relrowsecurity,true);
  for(const [i,sig]of [post,convert].entries()){
   assert.equal((await one('select md5(pg_get_functiondef($1::regprocedure)) hash',[sig])).hash,hashes[i]);
   for(const r of ['anon','authenticated','service_role'])assert.equal((await one("select has_function_privilege($1,$2,'EXECUTE') ok",[r,sig])).ok,r==='service_role');
  }
 });
 await t.test('anonymous and authenticated cannot directly mutate canonical ledgers or read internal view',async()=>{
  for(const r of ['anon','authenticated']){
   await actor(r,r==='authenticated'?A:'');
   await assert.rejects(q('select user_id from public.economy_reconciliation limit 0'),/permission denied/);
   if(r==='anon')for(const t of tables.slice(0,2))await assert.rejects(q('select user_id from public.'+t+' limit 0'),/permission denied/);
   for(const t of tables.slice(0,2)){
    await assert.rejects(q('update public.'+t+' set user_id=user_id'),/permission denied/);
    await assert.rejects(q('delete from public.'+t),/permission denied/);
    await assert.rejects(q('truncate public.'+t),/permission denied/);
   }
   await assert.rejects(q('insert into public.economy_wallets(user_id) values($1)',[A]),/permission denied/);
  }
 });
 await t.test('authenticated reads retain exactly own wallet and transaction, absent identity no rows',async()=>{
  for(const uid of [A,B,'']){
   await actor('authenticated',uid);
   for(const t of tables.slice(0,2))assert.deepEqual((await q('select user_id from public.'+t+' order by user_id')).rows,uid?[{user_id:uid}]:[]);
  }
 });
 await t.test('untrusted primitive calls denied for both own and foreign identities without state change',async()=>{
  await actor(null);const prior=await snapshot();
  for(const r of ['anon','authenticated']){
   await actor(r,r==='authenticated'?A:'');
   for(const uid of [A,B]){
    await assert.rejects(q("select public.post_economy_transaction($1,'points',1,'earn','qa_fixture','qa-denied')",[uid]),/permission denied/);
    await assert.rejects(q("select public.convert_points_to_promokeys($1,1,'qa-convert-denied')",[uid]),/permission denied/);
   }
  }
  await actor(null);assert.deepEqual(await snapshot(),prior);
 });
 await t.test('known service conversion and ledger math unchanged; daily cap retained',async()=>{
  await actor('service_role');
  let wallet=await one("select * from public.convert_points_to_promokeys($1,2,'qa-convert-a')",[A]);
  assert.equal(Number(wallet.points),600);assert.equal(Number(wallet.promokeys),2);
  await assert.rejects(q("select public.convert_points_to_promokeys($1,2,'qa-cap')",[A]),/Daily PromoKey conversion limit/);
  const b=await one('select points,promokeys from public.economy_wallets where user_id=$1',[B]);
  assert.equal(Number(b.points),500);assert.equal(Number(b.promokeys),0);
  assert.equal(Number((await one('select count(*) n from public.economy_reconciliation where difference<>0')).n),0);
 });
 await t.test('representative owner-bound SECURITY DEFINER wrapper retains nested owner execution',async()=>{
  await actor('authenticated',B);await q("select public.qa_owned_wrapper('qa-nested-b')");
  assert.equal(Number((await one('select points from public.economy_wallets where user_id=$1',[B])).points),510);
  await actor(null);assert.equal(Number((await one('select count(*) n from public.economy_reconciliation where difference<>0')).n),0);
 });
 await t.test('synthetic-only rollback restores original ACL without changing balance or transaction records',async()=>{
  await actor(null);const prior=await snapshot();await db.exec(await read('canonical-ledger-boundary-rollback-fixture.sql'));assert.deepEqual(await snapshot(),prior);
  for(const r of ['anon','authenticated']){assert.equal((await one("select has_table_privilege($1,'public.economy_reconciliation','SELECT') ok",[r])).ok,true);assert.equal((await one("select has_function_privilege($1,$2,'EXECUTE') ok",[r,post])).ok,true)}
 });
 }finally{await db.close()}
});
