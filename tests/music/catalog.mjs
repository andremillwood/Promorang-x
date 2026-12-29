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
await db.exec(
  fs.readFileSync(
    "supabase/migrations/20261229131910_music_curated_catalog.sql",
    "utf8",
  ),
);
await db.exec(`insert into music_private.artists(id,credit,channel) values ('${id(4)}','Test Band','fixture');
insert into music_private.picks(id,artist_id,title,genre,video) values ('${id(5)}','${id(4)}','Test track','reggae','abcdefghijk');
set role anon;`);
const songs = async () => (await get("music_library()")).songs;
assert.equal((await songs()).length, 1);
await db.exec(
  "reset role;update music_private.picks set visible=true; set role anon",
);
const pick = async () => (await songs()).find((s) => s.curated);
assert.equal((await pick()).artist, "Test Band");
const claim = () =>
  get(`music_action('artist_request','${id(4)}','https://example.org/artist')`);
await assert.rejects(claim());
await db.exec(`set role authenticated;set app.uid='${id(1)}'`);
await assert.rejects(get(`music_action('follow','${id(4)}')`));
await claim();
await assert.rejects(claim());
assert.equal((await pick()).manager, null);
assert.equal((await pick()).request_status, "pending");
await assert.rejects(
  db.exec(`select music_private.review_artist('${id(4)}','${id(1)}',true)`),
);
await db.exec(`set app.uid='${id(2)}'`);
assert.equal((await pick()).request_status, null);
assert.ok(!JSON.stringify(await songs()).includes("example.org/artist"));
for (let i = 0; i < 2; i++) await get(`music_action('vote','${id(5)}')`);
assert.equal((await pick()).votes, 1);
await get(
  `music_action('publish',null,'Mix',array['${id(3)}','${id(5)}']::uuid[])`,
);
assert.equal((await get("music_library()")).lists[0].tracks.length, 2);
await db.exec(
  `reset role;select music_private.review_artist('${id(4)}','${id(1)}',true);set role authenticated`,
);
assert.equal((await pick()).manager, id(1));
await assert.rejects(claim());
await db.exec(
  "reset role;update music_private.picks set visible=false; set role anon",
);
assert.equal((await get("music_library()")).lists[0].tracks.length, 1);
console.log(
  "Catalog, votes, playlists, privacy, claim review and withdrawal passed",
);
await db.close();
