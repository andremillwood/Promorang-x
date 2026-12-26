import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
const a='10000000-0000-4000-8000-000000000001',b='10000000-0000-4000-8000-000000000002',c='10000000-0000-4000-8000-000000000003';
const sig='public.upsert_user_preferences(uuid,text,text,text,text,text,numeric,numeric,integer,boolean,text[],text[],text[],boolean,text)';
const read=p=>readFile(new URL('./'+p,import.meta.url),'utf8');
test('preference boundary on synthetic schema',async t=>{
 const db=new PGlite();
 const query=(s,args=[])=>db.query(s,args);
 const one=async(s,args=[]) => (await query(s,args)).rows[0];
 const as=async(role,actor='')=>{await db.exec('reset role');await query("select set_config('qa.actor',$1,false)",[actor]);if(role)await db.exec('set role '+role)};
 try{
  await db.exec(await read('user-preferences-boundary-fixture.sql'));
  await query('insert into auth.users(id) values($1),($2),($3)',[a,b,c]);
  await query("insert into public.user_preferences(user_id,city,location_sharing_enabled,notification_enabled,email_digest_frequency,interests) values($1,'Fixture A',true,false,'monthly',array['fixture-interest']),($2,'Fixture B',false,true,'daily',array['different-fixture'])",[a,b]);
  await query("insert into promorang_internal.stakeholder_activation_intents values($1,'participant','fixture','fixture',now(),now()),($2,'participant','fixture','fixture',now(),now()),($3,'participant','fixture','fixture',now(),now())",[a,b,c]);
  const snapshot=await query('select * from public.user_preferences order by user_id');
  const originalFn=await one("select md5(pg_get_functiondef($1::regprocedure)) hash",[sig]);
  const beforeService=[];
  for(const p of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'])beforeService.push((await one('select has_table_privilege($1,$2,$3) ok',['service_role','public.user_preferences',p])).ok);
  // Existing service RPC behavior: it uses auth.uid(), not role bypass.
  await as('service_role');
  await assert.rejects(query('select public.upsert_user_preferences($1)',[c]),/Not authorized/);
  await as(null);
  const appliedMigration=await readFile(new URL('../../../supabase/migrations/20261226054110_contain_user_preferences_access.sql',import.meta.url));
  assert.equal(createHash('sha256').update(appliedMigration).digest('hex'),'15f2513f643e85387195323b2934a69f48bd271d43636c18688083ad93dff428','Do not edit an already applied migration; reconcile via a new approved migration');
  await db.exec(appliedMigration.toString('utf8'));
  assert.deepEqual((await query('select * from public.user_preferences order by user_id')).rows,snapshot.rows);
  assert.deepEqual(await one("select md5(pg_get_functiondef($1::regprocedure)) hash",[sig]),originalFn);
  await t.test('table ACL and routine grants are bounded, existing server privileges unchanged',async()=>{
   assert.equal((await one("select relrowsecurity r from pg_class where oid='public.user_preferences'::regclass")).r,true);
   for(const [i,p]of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN'].entries()){
    for(const role of ['anon','authenticated','service_role'])assert.equal((await one('select has_table_privilege($1,$2,$3) ok',[role,'public.user_preferences',p])).ok,role==='service_role'?beforeService[i]:role==='authenticated'&&['SELECT','UPDATE'].includes(p));
   }
   for(const role of ['anon','authenticated','service_role'])assert.equal((await one("select has_function_privilege($1,$2,'EXECUTE') ok",[role,sig])).ok,role!=='anon');
  });
  await t.test('anonymous cannot read or mutate preference table or call creation RPC',async()=>{
   await as('anon');
   for(const q of ['select user_id from public.user_preferences','update public.user_preferences set location_sharing_enabled=false','delete from public.user_preferences','truncate public.user_preferences'])await assert.rejects(query(q),/permission denied/);
   await assert.rejects(query('insert into public.user_preferences(user_id) values($1)',[c]),/permission denied/);
   await assert.rejects(query('select public.upsert_user_preferences($1)',[c]),/permission denied/);
  });
  await t.test('own authenticated read and consent/settings updates persist, foreign access cannot alter data',async()=>{
   await as('authenticated',a);
   let rows=(await query('select user_id,location_sharing_enabled from public.user_preferences order by user_id')).rows;
   assert.deepEqual(rows,[{user_id:a,location_sharing_enabled:true}]);
   assert.equal((await query('update public.user_preferences set location_sharing_enabled=false,notification_enabled=true,preferred_categories=array[\'fixture-category\'] where user_id=$1 returning user_id,location_sharing_enabled,notification_enabled',[a])).rows[0].location_sharing_enabled,false);
   assert.equal((await query('update public.user_preferences set location_sharing_enabled=true where user_id=$1 returning user_id',[b])).rows.length,0);
   assert.equal((await query('select user_id from public.user_preferences where user_id=$1',[b])).rows.length,0);
   await assert.rejects(query('update public.user_preferences set user_id=$1 where user_id=$2',[c,a]),/row-level security/);
   await assert.rejects(query('insert into public.user_preferences(user_id) values($1)',[c]),/permission denied/);
   await assert.rejects(query('delete from public.user_preferences where user_id=$1',[a]),/permission denied/);
   await assert.rejects(query('truncate public.user_preferences'),/permission denied/);
   await assert.rejects(query('select public.upsert_user_preferences($1)',[b]),/Not authorized/);
   await as('authenticated',b);
   assert.deepEqual((await query('select user_id,location_sharing_enabled from public.user_preferences')).rows,[{user_id:b,location_sharing_enabled:false}]);
  });
  await t.test('missing identity cannot read or create setup, authenticated owner RPC persists own setup only',async()=>{
   await as('authenticated');
   assert.equal((await query('select user_id from public.user_preferences')).rows.length,0);
   await assert.rejects(query('select public.upsert_user_preferences($1)',[c]),/Not authorized/);
   await as('authenticated',c);
   assert.equal((await query('select user_id from public.user_preferences')).rows.length,0);
   assert.equal((await one('select setup from public.my_stakeholder_activation()')).setup,false);
   const own=(await one("select public.upsert_user_preferences(p_user_id=>$1,p_country=>'JM',p_location_sharing_enabled=>false,p_notification_enabled=>false,p_email_digest_frequency=>'weekly') result",[c])).result;
   assert.equal(own.user_id,c);assert.equal(own.country,'JM');assert.equal(own.location_sharing_enabled,false);assert.equal(own.notification_enabled,false);
   assert.equal((await one('select setup from public.my_stakeholder_activation()')).setup,true);
   assert.deepEqual((await query('select user_id from public.user_preferences')).rows,[{user_id:c}]);
   await as(null);
   assert.equal((await one('select country_code,country_source from public.profiles where id=$1',[c])).country_code,'JM');
  });
  await t.test('service feed read/update/upsert and existing owner aggregate stay operational',async()=>{
   await as('service_role');
   assert.equal((await query('select user_id from public.user_preferences')).rows.length,3);
   await query("insert into public.user_preferences(user_id,interests) values($1,array['fixture-service']) on conflict(user_id) do update set interests=excluded.interests",[c]);
   assert.deepEqual((await one('select interests from public.user_preferences where user_id=$1',[c])).interests,['fixture-service']);
   assert.equal(Number((await one('select setup from public.stakeholder_activation_summary()')).setup),3);
   await assert.rejects(query('select public.upsert_user_preferences($1)',[a]),/Not authorized/);
   await as(null);
   const bAfter=await one('select * from public.user_preferences where user_id=$1',[b]);
   assert.deepEqual(bAfter,snapshot.rows[1]);
  });
  await t.test('synthetic-only rollback restores original grants and policy state with no data edits',async()=>{
   const before=(await query('select * from public.user_preferences order by user_id')).rows;
   await db.exec(await read('user-preferences-boundary-rollback-fixture.sql'));
   assert.deepEqual((await query('select * from public.user_preferences order by user_id')).rows,before);
   assert.equal((await one("select relrowsecurity r from pg_class where oid='public.user_preferences'::regclass")).r,false);
   for(const role of ['anon','authenticated'])assert.equal((await one('select has_table_privilege($1,$2,$3) ok',[role,'public.user_preferences','SELECT'])).ok,true);
   assert.equal((await one("select has_function_privilege('anon',$1,'EXECUTE') ok",[sig])).ok,true);
  });
 }finally{await db.close()}
});
