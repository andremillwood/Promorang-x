// Run from repository root with @electric-sql/pglite available as a test-only dependency.
// This script creates an ephemeral database. No Supabase credentials are used.
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
const id = (i) => "00000000-0000-4000-8000-00000000000" + i;
await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);insert into auth.users values ('${id(1)}'),('${id(2)}');
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create table content_distribution_campaigns(id uuid primary key,title text,owner_id uuid,created_at timestamptz,metadata jsonb,linked_moment_id uuid,status text,starts_at timestamptz,ends_at timestamptz);
create table content_distribution_assets(id uuid,campaign_id uuid,status text,target_url text,media_url text);
insert into content_distribution_campaigns select ('00000000-0000-4000-8000-00000000000'||i)::uuid,'Track','${id(1)}',now(),'{"release_kind":"song"}',null,case when i=3 then 'draft' else 'active' end,null,null from generate_series(1,3) i;
insert into content_distribution_assets select id,id,'active','https://example.com',null from content_distribution_campaigns;`);
await db.exec(
  fs.readFileSync("supabase/migrations/20261229052645_music.sql", "utf8"),
);
const get = async (sql) =>
  (await db.query("select " + sql + " as x")).rows[0].x;
const read = () => get("music_library()");
await db.exec("set role anon");
assert.equal((await read()).songs.length, 2);
const vote = (i) => get(`music_action('vote','${id(i)}')`);
await assert.rejects(vote(1));
await db.exec(`set role authenticated;set app.uid='${id(1)}'`);
await vote(1);
await vote(1);
await assert.rejects(vote(3));
await get(`music_action('follow','${id(1)}')`);
const publish = (i) =>
  get(
    `music_action('publish',null,'playlist',array['${id(2)}','${id(i)}']::uuid[])`,
  );
await assert.rejects(publish(2));
await assert.rejects(publish(3));
const key = await publish(1);
assert.deepEqual((await read()).lists[0].tracks, [id(2), id(1)]);
assert.equal((await read()).songs[0].votes, 1);
assert.equal((await read()).songs[0].following, true);
await db.exec(`set app.uid='${id(2)}'`);
assert.equal((await read()).songs[0].voted, false);
await assert.rejects(get(`music_action('remove','${key}')`));
await db.exec(
  `reset role;update content_distribution_campaigns set ends_at=now() where id='${id(2)}'`,
);
assert.deepEqual((await read()).lists[0].tracks, [id(1)]);
console.log("SQL passed", (await read()).week);

await db.exec(`set app.uid='${id(1)}';set role authenticated`);
await get(`music_action('remove','${key}')`);
assert.equal((await read()).lists.length, 0);
for (const [stamp, week] of [
  ["2026-12-25 04:59:59+00", "2026-12-18"],
  ["2026-12-25 05:00:00+00", "2026-12-25"],
]) {
  assert.equal(
    await get(
      `(date_trunc('week',timezone('America/Jamaica','${stamp}'::timestamptz)+interval '3 days')-interval '3 days')::date::text`,
    ),
    week,
  );
}
await db.close();
