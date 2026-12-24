import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const {PGlite} = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const migration=readFileSync(new URL('../../../supabase/migrations/20261224153356_reconcile_mobile_safety_reports.sql',import.meta.url),'utf8');
const a='11111111-1111-4111-8111-111111111111';
const b='22222222-2222-4222-8222-222222222222';

test('restores report contract while preserving canonical block relation and private moderation boundaries',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated, service_role, anon;
      INSERT INTO auth.users VALUES ('${a}'),('${b}');
      CREATE TABLE public.users(id uuid PRIMARY KEY);
      INSERT INTO public.users VALUES ('${a}'),('${b}');
      CREATE TABLE public.user_blocks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),blocker_id uuid REFERENCES public.users(id),blocked_id uuid REFERENCES public.users(id),reason text,created_at timestamptz DEFAULT now(), UNIQUE(blocker_id,blocked_id));
      INSERT INTO public.user_blocks(blocker_id,blocked_id,reason) VALUES ('${a}','${b}','existing');
      ALTER DEFAULT PRIVILEGES GRANT ALL ON TABLES TO anon,authenticated,service_role;
    `);
    await db.exec(migration);
    // Repeating the forward repair on a clean install must preserve prior reports/blocks.
    await db.exec(`SET ROLE service_role; INSERT INTO public.content_reports(reporter_user_id,target_type,target_id,reason) VALUES ('${b}','moment','second','spam'); RESET ROLE;`);
    await db.exec(migration);
    const existing=await db.query('SELECT reason, blocker_id,blocked_id FROM public.user_blocks');
    assert.equal(existing.rows.length,1); assert.equal(existing.rows[0].reason,'existing');
    await db.exec(`SET ROLE anon`);
    await assert.rejects(db.query('SELECT * FROM public.content_reports'),/permission denied/);
    await assert.rejects(db.query(`INSERT INTO public.content_reports(reporter_user_id,target_type,target_id,reason) VALUES ('${a}','moment','m','spam')`),/permission denied/);
    await db.exec(`RESET ROLE; SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${a}',false);`);
    await db.exec(`INSERT INTO public.content_reports(reporter_user_id,target_type,target_id,reason,details) VALUES ('${a}','moment','first','spam','details')`);
    const seen=await db.query('SELECT reporter_user_id,status,target_id FROM public.content_reports');
    assert.deepEqual(seen.rows,[{reporter_user_id:a,status:'pending',target_id:'first'}]);
    await assert.rejects(db.query(`INSERT INTO public.content_reports(reporter_user_id,target_type,target_id,reason) VALUES ('${b}','moment','forged','spam')`),/row-level security/);
    await assert.rejects(db.query(`INSERT INTO public.content_reports(reporter_user_id,target_type,target_id,reason,status) VALUES ('${a}','moment','forged','spam','actioned')`),/permission denied/);
    await assert.rejects(db.query('SELECT reviewed_by,resolution_notes FROM public.content_reports'),/permission denied/);
    await assert.rejects(db.query(`UPDATE public.content_reports SET status='dismissed' WHERE reporter_user_id='${a}'`),/permission denied/);
    await assert.rejects(db.query(`DELETE FROM public.content_reports WHERE reporter_user_id='${a}'`),/permission denied/);
    await db.exec('RESET ROLE; SET ROLE service_role');
    assert.equal((await db.query('SELECT target_id FROM public.content_reports')).rows.length,2);
    await db.exec(`UPDATE public.content_reports SET status='reviewing' WHERE target_id='first'`);
    assert.equal((await db.query(`SELECT status FROM public.content_reports WHERE target_id='first'`)).rows[0].status,'reviewing');
    await assert.rejects(db.query(`INSERT INTO public.content_reports(reporter_user_id,target_type,target_id,reason) VALUES ('${a}','bogus','m','spam')`),/check constraint/);
  }finally{await db.close();}
});
