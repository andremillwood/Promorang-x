import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const db = new PGlite();
const alice = '00000000-0000-4000-8000-000000000011';
const bob = '00000000-0000-4000-8000-000000000022';

const bootstrap = `
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid() to anon, authenticated, service_role;
-- Deliberately mimic broad existing Supabase default grants.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
insert into auth.users(id) values ('${alice}'), ('${bob}');
`;

const runAs = async (role, user, body) => {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [user || '']);
  await db.exec(`set role ${role}`);
  try { return await body(); } finally { await db.exec('reset role'); }
};
const query = (q, params = []) => db.query(q, params);
const sql = await readFile(new URL('../../../supabase/migrations/20261224151141_restore_private_participant_preferences.sql', import.meta.url), 'utf8');

await db.exec(bootstrap);
await db.exec(sql);

test('Both canonical objects exist with RLS, and no anonymous table privilege', async () => {
  const r = await query(`select relname, relrowsecurity,
      has_table_privilege('anon',oid,'SELECT') as anon_read,
      has_table_privilege('anon',oid,'INSERT') as anon_write
    from pg_class where relnamespace='public'::regnamespace
      and relname in ('promocard_member_aims','participant_preference_signals') order by relname`);
  assert.equal(r.rows.length,2);
  assert.ok(r.rows.every(x => x.relrowsecurity && !x.anon_read && !x.anon_write));
});

test('An authenticated member can insert and update their private preference, but not another member’s', async () => {
  await runAs('authenticated', alice, async () => {
    await query(`insert into public.participant_preference_signals(user_id,object_type,object_key,signal_type)
      values($1,'category','music','more_like_this')
      on conflict(user_id,object_type,object_key) do update set signal_type=excluded.signal_type`, [alice]);
    await query(`insert into public.participant_preference_signals(user_id,object_type,object_key,signal_type)
      values($1,'category','music','not_for_me')
      on conflict(user_id,object_type,object_key) do update set signal_type=excluded.signal_type`, [alice]);
    const result = await query('select user_id,signal_type from public.participant_preference_signals');
    assert.deepEqual(result.rows, [{ user_id: alice, signal_type: 'not_for_me' }]);
    await assert.rejects(query(`insert into public.participant_preference_signals(user_id,object_type,object_key,signal_type)
      values($1,'category','food','more_like_this')`, [bob]), /row-level security/);
    await assert.rejects(query('update public.participant_preference_signals set user_id=$1 where user_id=$2',[bob,alice]), /row-level security/);
  });
});

test('Other authenticated members cannot read, edit, or delete the owner’s signals', async () => {
  await runAs('authenticated', bob, async () => {
    assert.equal((await query('select count(*)::int AS n from public.participant_preference_signals')).rows[0].n,0);
    assert.equal((await query("update public.participant_preference_signals set signal_type='motivation' where user_id=$1 returning id",[alice])).rows.length,0);
    assert.equal((await query('delete from public.participant_preference_signals where user_id=$1 returning id',[alice])).rows.length,0);
    await assert.rejects(query('truncate public.participant_preference_signals'), /permission denied/);
  });
  assert.equal((await query('select count(*)::int AS n from public.participant_preference_signals')).rows[0].n,1);
});

test('Anonymous and unauthenticated authenticated-role calls cannot read private signals', async () => {
  await runAs('anon', null, async () => {
    await assert.rejects(query('select * from public.participant_preference_signals'), /permission denied/);
    await assert.rejects(query('select * from public.promocard_member_aims'), /permission denied/);
  });
  await runAs('authenticated', null, async () => {
    assert.equal((await query('select count(*)::int AS n from public.participant_preference_signals')).rows[0].n,0);
    await assert.rejects(query("insert into public.participant_preference_signals(user_id,object_type,object_key,signal_type) values($1,'category','food','more_like_this')",[alice]), /row-level security/);
  });
});

test('PromoCard aims support exact service-role save/reopen and no client direct read/write', async () => {
  await runAs('service_role', null, async () => {
    await query("insert into public.promocard_member_aims(user_id,aim) values($1,'food') on conflict(user_id) do update set aim=excluded.aim",[alice]);
    await query("insert into public.promocard_member_aims(user_id,aim) values($1,'tonight') on conflict(user_id) do update set aim=excluded.aim",[alice]);
    assert.deepEqual((await query('select aim from public.promocard_member_aims where user_id=$1',[alice])).rows,[{aim:'tonight'}]);
    await assert.rejects(query("insert into public.promocard_member_aims(user_id,aim) values($1,'wallet')",[bob]), /check constraint/);
    await assert.rejects(query('delete from public.promocard_member_aims where user_id=$1',[alice]), /permission denied/);
  });
  await runAs('authenticated', alice, async () => {
    await assert.rejects(query('select * from public.promocard_member_aims'), /permission denied/);
    await assert.rejects(query("insert into public.promocard_member_aims(user_id,aim) values($1,'food')",[bob]), /permission denied/);
  });
});

test('Invalid values are rejected and repeat bundle execution preserves existing records', async () => {
  await runAs('authenticated', alice, async () => {
    await assert.rejects(query("insert into public.participant_preference_signals(user_id,object_type,object_key,signal_type) values($1,'category','other','invalid')",[alice]), /check constraint/);
  });
  await db.exec(sql);
  assert.deepEqual((await query('select aim from public.promocard_member_aims where user_id=$1',[alice])).rows,[{aim:'tonight'}]);
  assert.equal((await query('select count(*)::int AS n from public.participant_preference_signals')).rows[0].n,1);
});

test('Member deletion cascades in the isolated fixture without retaining personalized data', async () => {
  await query('delete from auth.users where id=$1',[alice]);
  assert.equal((await query('select count(*)::int AS n from public.participant_preference_signals')).rows[0].n,0);
  assert.equal((await query('select count(*)::int AS n from public.promocard_member_aims')).rows[0].n,0);
  await db.close();
});
