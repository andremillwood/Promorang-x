import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
const {PGlite} = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const root = new URL('../../../', import.meta.url);
const read = p => readFile(new URL(p,root), 'utf8');
const schema = await read('supabase/migrations/202604180002_creator_economics.sql');
const engine = await read('supabase/migrations/202604180003_revenue_sharing_engine.sql');
const migration = await read('supabase/migrations/20261224150211_contain_creator_economics.sql');
const A='10000000-0000-4000-8000-000000000001';
const B='10000000-0000-4000-8000-000000000002';
const ATTR='20000000-0000-4000-8000-000000000001';
const LA='30000000-0000-4000-8000-000000000001';
const LB='30000000-0000-4000-8000-000000000002';
const tables = ['creator_economic_profiles','creator_revenue_share_rules','creator_earnings_ledger'];
const functions = [
  ['approve_creator_earnings(uuid,uuid)', `approve_creator_earnings('${LA}',null)`],
  ['batch_approve_creator_earnings(uuid,numeric)', `batch_approve_creator_earnings('${A}',null)`],
  ['calculate_creator_earnings(uuid,creator_revenue_source,uuid,uuid,uuid)',`calculate_creator_earnings('${A}','mission_verification',null,null,null)`],
  ['get_base_unit_amount(creator_revenue_source)',`get_base_unit_amount('mission_verification')`],
  ['on_mission_attribution_verified()',null],
  ['record_creator_earnings(uuid,creator_revenue_source,integer)',`record_creator_earnings('${ATTR}','mission_verification',1)`],
  ['settle_creator_earnings(uuid,uuid)',`settle_creator_earnings('${LA}',null)`]
];
const auth = `create role anon; create role authenticated; create role service_role BYPASSRLS;
create schema auth; create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema public,auth to anon,authenticated,service_role;
grant execute on function auth.uid() to anon,authenticated,service_role;
create table public.users(id uuid primary key);
create table public.content_items(id uuid primary key, creator_id uuid);
create table public.content_moment_links(id uuid primary key);
create table public.moments(id uuid primary key);
create table public.mission_attributions(id uuid primary key,user_id uuid,mission_link_id uuid,content_item_id uuid,brand_id uuid,moment_id uuid,status text);
alter table public.mission_attributions enable row level security;
grant all on public.mission_attributions to anon,authenticated,service_role;`;
async function role(db,r,id='') {
  await db.exec('reset role');
  await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
  if(r) await db.exec('set role '+r);
}
async function one(db,q,args=[]) {return (await db.query(q,args)).rows[0];}
test('creator earnings production privilege contract', async t => {
  const db=new PGlite();
  try {
    await db.exec(auth);
    // PGlite has built-in gen_random_uuid; pgcrypto extension is not required
    // for these exact SQL objects.
    await db.exec(schema.replace(/create extension if not exists pgcrypto;/i,''));
    await db.exec(engine);
    await db.exec('GRANT ALL ON '+tables.map(n=>'public.'+n).join(',')+' TO anon,authenticated,service_role');
    for(const [sig] of functions) await db.exec('GRANT EXECUTE ON FUNCTION public.'+sig+' TO PUBLIC,anon,authenticated,service_role');
    await db.exec(`INSERT INTO public.users(id) VALUES('${A}'),('${B}');
INSERT INTO public.creator_economic_profiles(user_id) VALUES('${A}'),('${B}');
INSERT INTO public.creator_revenue_share_rules(creator_id,source_type,revshare_percent) VALUES('${A}','mission_verification',15);
INSERT INTO public.creator_earnings_ledger(id,creator_id,source_type,creator_share_amount) VALUES('${LA}','${A}','mission_join',1),('${LB}','${B}','mission_join',2);
INSERT INTO public.mission_attributions(id,user_id,status) VALUES('${ATTR}','${A}','pending');`);
    await t.test('fixture reproduces anon read/write and approval RPC privilege',async ()=>{
      assert.equal((await one(db,"select has_table_privilege('anon','public.creator_earnings_ledger','UPDATE') as ok")).ok,true);
      assert.equal((await one(db,"select has_function_privilege('anon','public.approve_creator_earnings(uuid,uuid)','EXECUTE') as ok")).ok,true);
    });
    await db.exec(migration);
    await t.test('new RLS enabled on all 3 relations; service retains its privileges',async()=>{
      for(const n of tables){
        assert.equal((await one(db,"select relrowsecurity as ok from pg_class where oid=$1::regclass",['public.'+n])).ok,true);
        for(const perm of ['SELECT','INSERT','UPDATE','DELETE']){
          assert.equal((await one(db,"select has_table_privilege('service_role',$1,$2) as ok",['public.'+n,perm])).ok,true);
          assert.equal((await one(db,"select has_table_privilege('anon',$1,$2) as ok",['public.'+n,perm])).ok,false);
          const expected=n!=='creator_revenue_share_rules'&&perm==='SELECT';
          assert.equal((await one(db,"select has_table_privilege('authenticated',$1,$2) as ok",['public.'+n,perm])).ok,expected);
        }
      }
    });
    await t.test('anonymous table reads and writes denied',async()=>{
      await role(db,'anon');
      for(const n of tables) await assert.rejects(db.query('SELECT * FROM public.'+n),/permission denied/i);
      await assert.rejects(db.exec(`UPDATE public.creator_earnings_ledger SET creator_share_amount=9999 WHERE id='${LA}'`),/permission denied/i);
      await role(db,null);
    });
    await t.test('creator sees own profile and ledger, not rival rows',async()=>{
      await role(db,'authenticated',A);
      assert.deepEqual((await db.query('select user_id from public.creator_economic_profiles')).rows.map(x=>x.user_id),[A]);
      assert.deepEqual((await db.query('select creator_id from public.creator_earnings_ledger')).rows.map(x=>x.creator_id),[A]);
      assert.equal((await one(db,`select count(*)::int as n from public.creator_earnings_ledger where creator_id='${B}'`)).n,0);
      await assert.rejects(db.query('select * from public.creator_revenue_share_rules'),/permission denied/i);
      await role(db,null);
    });
    await t.test('authenticated account with no JWT subject sees no private rows',async()=>{
      await role(db,'authenticated');
      assert.equal((await one(db,'select count(*)::int n from public.creator_economic_profiles')).n,0);
      assert.equal((await one(db,'select count(*)::int n from public.creator_earnings_ledger')).n,0);
      await role(db,null);
    });
    await t.test('creator cannot fabricate or alter own financial record or policy',async()=>{
      await role(db,'authenticated',A);
      await assert.rejects(db.exec(`INSERT INTO public.creator_earnings_ledger(creator_id,source_type,creator_share_amount) VALUES('${A}','mission_join',9999)`),/permission denied/i);
      await assert.rejects(db.exec(`UPDATE public.creator_earnings_ledger SET status='settled' WHERE id='${LA}'`),/permission denied/i);
      await assert.rejects(db.exec(`UPDATE public.creator_economic_profiles SET default_revshare_percent=100 WHERE user_id='${A}'`),/permission denied/i);
      await assert.rejects(db.exec(`DELETE FROM public.creator_earnings_ledger WHERE id='${LA}'`),/permission denied/i);
      await assert.rejects(db.exec('UPDATE public.creator_revenue_share_rules SET revshare_percent=100'),/permission denied/i);
      await role(db,null);
    });
    await t.test('all elevated creator routine grants restricted and search path pinned',async()=>{
      for(const [sig] of functions){
        for(const r of ['anon','authenticated','service_role']) {
          assert.equal((await one(db,"select has_function_privilege($1,$2,'EXECUTE') as ok",[r,'public.'+sig])).ok,r==='service_role');
        }
        const conf=(await one(db,"select proconfig from pg_proc where oid=$1::regprocedure",['public.'+sig])).proconfig;
        assert.ok(conf.some(v=>v.startsWith('search_path=')));
      }
      for(const r of ['anon','authenticated']){
        await role(db,r,r==='authenticated'?A:'');
        for(const [,call] of functions) if(call) await assert.rejects(db.query('select public.'+call),/permission denied/i);
      }
      await role(db,null);
    });
    await t.test('service-owned legitimate mission verification trigger persists due earnings',async()=>{
      await role(db,'service_role');
      await db.exec(`UPDATE public.mission_attributions SET status='verified' WHERE id='${ATTR}'`);
      const entry=await one(db,`select creator_id,status,creator_share_amount from public.creator_earnings_ledger where mission_attribution_id='${ATTR}'`);
      assert.equal(entry.creator_id,A); assert.equal(entry.status,'pending'); assert.equal(Number(entry.creator_share_amount),0.15);
      await role(db,null);
    });
    await t.test('service can read and approve synthetic ledger, direct creator still cannot settle',async()=>{
      await role(db,'service_role');
      assert.equal((await one(db,`select public.approve_creator_earnings('${LA}',null) as ok`)).ok,true);
      assert.equal((await one(db,`select status from public.creator_earnings_ledger where id='${LA}'`)).status,'approved');
      await role(db,'authenticated',A);
      await assert.rejects(db.query(`select public.settle_creator_earnings('${LA}',null)`),/permission denied/i);
      await role(db,'service_role');
      assert.equal((await one(db,`select public.settle_creator_earnings('${LA}',null) as ok`)).ok,true);
      assert.equal((await one(db,`select status from public.creator_earnings_ledger where id='${LA}'`)).status,'settled');
      await role(db,null);
    });
  } finally {await db.close();}
});
