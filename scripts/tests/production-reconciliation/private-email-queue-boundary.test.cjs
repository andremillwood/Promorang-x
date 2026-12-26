const { PGlite } = require(process.env.PGLITE_PATH || '@electric-sql/pglite');
const { readFileSync } = require('node:fs'); const assert = require('node:assert/strict');
const p = new PGlite();
(async () => {
await p.exec(readFileSync(__dirname+'/private-email-queue-fixture.sql','utf8'));
await p.exec(readFileSync(__dirname+'/../../../supabase/migrations/20261226042409_contain_private_email_queue_access.sql','utf8'));
for (const role of ['anon','authenticated']) {
  await p.exec('SET ROLE '+role);
  for (const sql of ["SELECT count(*) FROM public.email_notification_queue","INSERT INTO public.email_notification_queue(user_id,email_type,recipient_email,subject) VALUES ('00000000-0000-0000-0000-000000000001','coupon_earned','synthetic@example.invalid','fixture')","UPDATE public.email_notification_queue SET status='sent'","DELETE FROM public.email_notification_queue","SELECT * FROM public.get_pending_email_notifications(1)","SELECT public.mark_email_sent('00000000-0000-0000-0000-000000000003')","SELECT public.mark_email_failed('00000000-0000-0000-0000-000000000003','fixture')"]) {
    await assert.rejects(p.query(sql),/permission denied/i);
  }
  await p.exec('RESET ROLE');
}
await p.exec('SET ROLE service_role');
await p.exec("INSERT INTO public.advertiser_coupon_assignments VALUES ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','fixture')");
const rows=(await p.query("SELECT id,email_type,status FROM public.email_notification_queue")).rows;
assert.equal(rows.length,1); assert.equal(rows[0].email_type,'coupon_earned'); assert.equal(rows[0].status,'pending');
assert.equal((await p.query('SELECT id FROM public.get_pending_email_notifications(1)')).rows.length,1);
await p.query('SELECT public.mark_email_failed($1,$2)',[rows[0].id,'fixture error']);
assert.equal((await p.query("SELECT retry_count FROM public.email_notification_queue")).rows[0].retry_count,1);
await p.query('SELECT public.mark_email_sent($1)',[rows[0].id]);
assert.equal((await p.query("SELECT status FROM public.email_notification_queue")).rows[0].status,'sent');
await p.exec('RESET ROLE');
assert.equal((await p.query("SELECT count(*)::int n FROM public.email_notification_queue")).rows[0].n,1);
await p.exec(readFileSync(__dirname+'/private-email-queue-rollback-fixture.sql','utf8'));
assert.equal((await p.query("SELECT has_table_privilege('anon','public.email_notification_queue','SELECT') yes")).rows[0].yes,true);
assert.equal((await p.query("SELECT has_function_privilege('authenticated','public.get_pending_email_notifications(integer)','EXECUTE') yes")).rows[0].yes,true);
console.log('14 denied operations; service trigger insertion, worker read/mark failed/mark sent, postgres owner read, isolated rollback proven. No actual email provider or production connections.');
await p.close();
})().catch(e=>{console.error(e);process.exitCode=1});

