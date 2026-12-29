import {PGlite} from '@electric-sql/pglite';
import {readFile,readdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const migrations=fileURLToPath(new URL('../supabase/migrations',import.meta.url));
const sql=process.argv[2]||await (async()=>{const files=(await readdir(migrations)).filter(f=>f.endsWith('_protect_featured_direct_access.sql'));assert.equal(files.length,1,'Expected exact featured ACL migration');return resolve(migrations,files[0]);})();
const db=new PGlite(),owner="00000000-0000-4000-8000-000000000001",placement="00000000-0000-4000-8000-000000000002";
const objects=['featured_placements','active_featured_placements','featured_placement_analytics','featured_placement_clicks'];
const privileges=['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'];let groups=0;
try {
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.uid',true),'')::uuid$$;
 grant usage on schema auth to anon,authenticated,service_role;grant execute on function auth.uid() to anon,authenticated,service_role;
 create table public.users(id uuid primary key,username text,display_name text,avatar_url text,role text);
 insert into public.users values('${owner}','fixture','Synthetic owner',null,'participant');
 grant select on public.users to anon,authenticated,service_role;`);
 await db.exec(await readFile(resolve(migrations,'202604200007_featured_marketplace.sql'),'utf8'));
 for(const table of objects)await db.exec(`grant all on table public.${table} to anon,authenticated,service_role`);
 await db.exec(`set role authenticated;set app.uid='${owner}';insert into public.featured_placements(id,user_id,placement_type,entity_id,entity_type,start_date,end_date,duration_days,total_amount,platform_fee,status,payment_transaction_id) values('${placement}','${owner}','homepage_hero','${placement}','moment',now()-interval '1 day',now()+interval '1 day',2,0,0,'active','fixture-not-a-real-payment');reset role;`);
 groups++;
 await db.exec('set role anon');
 assert.equal((await db.query('select payment_transaction_id from public.active_featured_placements')).rows[0].payment_transaction_id,'fixture-not-a-real-payment');
 await db.exec('reset role');groups++;
 const policies=(await db.query("select tablename,policyname,qual,with_check from pg_policies where tablename like 'featured_placement%' order by 1,2")).rows;
 await db.exec(await readFile(sql,'utf8'));
 for(const table of objects)for(const privilege of privileges) {
  const [r]=(await db.query(`select has_table_privilege('anon','public.${table}','${privilege}') a,has_table_privilege('authenticated','public.${table}','${privilege}') u,has_table_privilege('service_role','public.${table}','${privilege}') s`)).rows;
  assert.deepEqual(r,{a:false,u:false,s:true});
 }groups++;
 for(const user of ['anon','authenticated']){
  await db.exec(`set role ${user};set app.uid='${user==='anon'?'':owner}'`);
  for(const table of objects)await assert.rejects(db.query(`select * from public.${table}`));
  await db.exec('reset role');
 }groups++;
 await db.exec('set role service_role');assert.equal((await db.query('select id from featured_placements')).rows.length,1);await db.exec('reset role');groups++;
 assert.deepEqual((await db.query("select tablename,policyname,qual,with_check from pg_policies where tablename like 'featured_placement%' order by 1,2")).rows,policies);
 assert.equal((await db.query('select count(*)::int n from featured_placements')).rows[0].n,1);groups++;
 await db.exec(await readFile(sql,'utf8'));groups++;
 console.log(groups+'/7 fixture groups: synthetic historical raw insert and wildcard view exposure before revoke; 84 effective named-role privilege checks, service and policy/data unchanged, idempotent ACL. No live records or actions.');
}finally{await db.close()}
