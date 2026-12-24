import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const {PGlite} = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const migration=readFileSync(new URL('../../../supabase/migrations/20261224150600_reconcile_admin_audit_contract.sql',import.meta.url),'utf8');
const member='11111111-1111-4111-8111-111111111111';
const admin='22222222-2222-4222-8222-222222222222';
const revoked='33333333-3333-4333-8333-333333333333';
const claim='44444444-4444-4444-8444-444444444444';

test('restores audit contract with canonical active staff gate and reviewed legacy compatibility',async()=>{
  const db=new PGlite();
  try{
    // Fixture models signatures used by the production migration; dependent
    // claims operations are intentionally synthetic.
    await db.exec(`
      CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
      CREATE SCHEMA auth; CREATE TABLE auth.users(id uuid PRIMARY KEY);
      CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      GRANT USAGE ON SCHEMA auth TO authenticated, service_role, anon;
      INSERT INTO auth.users VALUES ('${member}'),('${admin}'),('${revoked}');
      CREATE TABLE public.users(id uuid PRIMARY KEY,role text);
      INSERT INTO public.users VALUES ('${member}','admin'),('${admin}','regular'),('${revoked}','admin');
      CREATE TABLE public.user_roles(user_id uuid,role text,revoked_at timestamptz);
      INSERT INTO public.user_roles VALUES ('${admin}','admin',NULL),('${revoked}','admin',now());
      CREATE TABLE public.page_ownership_claims(id uuid PRIMARY KEY);
      INSERT INTO public.page_ownership_claims VALUES ('${claim}');
      CREATE FUNCTION public.is_claimable_page_admin(p_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT false $$;
      CREATE FUNCTION public.is_platform_staff(p_user_id uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$ SELECT public.is_claimable_page_admin(p_user_id) $$;
      ALTER TABLE public.page_ownership_claims ENABLE ROW LEVEL SECURITY;
      GRANT SELECT ON public.page_ownership_claims TO authenticated;
      CREATE POLICY staff_read ON public.page_ownership_claims FOR SELECT TO authenticated USING(public.is_claimable_page_admin(auth.uid()));
      CREATE FUNCTION public.admin_create_claimable_page(p_entity_type text,p_owner_email text,p_payload jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN IF NOT public.is_claimable_page_admin(auth.uid()) THEN RAISE EXCEPTION 'Admin access required'; END IF; INSERT INTO public.admin_audit_log(actor_id,action,target_type) VALUES(auth.uid(),'create',p_entity_type); RETURN '{}'::jsonb; END $$;
      CREATE FUNCTION public.admin_review_page_ownership(p_claim_id uuid,p_decision text,p_review_note text DEFAULT NULL) RETURNS jsonb LANGUAGE sql SECURITY DEFINER AS $$ SELECT '{}'::jsonb $$;
      CREATE FUNCTION public.admin_review_page_ownership(p_claim_id uuid,p_decision text,p_review_note text DEFAULT NULL,p_verification_method text DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN IF NOT public.is_claimable_page_admin(auth.uid()) THEN RAISE EXCEPTION 'Admin access required'; END IF; INSERT INTO public.admin_audit_log(actor_id,action,target_type,target_id) VALUES(auth.uid(),'review','claim',p_claim_id::text); RETURN jsonb_build_object('reviewed',true); END $$;
      CREATE FUNCTION public.request_page_ownership(p_claim_id uuid,p_note text DEFAULT NULL,p_evidence jsonb DEFAULT '{}'::jsonb) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER AS $$ BEGIN IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF; INSERT INTO public.admin_audit_log(actor_id,action,target_type,target_id) VALUES(auth.uid(),'request','claim',p_claim_id::text); RETURN '{}'::jsonb; END $$;
      CREATE FUNCTION public.list_my_claimable_pages() RETURNS jsonb LANGUAGE sql AS $$ SELECT '[]'::jsonb $$;
      CREATE FUNCTION public.claim_page_ownership(p_claim_id uuid) RETURNS jsonb LANGUAGE sql AS $$ SELECT public.request_page_ownership(p_claim_id,NULL,'{}'::jsonb) $$;
      ALTER DEFAULT PRIVILEGES GRANT ALL ON TABLES TO anon,authenticated,service_role;
    `);
    await db.exec(migration);
    await db.exec(`SET ROLE anon`);
    await assert.rejects(db.query('SELECT * FROM public.admin_audit_log'),/permission denied/);
    await assert.rejects(db.query(`SELECT public.admin_create_claimable_page('brand','example.invalid','{}'::jsonb)`),/permission denied/);
    await db.exec(`RESET ROLE; SET ROLE authenticated; SELECT set_config('request.jwt.claim.sub','${member}',false);`);
    assert.equal((await db.query(`SELECT public.is_claimable_page_admin('${member}') permitted`)).rows[0].permitted,false);
    assert.equal((await db.query(`SELECT public.is_claimable_page_admin('${admin}') permitted`)).rows[0].permitted,false);
    assert.equal((await db.query('SELECT id FROM public.page_ownership_claims')).rows.length,0);
    await assert.rejects(db.query(`SELECT public.admin_create_claimable_page('brand','example.invalid','{}'::jsonb)`),/Admin access required/);
    await db.query(`SELECT public.request_page_ownership('${claim}','request','{}'::jsonb)`);
    await assert.rejects(db.query('SELECT * FROM public.admin_audit_log'),/permission denied/);
    await db.exec(`SELECT set_config('request.jwt.claim.sub','${revoked}',false)`);
    assert.equal((await db.query(`SELECT public.is_claimable_page_admin('${revoked}') permitted`)).rows[0].permitted,false);
    await db.exec(`SELECT set_config('request.jwt.claim.sub','${admin}',false)`);
    assert.equal((await db.query(`SELECT public.is_claimable_page_admin('${admin}') permitted`)).rows[0].permitted,true);
    assert.equal((await db.query('SELECT id FROM public.page_ownership_claims')).rows.length,1);
    await db.query(`SELECT public.admin_create_claimable_page('brand','example.invalid','{}'::jsonb)`);
    await db.query(`SELECT public.admin_review_page_ownership('${claim}','approved','review',NULL::text)`);
    await assert.rejects(db.query('SELECT * FROM public.admin_audit_log'),/permission denied/);
    await db.exec('RESET ROLE; SET ROLE service_role');
    const audit=await db.query('SELECT action,actor_id FROM public.admin_audit_log ORDER BY created_at');
    assert.equal(audit.rows.length,3);
    assert.ok(audit.rows.some(x=>x.action==='request'&&x.actor_id===member));
    assert.ok(audit.rows.some(x=>x.action==='review'&&x.actor_id===admin));
    await assert.rejects(db.query("UPDATE public.admin_audit_log SET action='edited'"),/permission denied/);
    await assert.rejects(db.query('DELETE FROM public.admin_audit_log'),/permission denied/);
    await db.exec('RESET ROLE;');
    await db.exec(migration);
    await db.exec('SET ROLE service_role');
    assert.equal((await db.query('SELECT action FROM public.admin_audit_log')).rows.length,3);
  } finally { await db.close(); }
});
