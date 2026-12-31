// Isolated PostgreSQL ACL/RLS fixture; never uses a remote database.
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
const { PGlite } = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const forward = await readFile(new URL('../../../docs/reconciliation/checkin-authority/acl-forward.sql', import.meta.url), 'utf8');
const rollback = await readFile(new URL('../../../docs/reconciliation/checkin-authority/acl-rollback.sql', import.meta.url), 'utf8');
const source = await readFile(new URL('../../../supabase/migrations/202605050009_access_rules_key_gating.sql', import.meta.url), 'utf8');
const signature = 'public.record_access_unlock(uuid,text,text,text,integer,text,jsonb)';
const funcStart = source.indexOf('CREATE OR REPLACE FUNCTION public.record_access_unlock(');
assert.ok(funcStart >= 0);
const funcEnd = source.indexOf('END $$;', funcStart);
assert.ok(funcEnd > funcStart);
const functionSql = source.slice(funcStart, funcEnd + 'END $$;'.length);
const user = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const moment = '33333333-3333-4333-8333-333333333333';
const unrelated = '44444444-4444-4444-8444-444444444444';

async function fixture() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
    create function public.check_is_admin() returns boolean language sql stable as $$ select false $$;
    create table public.moment_participants(
      id uuid default gen_random_uuid() primary key, moment_id uuid not null, user_id uuid not null,
      status text not null default 'joined' check(status in ('joined','checked_in','completed','cancelled')), joined_at timestamptz not null default now(),
      checked_in_at timestamptz, entry_paid_jmd numeric not null default 0,
      entry_payment_reference text, unique(moment_id,user_id)
    );
    alter table public.moment_participants enable row level security;
    grant all on table public.moment_participants to anon, authenticated, service_role;
    create policy "Users can join moments" on public.moment_participants
      for insert to authenticated with check (auth.uid() = user_id);
    create policy "Users can view their own participations" on public.moment_participants
      for select to public using ((auth.uid() = user_id) or check_is_admin());
    create table public.access_rules(
      id uuid primary key default gen_random_uuid(), object_type text, object_id text,
      access_type text, is_active boolean, starts_at timestamptz, ends_at timestamptz
    );
    create table public.access_unlocks(
      id uuid primary key default gen_random_uuid(), user_id uuid not null, access_rule_id uuid,
      object_type text not null, object_id text not null, access_type text not null, keys_spent integer,
      tier_key text, status text, metadata jsonb, created_at timestamptz default now(),
      updated_at timestamptz default now()
    );
    create unique index access_unlock_consumed on public.access_unlocks(user_id, object_type, object_id, access_type)
      where status = 'consumed';
    alter table public.access_unlocks enable row level security;
    ${functionSql}
    grant execute on function ${signature} to public, anon, authenticated, service_role;
    insert into public.moment_participants(moment_id,user_id) values ('${moment}','${other}');
  `);
  return db;
}
const acl = db => db.query(`
 select
  has_table_privilege('anon','public.moment_participants','insert') anon_insert,
  has_table_privilege('authenticated','public.moment_participants','insert') auth_insert,
  has_table_privilege('service_role','public.moment_participants','insert') service_insert,
  has_table_privilege('authenticated','public.moment_participants','select') auth_select,
  has_table_privilege('authenticated','public.moment_participants','update') auth_update,
  has_table_privilege('authenticated','public.moment_participants','delete') auth_delete,
  has_function_privilege('anon','${signature}','execute') anon_unlock,
  has_function_privilege('authenticated','${signature}','execute') auth_unlock,
  has_function_privilege('service_role','${signature}','execute') service_unlock,
  pg_has_role('anon','service_role','MEMBER') anon_service_member,
  pg_has_role('authenticated','service_role','MEMBER') auth_service_member
`).then(r=>r.rows[0]);
const definition = db => db.query(`select pg_get_functiondef('${signature}'::regprocedure) def`).then(r=>r.rows[0].def);

test('exact ACL candidate blocks direct writes/issuance, retains server operations and own reads', async () => {
  const db = await fixture();
  try {
    const old = await acl(db);
    assert.equal(old.auth_insert,true); assert.equal(old.auth_unlock,true); assert.equal(old.anon_unlock,true);
    assert.equal(old.anon_service_member,false); assert.equal(old.auth_service_member,false);
    const def = await definition(db);
    await db.exec(forward);
    const after = await acl(db);
    assert.deepEqual(after,{...old,anon_insert:false,auth_insert:false,anon_unlock:false,auth_unlock:false});
    assert.equal(await definition(db),def,'the exact function definition/defaults must not change');
    const policies = (await db.query("select policyname,cmd from pg_policies where schemaname='public' and tablename='moment_participants'")).rows;
    assert.deepEqual(policies,[{policyname:'Users can view their own participations',cmd:'SELECT'}]);
    await db.exec('set role service_role');
    await db.query('insert into public.moment_participants(moment_id,user_id) values ($1,$2)',[moment,user]);
    const {rows: issued} = await db.query("select (public.record_access_unlock($1,'moment',$2,'join',7,'free','{}')).keys_spent keys_spent",[user,moment]);
    assert.equal(issued[0].keys_spent,7);
    await db.exec('reset role');
    await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${user}',false)`);
    const own = await db.query('select user_id from public.moment_participants');
    assert.deepEqual(own.rows,[{user_id:user}]);
    await assert.rejects(db.query('insert into public.moment_participants(moment_id,user_id) values ($1,$2)',[unrelated,user]), /permission denied/);
    await assert.rejects(db.query("select public.record_access_unlock($1,'moment',$2,'join',0)",[user,unrelated]), /permission denied/);
    // UPDATE/DELETE grants were not broadened or revoked; still RLS prevents
    // direct writes because no authorizing UPDATE or DELETE policy exists.
    const changed = await db.query("update public.moment_participants set status='checked_in' returning id");
    assert.equal(changed.rows.length,0);
    const deleted = await db.query('delete from public.moment_participants returning id');
    assert.equal(deleted.rows.length,0);
    await db.exec('reset role; set role anon');
    await assert.rejects(db.query("select public.record_access_unlock($1,'moment',$2,'join',0)",[other,unrelated]), /permission denied/);
    await db.exec('reset role');
    const retained = await db.query('select status from public.moment_participants where user_id=$1',[user]);
    assert.deepEqual(retained.rows,[{status:'joined'}]);
  } finally { await db.close(); }
});

test('review-only rollback restores baseline exact role privileges/policy and function unchanged', async () => {
  const db = await fixture();
  try {
    const old = await acl(db); const def = await definition(db);
    await db.exec(forward); await db.exec(rollback);
    assert.deepEqual(await acl(db),old);
    assert.equal(await definition(db),def);
    const policy = await db.query("select cmd,roles,with_check from pg_policies where policyname='Users can join moments'");
    assert.equal(policy.rows[0].cmd,'INSERT'); assert.ok(policy.rows[0].roles.includes('authenticated'));
    assert.match(policy.rows[0].with_check,/auth.uid\(\)\s*=\s*user_id/);
  } finally { await db.close(); }
});
