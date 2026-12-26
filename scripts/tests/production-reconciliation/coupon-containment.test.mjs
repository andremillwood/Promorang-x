import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const tables=['coupons','coupon_usage','advertiser_coupons','advertiser_coupon_assignments','advertiser_coupon_redemptions','coupon_cron_logs'];
const views=['coupon_analytics','unified_coupons'];
const routines=['assign_leaderboard_coupons(text,integer)','assign_leaderboard_coupons_with_logging(text,integer)','check_content_engagement_coupons(uuid,uuid,text)','track_content_engagement(uuid,uuid,text,jsonb)','queue_expiry_warning_emails()'];
const USER='10000000-0000-4000-8000-000000000001',COUPON='20000000-0000-4000-8000-000000000001',DROP='30000000-0000-4000-8000-000000000001',CONTENT='40000000-0000-4000-8000-000000000001';
const read=p=>readFile(new URL('./'+p,import.meta.url),'utf8');
const one=async(db,q,args=[]) => (await db.query(q,args)).rows[0];
async function role(db,r){await db.exec('reset role');if(r)await db.exec('set role '+r);}
async function counts(db){await role(db,null);let out={};for(const t of tables)out[t]=(await one(db,'select count(*)::int n from public.'+t)).n;return out;}
test('coupon containment candidate on synthetic database',async t=>{
 const db=new PGlite();
 try{
  await db.exec(await read('coupon-containment-fixture.sql'));
  await db.exec(`insert into users values ('${USER}','synthetic','synthetic@example.invalid');
  insert into coupons(id,code,name,discount_type,discount_value,is_active) values ('${COUPON}','FIXTURE','Synthetic coupon','percentage',5,false);
  insert into drop_applications values ('${DROP}','${USER}','${DROP}','pending');
  insert into coupon_cron_logs(job_name,coupons_assigned,success) values ('fixture',0,true);`);
  // Existing schema defect: check_content_engagement_coupons references absent conditions.
  await role(db,'service_role');
  assert.equal((await one(db,"select public.assign_leaderboard_coupons('weekly',10) as n")).n,0);
  await assert.rejects(db.query("select public.track_content_engagement($1,$2,'view','{}'::jsonb)",[USER,CONTENT]),/conditions.*does not exist/i);
  await role(db,null);
  const before=await counts(db);
  await db.exec(await read('../../../supabase/migrations/20261226042334_contain_legacy_coupon_access.sql'));
  assert.deepEqual(await counts(db),before);
  await t.test('client privileges are removed on all 6 tables and 2 views without changing service grants',async()=>{
   for(const name of [...tables,...views]){
    for(const p of ['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']){
      for(const r of ['anon','authenticated','service_role']){
       const value=await one(db,'select has_table_privilege($1,$2,$3) ok',[r,'public.'+name,p]);
       assert.equal(value.ok,r==='service_role');
      }
    }
   }
   for(const name of tables){assert.equal((await one(db,'select relrowsecurity r from pg_class where oid=$1::regclass',['public.'+name])).r,true);}
  });
  await t.test('untrusted direct SELECT and mutation denied including definer-view read paths',async()=>{
    for(const r of ['anon','authenticated']){
      await role(db,r);
      for(const name of [...tables,...views])await assert.rejects(db.query('select * from public.'+name+' limit 1'),/permission denied/i);
      await assert.rejects(db.query("update public.coupons set name='No' where id=$1",[COUPON]),/permission denied/i);
      await assert.rejects(db.query("delete from public.coupon_cron_logs"),/permission denied/i);
    }
    await role(db,null);assert.deepEqual(await counts(db),before);
  });
  await t.test('callable coupon routines restricted, no new definer or trigger changes',async()=>{
    for(const sig of routines){
      for(const r of ['anon','authenticated','service_role']) assert.equal((await one(db,'select has_function_privilege($1,$2,\'EXECUTE\') ok',[r,'public.'+sig])).ok,r==='service_role');
      assert.equal((await one(db,'select prosecdef d from pg_proc where oid=$1::regprocedure',['public.'+sig])).d,false);
    }
    for(const r of ['anon','authenticated']){
      await role(db,r);
      await assert.rejects(db.query("select public.assign_leaderboard_coupons('weekly',10)"),/permission denied/i);
      await assert.rejects(db.query("select public.track_content_engagement($1,$2,'view','{}'::jsonb)",[USER,CONTENT]),/permission denied/i);
    }
    await role(db,null);
  });
  await t.test('server reads, inactive coupon update, private synthetic usage trigger, zero-template cron and expiry still work',async()=>{
    await role(db,'service_role');
    assert.equal((await one(db,"select count(*)::int n from public.unified_coupons")).n,1);
    await db.query("update coupons set name='Synthetic updated' where id=$1",[COUPON]);
    await db.query("insert into coupon_usage(coupon_id,user_id,discount_amount_usd) values($1,$2,1)",[COUPON,USER]);
    assert.equal((await one(db,"select count(*)::int n from public.coupon_analytics")).n,1);
    assert.equal((await one(db,"select public.assign_leaderboard_coupons_with_logging('weekly',10) n")).n,0);
    assert.equal((await one(db,"select public.queue_expiry_warning_emails() n")).n,0);
    assert.equal((await one(db,"select count(*)::int n from public.email_notification_queue")).n,0);
    await role(db,null);
  });
  await t.test('protected client drop transition fails closed, service transition works with zero templates',async()=>{
    await role(db,'authenticated');
    await assert.rejects(db.query("update drop_applications set status='approved' where id=$1",[DROP]),/permission denied/i);
    await role(db,null);assert.equal((await one(db,'select status from drop_applications where id=$1',[DROP])).status,'pending');
    await role(db,'service_role');await db.query("update drop_applications set status='approved' where id=$1",[DROP]);
    await role(db,null);assert.equal((await one(db,'select status from drop_applications where id=$1',[DROP])).status,'approved');
    assert.equal((await one(db,'select count(*)::int n from advertiser_coupon_assignments')).n,0);
  });
  await t.test('preexisting engagement schema failure remains isolated; no invented coupon claim or event',async()=>{
    await role(db,'service_role');await assert.rejects(db.query("select public.track_content_engagement($1,$2,'view','{}'::jsonb)",[USER,CONTENT]),/conditions.*does not exist/i);
    await role(db,null);assert.equal((await one(db,'select count(*)::int n from content_engagement_events')).n,0);
    assert.equal((await one(db,'select count(*)::int n from advertiser_coupon_assignments')).n,0);
  });
  await t.test('synthetic rollback restores original catalog privileges without data changes',async()=>{
    const snapshot=await counts(db);
    await db.exec(await read('coupon-containment-rollback-fixture.sql'));
    assert.deepEqual(await counts(db),snapshot);
    for(const name of tables)assert.equal((await one(db,'select relrowsecurity r from pg_class where oid=$1::regclass',['public.'+name])).r,false);
    for(const name of [...tables,...views])for(const r of ['anon','authenticated'])assert.equal((await one(db,"select has_table_privilege($1,$2,'SELECT') ok",[r,'public.'+name])).ok,true);
    for(const sig of routines)for(const r of ['anon','authenticated'])assert.equal((await one(db,"select has_function_privilege($1,$2,'EXECUTE') ok",[r,'public.'+sig])).ok,true);
  });
 }finally{await db.close();}
});
