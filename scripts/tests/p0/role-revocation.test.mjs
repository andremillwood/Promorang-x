import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

test('canonical guards preserve active roles and reject recorded revocations', async () => {
  const {PGlite} = await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
  const db = new PGlite();
  try {
    await db.exec(`
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      create table public.user_roles(user_id uuid not null, role varchar not null, revoked_at timestamp);
      alter table public.user_roles enable row level security;
      create role authenticated;
      grant usage on schema public, auth to authenticated;
      insert into public.user_roles values
        ('00000000-0000-0000-0000-000000000001','admin',null),
        ('00000000-0000-0000-0000-000000000002','master_admin',null),
        ('00000000-0000-0000-0000-000000000003','admin','2026-12-23'),
        ('00000000-0000-0000-0000-000000000004','master_admin','2026-12-23'),
        ('00000000-0000-0000-0000-000000000005','moderator',null),
        ('00000000-0000-0000-0000-000000000006','creator',null),
        ('00000000-0000-0000-0000-000000000006','master_admin','2026-12-23');
    `);
    await db.exec(await readFile(new URL('../../../supabase/migrations/20261224153256_honor_canonical_role_revocations.sql', import.meta.url), 'utf8'));
    await db.exec('set role authenticated');
    for (const [suffix, role, admin, master, active] of [
      [1,'admin',true,false,true], [2,'master_admin',true,true,true],
      [3,'admin',false,false,false], [4,'master_admin',false,false,false],
      [5,'moderator',false,false,true], [6,'creator',false,false,true],
      [6,'master_admin',false,false,false], [7,'admin',false,false,false],
    ]) {
      const id = '00000000-0000-0000-0000-00000000000'+suffix;
      await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);
      assert.deepEqual((await db.query('select public.check_is_admin() as admin, public.check_is_master_admin() as master, public.has_role($1,$2) as active',[id,role])).rows,[{admin,master,active}]);
    }
    await db.query("select set_config('request.jwt.claim.sub','',false)");
    assert.deepEqual((await db.query('select public.check_is_admin() as admin, public.check_is_master_admin() as master')).rows,[{admin:false,master:false}]);
  } finally { await db.close(); }
});
