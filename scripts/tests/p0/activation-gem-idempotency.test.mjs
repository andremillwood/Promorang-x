// Disposable local PGlite only. No network access, production credentials, or customer data.
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const read = path => readFile(new URL('../../../'+path,import.meta.url),'utf8');
const forward=await read('supabase/migrations/20261231215000_bind_activation_gem_idempotency.sql');
const rollback=await read('docs/recovery/activation-gem-idempotency-rollback.sql');
const economy=await read('supabase/migrations/202607010002_canonical_economy.sql');
const activation=await read('supabase/migrations/202607120003_gem_native_activation_economy.sql');
const commerce=await read('supabase/migrations/202607120002_activation_commerce.sql');
const uuid=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const [a,b,manager,recipient,proposal,otherProposal,tier,tier2,payout,payout2]=[1,2,3,4,5,6,7,8,9,10].map(uuid);
const mismatch=/Request key conflicts/;
const first=(db,q,params)=>db.query(q,params).then(r=>r.rows[0]);
const ddl=(src,name)=>src.match(new RegExp('create table if not exists public\\.'+name+' \\([\\s\\S]*?\\n\\);'))[0];
const actor=async(db,user,fn,role='authenticated')=>{
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user||'']);
  await db.exec('set role '+role);
  try{return await fn();}finally{await db.exec('reset role');}
};
const secure=(db,user,prop,amount,key)=>actor(db,user,()=>first(db,'select * from secure_activation_gems($1,$2,$3)',[prop,amount,key]));
const buy=(db,user,t,key)=>actor(db,user,()=>first(db,'select * from purchase_activation_access_with_gems($1,$2)',[t,key]));
const release=(db,user,id,key)=>actor(db,user,()=>first(db,'select * from release_activation_payout_gems($1,$2)',[id,key]));
const refund=(db,user,id,key)=>actor(db,user,()=>first(db,'select * from refund_activation_gem_reservation($1,$2)',[id,key]));
const post=(db,user,currency,amount,type,source,key,ref=null,table=null)=>
  actor(db,null,()=>first(db,'select * from post_economy_transaction($1,$2,$3,$4,$5,$6,$7,$8)',[user,currency,amount,type,source,key,ref,table]),'service_role');
const snapshot=async db=>{
  const result={};
  for(const table of ['economy_wallets','economy_transactions','activation_gem_reserves','activation_gem_reservations','activation_access_tiers','activation_access_passes','activation_payout_allocations','activation_funding_events'])
    result[table]=(await db.query('select to_jsonb(t) row from '+table+' t order by to_jsonb(t)::text')).rows;
  return result;
};
const unchanged=async(db,fn,error)=>{const before=await snapshot(db);await assert.rejects(fn,error);assert.deepEqual(await snapshot(db),before);};
async function fixture(){
  const db=new PGlite();
  await db.exec(`
    create role anon;create role authenticated;create role service_role bypassrls;
    create schema auth;create table auth.users(id uuid primary key);create table public.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to anon,authenticated,service_role;
    create table proposals(id uuid primary key,planner_id uuid,brand_id uuid,lifecycle_state text);
    create table organization_members(organization_id uuid,user_id uuid);
    create table activation_collaborators(id uuid primary key,proposal_id uuid,status text,role text,invited_user_id uuid,invited_organization_id uuid);
    create table moments(id uuid primary key);create table activation_contributions(id uuid primary key);
    create table organizations(id uuid primary key);create table proof_submissions(id uuid primary key);create table manual_payout_queue(id uuid primary key);
CREATE OR REPLACE FUNCTION public.can_manage_activation(p_proposal_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select auth.uid() is not null and exists (
    select 1
    from public.proposals p
    where p.id = p_proposal_id
      and (
        p.planner_id = auth.uid()
        or exists (
          select 1 from public.organization_members om
          where om.organization_id = p.brand_id and om.user_id = auth.uid()
        )
        or exists (
          select 1 from public.activation_collaborators ac
          where ac.proposal_id = p.id
            and ac.status = 'accepted'
            and ac.role in ('host', 'venue', 'merchant', 'brand', 'agency', 'scene_lead')
            and (
              ac.invited_user_id = auth.uid()
              or exists (
                select 1 from public.organization_members om
                where om.organization_id = ac.invited_organization_id
                  and om.user_id = auth.uid()
              )
            )
        )
      )
  );
$function$;
  `);
  await db.exec(economy);
  for(const name of ['activation_access_tiers','activation_access_passes','activation_funding_events','activation_payout_allocations'])
    await db.exec(ddl(commerce,name).replace("encode(gen_random_bytes(12), 'hex')","replace(gen_random_uuid()::text,'-','')"));
  await db.exec("create unique index uq_activation_pass_user_tier_active on activation_access_passes(tier_id,user_id) where status in ('reserved','active','used')");
  for(const name of ['activation_gem_reserves','activation_gem_reservations']) await db.exec(ddl(activation,name));
  await db.exec(`
    alter table activation_access_tiers alter currency set default 'GEMS';
    alter table activation_access_tiers add check (upper(currency)='GEMS');
    alter table activation_access_passes alter currency set default 'GEMS';
    alter table activation_access_passes add check (upper(currency)='GEMS');
    alter table activation_funding_events alter currency set default 'GEMS';
    alter table activation_funding_events add check (upper(currency)='GEMS');
    alter table activation_payout_allocations alter currency set default 'GEMS';
    alter table activation_payout_allocations add check (upper(currency)='GEMS');
    alter table activation_gem_reservations enable row level security;
    grant select on activation_gem_reservations to authenticated;
    create policy own_res on activation_gem_reservations for select using (user_id=auth.uid() or can_manage_activation(proposal_id));
    grant all on all tables in schema public to service_role;
  `);
  await db.exec(rollback);
  await db.exec(`
    grant execute on function secure_activation_gems(uuid,numeric,text),purchase_activation_access_with_gems(uuid,text),release_activation_payout_gems(uuid,text),refund_activation_gem_reservation(uuid,text) to anon,authenticated,service_role;
    insert into auth.users values ('${a}'),('${b}'),('${manager}'),('${recipient}');
    insert into users select id from auth.users;
    insert into proposals values ('${proposal}','${manager}',null,'funding'),('${otherProposal}','${manager}',null,'funding');
    insert into activation_access_tiers(id,proposal_id,name,access_type,price,capacity,status) values ('${tier}','${proposal}','fixture','paid',10,1,'open'),('${tier2}','${otherProposal}','fixture 2','paid',20,2,'open');
    insert into activation_payout_allocations(id,proposal_id,recipient_user_id,purpose,amount,release_condition,status) values ('${payout}','${proposal}','${recipient}','fixture',5,'fixture','earned'),('${payout2}','${proposal}','${recipient}','fixture2',7,'fixture','earned');
  `);
  await post(db,a,'gems',100,'earn','fixture_opening','opening-a');
  await post(db,b,'gems',100,'earn','fixture_opening','opening-b');
  return db;
}
const md5List=async db=>(await db.query("select proname,md5(prosrc) body,proacl::text acl from pg_proc where proname in ('post_economy_transaction','secure_activation_gems','purchase_activation_access_with_gems','release_activation_payout_gems','refund_activation_gem_reservation') order by proname")).rows;

test('reproduce old confidentiality and ledger mismatch using only synthetic users',async()=>{
 const db=await fixture();
 try {
   const reservation=await secure(db,a,proposal,15,'fund-original');
   const leaked=await secure(db,b,otherProposal,33,'fund-original');
   assert.equal(leaked.user_id,a);assert.equal(leaked.id,reservation.id);
   await post(db,a,'gems',1,'earn','fixture_collision','purchase-old:debit');
   const before=await first(db,"select gems from economy_wallets where user_id=$1",[b]);
   const pass=await buy(db,b,tier,'purchase-old');
   assert.equal(pass.amount_paid,'10.00');
   assert.deepEqual(await first(db,"select gems from economy_wallets where user_id=$1",[b]),before);
 }finally{await db.close();}
});

test('migration keeps ACLs, exact operations and immutable retries; mismatches leave every table unchanged',async t=>{
 const db=await fixture();
 try {
  const old=await md5List(db);
  assert.deepEqual(Object.fromEntries(old.map(x=>[x.proname,x.body])),{
    post_economy_transaction:'1b52d6092d54b9f88301d1859448cfed',
    purchase_activation_access_with_gems:'c0355e5d9e317bd7718512fac0741cd5',
    refund_activation_gem_reservation:'006235d2db8ffae571d28b5999a5d7b5',
    release_activation_payout_gems:'e62083aa38b961fbba8e2d231d88056f',
    secure_activation_gems:'fcf9043ce5c899dfa6f68cbb64391a1f'
  });
  const pre=await snapshot(db);await db.exec(forward);
  assert.deepEqual(await snapshot(db),pre);
  assert.deepEqual((await md5List(db)).map(x=>[x.proname,x.acl]),old.map(x=>[x.proname,x.acl]));
  await t.test('full ledger tuple and service role',async()=>{
    const original=await post(db,a,'points',5,'earn','fixture','tuple-test',proposal,'proposals');
    const state=await snapshot(db);
    assert.equal((await post(db,a,'points',5,'earn','fixture','tuple-test',proposal,'proposals')).id,original.id);
    assert.deepEqual(await snapshot(db),state);
    for(const args of [[b,'points',5,'earn','fixture',proposal,'proposals'],[a,'gems',5,'earn','fixture',proposal,'proposals'],[a,'points',6,'earn','fixture',proposal,'proposals'],[a,'points',5,'spend','fixture',proposal,'proposals'],[a,'points',5,'earn','wrong',proposal,'proposals'],[a,'points',5,'earn','fixture',otherProposal,'proposals'],[a,'points',5,'earn','fixture',proposal,null]]){
      const [u,c,amt,k,s,r,tb]=args;await unchanged(db,()=>post(db,u,c,amt,k,s,'tuple-test',r,tb),mismatch);
    }
    await actor(db,a,()=>assert.rejects(first(db,"select post_economy_transaction($1,'gems',10,'earn','fixture','direct-auth')",[a]),/permission denied/));
  });
  let funding,pass;
  await t.test('funding same-operation retry and no cross-actor/purpose/proposal/amount disclosure',async()=>{
    funding=await secure(db,a,proposal,40,'fund-safe');
    const before=await snapshot(db);assert.equal((await secure(db,a,proposal,40,'fund-safe')).id,funding.id);assert.deepEqual(await snapshot(db),before);
    for(const [u,p,v] of [[b,proposal,40],[a,otherProposal,40],[a,proposal,41]])await unchanged(db,()=>secure(db,u,p,v,'fund-safe'),mismatch);
    await unchanged(db,()=>buy(db,a,tier,'fund-safe'),mismatch);
    await post(db,b,'gems',1,'earn','fixture_collision','fund-collision:debit');
    await unchanged(db,()=>secure(db,a,proposal,2,'fund-collision'),mismatch);
    await unchanged(db,()=>secure(db,null,proposal,2,'fund-anon'),/Sign in/);
  });
  await t.test('paid access retry after sold out; no cross-actor, tier, purpose or wrong ledger reference',async()=>{
    pass=await buy(db,a,tier,'purchase-safe');
    assert.equal((await first(db,'select status from activation_access_tiers where id=$1',[tier])).status,'sold_out');
    const before=await snapshot(db);assert.equal((await buy(db,a,tier,'purchase-safe')).id,pass.id);assert.deepEqual(await snapshot(db),before);
    await unchanged(db,()=>buy(db,b,tier,'purchase-safe'),mismatch);
    await unchanged(db,()=>buy(db,a,tier2,'purchase-safe'),mismatch);
    await unchanged(db,()=>secure(db,a,proposal,10,'purchase-safe'),mismatch);
    await post(db,b,'gems',-20,'spend','activation_access_purchase','purchase-collision:debit',tier,'activation_access_tiers');
    await unchanged(db,()=>buy(db,b,tier2,'purchase-collision'),mismatch);
    await unchanged(db,()=>buy(db,null,tier2,'purchase-anon'),/Sign in/);
  });
  await t.test('manager payout retries, no unauthorized receipt, no wrong amount/source transition',async()=>{
    await post(db,recipient,'gems',5,'earn','fixture','payout-wrong');
    await unchanged(db,()=>release(db,manager,payout,'payout-wrong'),mismatch);
    await unchanged(db,()=>release(db,a,payout,'payout-safe'),/Not authorized/);
    const paid=await release(db,manager,payout,'payout-safe');assert.equal(paid.status,'paid');
    const before=await snapshot(db);assert.equal((await release(db,manager,payout,'payout-safe')).id,paid.id);assert.deepEqual(await snapshot(db),before);
    await unchanged(db,()=>release(db,a,payout,'payout-safe'),/Not authorized/);
    await unchanged(db,()=>release(db,null,payout,'payout-safe'),/Not authorized/);
    await db.query("insert into activation_collaborators(id,proposal_id,status,role,invited_user_id) values($1,$2,'accepted','host',$3)",[uuid(30),proposal,b]);
    const managerRetry=await snapshot(db);assert.equal((await release(db,b,payout,'payout-safe')).id,paid.id);assert.deepEqual(await snapshot(db),managerRetry);
    await db.query('delete from activation_collaborators where id=$1',[uuid(30)]);
    await unchanged(db,()=>release(db,manager,payout,'payout-other'),mismatch);
    await unchanged(db,()=>release(db,manager,payout2,'payout-safe'),mismatch);
  });
  await t.test('manager refund retry, no unrelated ledger and no unauthorized receipt',async()=>{
    const reservation=await first(db,"select id from activation_gem_reservations where access_pass_id=$1",[pass.id]);
    await post(db,a,'gems',2,'refund','activation_gem_refund','refund-wrong',reservation.id,'activation_gem_reservations');
    await unchanged(db,()=>refund(db,manager,reservation.id,'refund-wrong'),mismatch);
    await unchanged(db,()=>refund(db,b,reservation.id,'refund-safe'),/Not authorized/);
    const refunded=await refund(db,manager,reservation.id,'refund-safe');assert.equal(refunded.status,'refunded');
    assert.equal((await first(db,'select status from activation_access_passes where id=$1',[pass.id])).status,'refunded');
    const before=await snapshot(db);assert.equal((await refund(db,manager,reservation.id,'refund-safe')).id,refunded.id);assert.deepEqual(await snapshot(db),before);
    await unchanged(db,()=>refund(db,b,reservation.id,'refund-safe'),/Not authorized/);
    await unchanged(db,()=>refund(db,null,reservation.id,'refund-safe'),/Not authorized/);
    await unchanged(db,()=>refund(db,manager,reservation.id,'refund-other'),mismatch);
    await secure(db,b,proposal,10,'fund-extra');
    await unchanged(db,()=>refund(db,manager,funding.id,'refund-safe'),mismatch);
  });
  await t.test('historical nominal reservation without exact ledger and later funding constraint failure stay unchanged',async()=>{
    await db.query("insert into activation_gem_reservations(proposal_id,user_id,amount_gems,purpose,idempotency_key) values($1,$2,8,'activation_funding','historical-bad')",[otherProposal,b]);
    await unchanged(db,()=>secure(db,b,otherProposal,8,'historical-bad'),mismatch);
    const orphan=await first(db,"select id from activation_gem_reservations where idempotency_key='historical-bad'");
    await unchanged(db,()=>refund(db,manager,orphan.id,'orphan-no-reserve'),/Reservation funding requires review/);
    const verifiedFunding=await secure(db,b,otherProposal,9,'fixture-refundable-funding');
    const fundedRefund=await refund(db,manager,verifiedFunding.id,'fixture-funding-refund');
    assert.equal(fundedRefund.refunded_gems,'9.00');
    const fundedState=await snapshot(db);
    assert.equal((await refund(db,manager,verifiedFunding.id,'fixture-funding-refund')).id,fundedRefund.id);
    assert.deepEqual(await snapshot(db),fundedState);
    const verifiedButUnreserved=await secure(db,b,otherProposal,7,'fixture-verified-funding');
    await db.query('delete from activation_gem_reserves where proposal_id=$1',[otherProposal]);
    await unchanged(db,()=>refund(db,manager,verifiedButUnreserved.id,'verified-no-reserve'),/Insufficient secured Gems/);
    await db.query("insert into activation_funding_events(proposal_id,payer_user_id,amount,currency,event_type,provider,provider_reference,verified_by) values($1,$2,8,'GEMS','captured','gem_wallet','fixture-event-conflict','ledger')",[otherProposal,b]);
    await unchanged(db,()=>secure(db,b,otherProposal,8,'fixture-event-conflict'),/duplicate key/);
  });
  await t.test('unexpected unique violation rolls back wallet update and propagates (not null receipt)',async()=>{
    await db.exec("create unique index synthetic_unexpected_unique on economy_transactions(source) where source='fixture_unique'");
    await post(db,a,'gems',1,'earn','fixture_unique','unique-first');
    await unchanged(db,()=>post(db,b,'gems',1,'earn','fixture_unique','unique-second'),/duplicate key/);
    await db.exec("drop index synthetic_unexpected_unique");
  });
  await t.test('exact rollback restores original function bodies and ACLs without touching data',async()=>{
    const before=await snapshot(db);await db.exec(rollback);assert.deepEqual(await md5List(db),old);assert.deepEqual(await snapshot(db),before);
  });
 }finally{await db.close();}
});
