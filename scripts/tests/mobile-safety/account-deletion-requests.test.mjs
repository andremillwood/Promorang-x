import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const migration=readFileSync(new URL('../../../supabase/migrations/20261224150900_reconcile_account_deletion_requests.sql',import.meta.url),'utf8');
const verified='11111111-1111-4111-8111-111111111111';
const unverified='22222222-2222-4222-8222-222222222222';
test('request-only intake deduplicates scoped receipts and enforces service backend and verified identity',async()=>{
 const db=new PGlite();
 try {
 await db.exec(`
  CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
  CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY,email text,email_confirmed_at timestamptz);
  CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
  GRANT USAGE ON SCHEMA auth TO authenticated,service_role,anon;
  INSERT INTO auth.users VALUES ('${verified}','member@example.invalid',now()),('${unverified}','unverified@example.invalid',NULL);
  ALTER DEFAULT PRIVILEGES GRANT ALL ON TABLES TO anon,authenticated,service_role;
 `);
 await db.exec(migration);
 await db.exec('SET ROLE anon');
 await assert.rejects(db.query("SELECT * FROM public.account_deletion_requests"),/permission denied/);
 await assert.rejects(db.query("SELECT * FROM public.submit_account_deletion_request(NULL,'member@example.invalid','web',NULL)"),/permission denied/);
 await db.exec('RESET ROLE; SET ROLE service_role');
 const publicRequest=await db.query("SELECT * FROM public.submit_account_deletion_request(NULL,' Member@Example.Invalid ','web','reason')");
 const duplicatePublic=await db.query("SELECT * FROM public.submit_account_deletion_request(NULL,'member@example.invalid','web','different')");
 assert.equal(publicRequest.rows[0].id,duplicatePublic.rows[0].id);
 const first=await db.query(`SELECT * FROM public.submit_account_deletion_request('${verified}','member@example.invalid','mobile',NULL)`);
 const again=await db.query(`SELECT * FROM public.submit_account_deletion_request('${verified}','member@example.invalid','mobile','retry')`);
 assert.equal(first.rows[0].id,again.rows[0].id); assert.notEqual(first.rows[0].id,publicRequest.rows[0].id);
 await assert.rejects(db.query(`SELECT * FROM public.submit_account_deletion_request('${verified}','different@example.invalid','mobile',NULL)`),/verified account/);
 await assert.rejects(db.query(`SELECT * FROM public.submit_account_deletion_request('${unverified}','unverified@example.invalid','mobile',NULL)`),/verified account/);
 await assert.rejects(db.query(`SELECT * FROM public.submit_account_deletion_request('${verified}','member@example.invalid','web',NULL)`),/Invalid deletion request context/);
 await assert.rejects(db.query("SELECT * FROM public.submit_account_deletion_request(NULL,'member@example.invalid',NULL,NULL)"),/Invalid deletion request context/);
 assert.equal((await db.query('SELECT id FROM public.account_deletion_requests')).rows.length,2);
 await db.exec(`RESET ROLE; SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${verified}',false)`);
 const own=await db.query('SELECT id,status,user_id FROM public.account_deletion_requests');
 assert.deepEqual(own.rows,[{id:first.rows[0].id,status:'pending',user_id:verified}]);
 await assert.rejects(db.query('SELECT email FROM public.account_deletion_requests'),/permission denied/);
 await assert.rejects(db.query(`UPDATE public.account_deletion_requests SET status='completed'`),/permission denied/);
 await assert.rejects(db.query(`SELECT * FROM public.submit_account_deletion_request('${verified}','member@example.invalid','mobile',NULL)`),/permission denied/);
 await db.exec('RESET ROLE;');
 await db.exec(migration);
 assert.equal((await db.query('SELECT id FROM auth.users')).rows.length,2);
 assert.equal((await db.query('SELECT id FROM public.account_deletion_requests')).rows.length,2);
 }finally{await db.close();}
});
