import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
const root=fileURLToPath(new URL('../..',import.meta.url));
const migrations=resolve(root,'supabase/migrations');
const named=async suffix=>{const files=(await readdir(migrations)).filter(f=>f.endsWith(suffix));assert.equal(files.length,1,'Expected exact migration suffix '+suffix);return resolve(migrations,files[0]);};
const [rawAcl,protectedCatalog]=process.argv.slice(2);
import assert from 'node:assert/strict';
const db=new PGlite(), id=n=>'00000000-0000-4000-8000-'+String(n).padStart(12,'0');
const author=id(1),viewer=id(2),other=id(3),song=id(10),hidden=id(11),unsafe=id(12),draft=id(13),past=id(14),otherSong=id(15);
const api=async sql=>(await db.query('select '+sql+' as x')).rows[0].x;
const read=()=>api('public.music_library()');
let groups=0;
try {
 await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;create schema auth;
 create table auth.users(id uuid primary key,email_confirmed_at timestamptz default now(),deleted_at timestamptz,is_anonymous boolean default false);insert into auth.users(id) values ('${author}'),('${viewer}'),('${other}');
 create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.uid',true),'')::uuid $$;
 create table content_distribution_campaigns(id uuid primary key,title text,owner_id uuid,created_at timestamptz,metadata jsonb,linked_moment_id uuid,status text,starts_at timestamptz,ends_at timestamptz);
 create table content_distribution_assets(id uuid,campaign_id uuid,status text,target_url text,media_url text);
 create table profiles(id uuid,user_id uuid,username text);create table user_profile_showcases(user_id uuid,is_public boolean);create table user_roles(user_id uuid,role text,revoked_at timestamp);
 create table user_blocks(blocker_id uuid,blocked_id uuid, primary key(blocker_id,blocked_id));
 create table content_distribution_actions(id uuid);create table content_distribution_user_stats(id uuid);create table content_distribution_reward_ledger(id uuid);
 grant all on content_distribution_campaigns,content_distribution_assets,content_distribution_actions,content_distribution_user_stats,content_distribution_reward_ledger to anon,authenticated,service_role;
 insert into content_distribution_campaigns values
 ('${song}','Synthetic song','${author}',now(),'{"release_kind":"song","publication_authority":"owner_attested_v1","creator":"Fixture"}','${id(99)}','active',null,null),
 ('${hidden}','Unattested song','${author}',now(),'{"release_kind":"song"}',null,'active',null,null),
 ('${unsafe}','Unsafe fixture','${author}',now(),'{"release_kind":"song","publication_authority":"owner_attested_v1"}',null,'active',null,null),
 ('${draft}','Draft song','${author}',now(),'{"release_kind":"song","publication_authority":"owner_attested_v1"}',null,'draft',null,null),
 ('${past}','Expired song','${author}',now(),'{"release_kind":"song","publication_authority":"owner_attested_v1"}',null,'active',null,now()-interval '1 day'),
 ('${otherSong}','Other fixture','${other}',now(),'{"release_kind":"song","publication_authority":"owner_attested_v1"}',null,'active',null,null);
 insert into content_distribution_assets select id,id,'active',case when id='${unsafe}' then 'https://example.invalid/?secret=fixture' else 'https://example.invalid/song' end,
 'https://example.invalid/cover?secret=fixture' from content_distribution_campaigns;`);
 await db.exec(await readFile(resolve(migrations,'20261229052645_music.sql'),'utf8'));
 await db.exec(await readFile(resolve(migrations,'20261229131910_music_curated_catalog.sql'),'utf8'));
 await db.exec(await readFile(rawAcl||await named('_protect_content_distribution_direct_table_acl.sql'),'utf8'));
 await db.exec(await readFile(protectedCatalog||await named('_protect_music_curated_catalog.sql'),'utf8'));
 await db.exec('set role anon');
 await assert.rejects(db.query('select * from content_distribution_campaigns'));
 const library=await read();
 assert.deepEqual(library.songs.map(s=>s.id).sort(),[song,otherSong].sort());
 assert.equal(library.songs.find(s=>s.id===song).moment,null);
 assert.equal(library.songs.find(s=>s.id===song).cover,null);
 assert(!JSON.stringify(library).includes('secret=fixture'));
 await assert.rejects(api(`public.music_action('vote','${song}')`));groups++;
 await db.exec(`reset role;set role authenticated;set app.uid='${viewer}'`);
 await api(`public.music_action('vote','${song}')`);
 await api(`public.music_action('vote','${song}')`);
 assert.equal((await read()).songs.find(s=>s.id===song).votes,1);
 await assert.rejects(api(`public.music_action('vote','${hidden}')`));groups++;
 const list=await api(`public.music_action('publish',null,'Fixture list',array['${song}','${otherSong}']::uuid[])`);
 assert.deepEqual((await read()).lists.find(p=>p.id===list).tracks,[song,otherSong]);groups++;
 await db.exec(`reset role;insert into user_blocks values('${author}','${viewer}');set role authenticated;set app.uid='${viewer}'`);
 assert.deepEqual((await read()).songs.map(s=>s.id),[otherSong]);
 assert.deepEqual((await read()).lists.find(p=>p.id===list).tracks,[otherSong]);
 await assert.rejects(api(`public.music_action('vote','${song}')`));
 await assert.rejects(api(`public.music_action('follow','${author}')`));
 await assert.rejects(api(`public.music_action('publish',null,'Blocked fixture',array['${song}']::uuid[])`));groups++;
 await db.exec(`set app.uid='${author}'`);
 assert.equal((await read()).lists.some(p=>p.id===list),false);groups++;
 await db.exec(`reset role;delete from user_blocks;insert into user_blocks values('${viewer}','${author}');set role authenticated;set app.uid='${viewer}'`);
 assert.deepEqual((await read()).songs.map(s=>s.id),[otherSong]);groups++;
 await db.exec(`reset role;insert into content_distribution_campaigns select
 ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'More fixtures','${other}',now(),'{"release_kind":"song","publication_authority":"owner_attested_v1"}',null,'active',null,null from generate_series(100,215) i;
 insert into content_distribution_assets select id,id,'active','https://example.invalid/song',null from content_distribution_campaigns where title='More fixtures';
 set role anon`);
 assert.equal((await read()).songs.length,100);groups++;
 const artist=id(20),pick=id(21),hiddenPick=id(22);
 await db.exec(`reset role;delete from user_blocks;insert into music_private.artists(id,credit,channel) values ('${artist}','Fixture editorial artist','fixture-channel');
 insert into music_private.picks(id,artist_id,title,genre,video,visible) values ('${pick}','${artist}','Fixture pick','fixture','abcdefghijk',true),('${hiddenPick}','${artist}','Hidden pick','fixture','bcdefghijkl',false);
 set role anon;set app.uid=''`);
 const picks=(await read()).songs.filter(s=>s.curated);
 assert.deepEqual(picks.map(s=>s.id),[pick]);assert.equal(picks[0].claimable,true);
 assert.equal(picks[0].manager,null);assert.equal((await read()).songs.length,100);
 await assert.rejects(api(`public.music_action('vote','${pick}')`));groups++;
 await db.exec(`reset role;set role authenticated;set app.uid='${viewer}'`);
 await api(`public.music_action('artist_request','${artist}','https://example.invalid/proof')`);
 await assert.rejects(api(`public.music_action('artist_request','${artist}','https://example.invalid/duplicate')`));
 let row=(await read()).songs.find(s=>s.id===pick);
 assert.equal(row.request_status,'pending');assert(!JSON.stringify(row).includes('proof'));
 await db.exec(`set app.uid='${other}'`);
 assert.equal((await read()).songs.find(s=>s.id===pick).request_status,null);
 await api(`public.music_action('vote','${pick}')`);await api(`public.music_action('vote','${pick}')`);
 assert.equal((await read()).songs.find(s=>s.id===pick).votes,1);
 await assert.rejects(api(`public.music_action('vote','${hiddenPick}')`));groups++;
 for(const tracks of ['null','array[]::uuid[]',`array['${pick}','${pick}']::uuid[]`,`array['${pick}',null]::uuid[]`]) await assert.rejects(api(`public.music_action('publish',null,'Invalid fixture',${tracks})`));
 const available=(await read()).songs.find(s=>!s.curated).id;
 const mixed=await api(`public.music_action('publish',null,'Mixed fixture',array['${pick}','${available}']::uuid[])`);
 assert.deepEqual((await read()).lists.find(p=>p.id===mixed).tracks,[pick,available]);groups++;
 await db.exec(`reset role;select music_private.review_artist('${artist}','${viewer}',true);set role authenticated;set app.uid='${other}'`);
 row=(await read()).songs.find(s=>s.id===pick);assert.equal(row.manager,null);assert.equal(row.claimable,false);
 await assert.rejects(api(`public.music_action('artist_request','${artist}','https://example.invalid/other')`));
 await db.exec(`reset role;insert into profiles values ('${viewer}','${viewer}','fixture');insert into user_profile_showcases values('${viewer}',true);insert into user_roles values('${viewer}','creator',null);set role authenticated;set app.uid='${other}'`);
 assert.equal((await read()).songs.find(s=>s.id===pick).manager,viewer);
 await db.exec(`reset role;insert into user_blocks values('${viewer}','${other}');set role authenticated;set app.uid='${other}'`);
 row=(await read()).songs.find(s=>s.id===pick);assert.equal(row.manager,null);assert.equal(row.claimable,false);groups++;
 await db.exec('reset role');await assert.rejects(db.exec(`select music_private.review_artist('${artist}','${viewer}',true)`));
 assert.equal(await api("has_function_privilege('authenticated','music_private.review_artist(uuid,uuid,boolean)','EXECUTE')"),false);
 assert.equal(await api("has_function_privilege('anon','music_private.public_manager(uuid,uuid)','EXECUTE')"),false);
 assert.equal(await api("has_schema_privilege('authenticated','music_private','USAGE')"),false);groups++;
 console.log(groups+'/12 isolated groups passed: protected owned/curated sources, role ACLs, private artist request, review/consent/block, separate votes, mixed playlist, bounded catalog. No external media, email, or production action.');
}finally{await db.close()}
