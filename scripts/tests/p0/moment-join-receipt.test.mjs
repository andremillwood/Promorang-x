// Real isolated PostgreSQL catalog/queries using the same source-backed receipt
// checks as the legacy join path; no production account, payment or ledger.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {verifyMomentJoinQuote}=require('../../../backend/lib/momentJoinBoundary.js');
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');
const user='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const moment='33333333-3333-4333-8333-333333333333';
const another='44444444-4444-4444-8444-444444444444';
const quote={object_type:'moment',object_id:moment,access_type:'join',rule_id:null,allowed:true,
  already_unlocked:true,base_key_cost:5,raw_key_cost:5,final_key_cost:0,key_cost_multiplier:1};
const key='moment_join:spend:'+moment+':promokeys';
const src=await readFile(new URL('../../../supabase/migrations/202605050009_access_rules_key_gating.sql',import.meta.url),'utf8');
const start=src.indexOf('CREATE OR REPLACE FUNCTION public.record_access_unlock(');
const end=src.indexOf('END $$;',start);
assert.ok(start>=0&&end>start);
const exactFunction=src.slice(start,end+'END $$;'.length);
async function fixture() {
  const db=new PGlite();
  await db.exec(`
    create table public.access_rules(id uuid primary key default gen_random_uuid(),object_type text,object_id text,access_type text,
      is_active boolean,starts_at timestamptz,ends_at timestamptz);
    create table public.access_unlocks(id uuid primary key default gen_random_uuid(),user_id uuid not null,access_rule_id uuid,
      object_type text not null,object_id text not null,access_type text not null,keys_spent integer not null check(keys_spent>=0),
      tier_key text,status text not null check(status in ('reserved','consumed','refunded','expired')),metadata jsonb default '{}',
      created_at timestamptz not null default now(),updated_at timestamptz not null default now());
    create unique index access_unlock_scope on public.access_unlocks(user_id,object_type,object_id,access_type) where status='consumed';
    create table public.economy_transactions(id uuid primary key default gen_random_uuid(),user_id uuid not null,currency text not null,
      source text not null,reference_id uuid,transaction_type text not null,amount numeric not null,idempotency_key text unique not null);
    ${exactFunction}
  `);
  // Minimal PostgREST-style adapter whose only operations are parametrized SELECTs.
  // Runtime filters flow into actual PostgreSQL instead of static mocked results.
  const adapter={from(table){
    assert.ok(['access_unlocks','economy_transactions'].includes(table));let cols,limit=1000;const where=[],values=[];
    const allowed=new Set(['user_id','currency','reference_id','object_type','object_id','access_type','status']);
    async function read(single){
      const sql='select '+cols+' from public.'+table+(where.length?' where '+where.join(' and '):'')+' limit '+limit;
      const {rows}=await db.query(sql,values);
      if(single)return {data:rows.length===1?rows[0]:null,error:rows.length>1?Error('ambiguous'):null};
      return {data:rows,error:null};
    }
    const b={select(v){assert.match(v,/^[a-z_,]+$/);cols=v;return b;},
      eq(k,v){assert.ok(allowed.has(k));values.push(v);where.push(k+'=$'+values.length);return b;},
      limit(v){assert.ok(Number.isSafeInteger(v));limit=v;return b;},maybeSingle:()=>read(true),
      then:(resolve,reject)=>read(false).then(resolve,reject)};return b;
  }};
  return {db,adapter};
}
async function issue(db,actor=user,object=moment,amount=5){
  return db.query("select (public.record_access_unlock($1,'moment',$2,'join',$3)).id",[actor,object,amount]);
}
async function spend(db,actor=user,object=moment,amount=-5,source='moment_join',idempotency=key,type='spend'){
  return db.query('insert into public.economy_transactions(user_id,currency,source,reference_id,transaction_type,amount,idempotency_key) values($1,\'promokeys\',$2,$3,$4,$5,$6)',[actor,source,object,type,amount,idempotency]);
}
test('exact scoped immutable receipt query denies nominal/cross-actor unlock and accepts actor-bound debit only once',async()=>{
  const {db,adapter}=await fixture();
  try {
    await issue(db);
    await spend(db,other,moment,-5,'moment_join','other-key');
    await spend(db,user,another,-5,'moment_join','different-moment');
    await assert.rejects(verifyMomentJoinQuote({db:adapter,userId:user,momentId:moment,quote}), e=>e.code==='MOMENT_ADMISSION_REVIEW_REQUIRED');
    await spend(db);
    const accepted=await verifyMomentJoinQuote({db:adapter,userId:user,momentId:moment,quote});
    assert.equal(accepted.reusedVerifiedAdmission,true);
    assert.equal(accepted.unlock.user_id,user);
    const again=await verifyMomentJoinQuote({db:adapter,userId:user,momentId:moment,quote});
    assert.equal(again.unlock.id,accepted.unlock.id);
    assert.equal((await db.query("select count(*)::int count from public.economy_transactions where user_id=$1 and reference_id=$2",[user,moment])).rows[0].count,1);
    await spend(db,user,moment,5,'access_unlock_refund','refund-key','earn');
    await assert.rejects(verifyMomentJoinQuote({db:adapter,userId:user,momentId:moment,quote}), e=>e.code==='MOMENT_ADMISSION_REVIEW_REQUIRED');
  } finally {await db.close();}
});
test('actual unchanged unlock RPC partial unique index preserves one row and distinguishes fresh versus conflict timestamp',async()=>{
  const {db}=await fixture();
  try{
    await issue(db,user,moment,0);
    let before=(await db.query("select id,created_at=updated_at fresh,keys_spent from public.access_unlocks where user_id=$1",[user])).rows[0];
    assert.equal(before.fresh,true); assert.equal(before.keys_spent,0);
    await db.query('select pg_sleep(0.002)');
    await issue(db,user,moment,0);
    let after=(await db.query("select id,created_at=updated_at fresh,keys_spent from public.access_unlocks where user_id=$1",[user])).rows[0];
    assert.equal(after.id,before.id);assert.equal(after.fresh,false);assert.equal(after.keys_spent,0);
    assert.equal((await db.query('select count(*)::int count from public.access_unlocks')).rows[0].count,1);
  }finally{await db.close();}
});
