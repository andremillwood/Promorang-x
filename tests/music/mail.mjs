import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import fs from "node:fs";
const db = new PGlite();
const id = (i) => "00000000-0000-4000-8000-00000000000" + i;
const get = async (sql) =>
  (await db.query("select " + sql + " as x")).rows[0].x;
await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz default now(),deleted_at timestamptz,is_anonymous boolean default false,banned_until timestamptz);
insert into auth.users(id,email) values ('${id(1)}','publisher@example.invalid'),('${id(2)}','listener@example.invalid');
create table public.email_notification_queue(id uuid,user_id uuid,email_type text,status text,created_at timestamptz,sent_at timestamptz);create table public.notification_preferences(user_id uuid unique,preferences jsonb,updated_at timestamptz);
create table public.users(id uuid primary key,email_preferences jsonb,demo_email_recipient text);
insert into public.users select id,'{"enabled":true,"frequency":"instant","types":{"social":true,"marketing":false}}',null from auth.users;
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
create table content_distribution_campaigns(id uuid primary key,title text,owner_id uuid,created_at timestamptz,metadata jsonb,linked_moment_id uuid,status text,starts_at timestamptz,ends_at timestamptz);
create table content_distribution_assets(id uuid,campaign_id uuid,status text,target_url text,media_url text);
insert into content_distribution_campaigns values ('${id(3)}','Track','${id(1)}',now()-interval '1 day','{"release_kind":"song"}',null,'active',null,null);
insert into content_distribution_assets select id,id,'active','https://example.com',null from content_distribution_campaigns;`);
for (const file of [
  "supabase/migrations/20261229052645_music.sql",
  "supabase/migrations/20261229053114_music_mail.sql",
])
  await db.exec(fs.readFileSync(file, "utf8"));
await db.exec("set role anon");
await assert.rejects(get("music_email_preference(true)"));
await db.exec("set role authenticated");
await assert.rejects(get("claim_music_mail()"));
for (const n of [1, 2]) {
  await db.exec(`set app.uid='${id(n)}'`);
  assert.equal((await get("music_email_preference()")).enabled, false);
  assert.equal((await get("music_email_preference(true)")).enabled, true);
}
await get(`music_action('vote','${id(3)}')`);
await get(`music_action('follow','${id(1)}')`);
await get(`music_action('publish',null,'My music',array['${id(3)}']::uuid[])`);
await db.exec(`reset role;update music_private.subscriptions set since_at=now()-interval '3 days';
update music_private.votes set cast_at=now()-interval '1 day';
update music_private.playlists set created_at=now()-interval '1 day';
update music_private.follows set followed_at=now()-interval '3 days';set role service_role`);
assert.equal(await get("prepare_music_mail()"), 1);
assert.equal(await get("prepare_music_mail()"), 0);
const j = await get("claim_music_mail()");
assert.deepEqual(
  j.items.map((i) => i.kind),
  ["playlist", "vote"],
);
assert.equal(await get("claim_music_mail()"), null);
assert.equal(
  await get(`finish_music_mail('${j.id}','${id(1)}','fake')`),
  false,
);
assert.equal(await get(`finish_music_mail('${j.id}','${j.lease}',null)`), true);
const retry = await get("claim_music_mail()");
assert.equal(retry.id, j.id);
assert.equal(
  await get(`finish_music_mail('${j.id}','${retry.lease}','mock-id')`),
  true,
);
await db.exec(
  `reset role;update public.users set email_preferences=jsonb_set(email_preferences,'{types,marketing}','true') where id='${id(2)}';set role service_role`,
);
assert.equal(await get("prepare_music_mail()"), 1);
const fan = await get("claim_music_mail()");
assert.ok(fan.items.some((i) => i.kind === "release"));
await get(`stop_music_mail('${fan.token}')`);
assert.equal(await get("claim_music_mail()"), null);
await db.exec("set role authenticated");
assert.equal((await get("music_email_preference()")).enabled, false);
await assert.rejects(get(`merge_notification_options('${id(1)}','{}')`));
await db.exec("set role service_role");
await get(`merge_notification_options('${id(1)}','{"sibling":true}')`);
const merged = await get(
  `merge_notification_options('${id(1)}','{"low_stock":false}')`,
);
assert.equal(merged.sibling, true);
assert.equal(merged.low_stock, false);
assert.equal(merged.marketing, false);
assert.equal(
  await get(
    `(select status from notification_mail_history('${id(1)}',null,10,0))`,
  ),
  "accepted",
);
await db.exec(
  `reset role;update content_distribution_campaigns set status='draft';update content_distribution_campaigns set status='active'`,
);
assert.equal(
  await get("(select count(*)::int from music_private.publications)"),
  1,
);
await db.close();
console.log(
  "Music mail consent, dedupe, queue lease, retry and unsubscribe passed",
);
