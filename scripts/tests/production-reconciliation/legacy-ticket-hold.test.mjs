import {test} from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';import {createHash} from 'node:crypto';import {PGlite} from '@electric-sql/pglite';
const A='10000000-0000-4000-8000-000000000001',B='10000000-0000-4000-8000-000000000002',E='20000000-0000-4000-8000-000000000001',T='30000000-0000-4000-8000-000000000001',K='40000000-0000-4000-8000-000000000001',R='50000000-0000-4000-8000-000000000001';
const legacy='public.activate_event_ticket(text,uuid)', canonical=['acquisition.acquisition_action(text,jsonb)','public.acquisition_action(text,jsonb)'];
const read=p=>readFile(new URL('./'+p,import.meta.url),'utf8');
test('legacy ticket hold without touching canonical scanner or synthetic ticket state',async t=>{
 const db=new PGlite();const q=(s,a=[])=>db.query(s,a);const one=async(s,a=[]) => (await q(s,a)).rows[0];
 const actor=async(r)=>{await db.exec('reset role');if(r)await db.exec('set role '+r)};
 const snapshot=async()=>({ticket:(await q('select * from public.event_tickets order by id')).rows,rsvp:(await q('select * from public.event_rsvps order by id')).rows});
 const catalog=async sig=>({definition:(await one('select md5(pg_get_functiondef($1::regprocedure)) hash',[sig])).hash,grants:await Promise.all(['anon','authenticated','service_role','postgres'].map(async role=>[role,(await one("select has_function_privilege($1,$2,'EXECUTE') ok",[role,sig])).ok]))});
 try{
 await db.exec(await read('legacy-ticket-hold-fixture.sql'));
 await q('insert into public.users values($1),($2)',[A,B]);await q('insert into public.events values($1,$2)',[E,A]);await q('insert into public.event_ticket_tiers values($1,$2)',[T,E]);await q("insert into public.event_tickets(id,tier_id,user_id,activation_code,status) values($1,$2,$3,'SYNTHETIC-HOLD','valid')",[K,T,B]);await q('insert into public.event_rsvps(id,event_id,user_id) values($1,$2,$3)',[R,E,B]);
 const before=await snapshot();const old=await catalog(legacy);const scanner=await Promise.all(canonical.map(catalog));
 await t.test('fixture illustrates why existing creator field is not a verified authority',async()=>{
  assert.equal((await one("select relrowsecurity from pg_class where oid='public.events'::regclass")).relrowsecurity,false);
  for(const r of ['anon','authenticated'])assert.equal((await one("select has_table_privilege($1,'public.events','UPDATE') ok",[r])).ok,true);
  // Do not perform an ownership change, even in the hold test.
 });
 const appliedMigration=await readFile(new URL('../../../supabase/migrations/20261226061352_hold_legacy_event_ticket_activation.sql',import.meta.url));
 assert.equal(createHash('sha256').update(appliedMigration).digest('hex'),'212ced1bb029d922aca24fda43db16ca3161d2a906fe74be17b778edec469479','Do not edit an already applied migration; reconcile via a new approved migration');
 await db.exec(appliedMigration.toString('utf8'));
 await t.test('legacy callable only by owner; routine definition and canonical sentinel ACL/definition unchanged',async()=>{
  const after=await catalog(legacy);assert.equal(after.definition,old.definition);
  assert.deepEqual(after.grants,[['anon',false],['authenticated',false],['service_role',false],['postgres',true]]);
  assert.deepEqual(await Promise.all(canonical.map(catalog)),scanner);
 });
 await t.test('anon/auth/service legacy invocation denied before ticket or RSVP update',async()=>{
  for(const r of ['anon','authenticated','service_role']){
   await actor(r);await assert.rejects(q("select public.activate_event_ticket('SYNTHETIC-HOLD',$1)",[A]),/permission denied/);
  }
  await actor(null);assert.deepEqual(await snapshot(),before);
 });
 await t.test('rollback fixture restores old execution ACL without state edits, canonical scanner untouched',async()=>{
  await db.exec(await read('legacy-ticket-hold-rollback-fixture.sql'));assert.deepEqual(await catalog(legacy),old);assert.deepEqual(await snapshot(),before);assert.deepEqual(await Promise.all(canonical.map(catalog)),scanner);
 });
 }finally{await db.close()}
});
