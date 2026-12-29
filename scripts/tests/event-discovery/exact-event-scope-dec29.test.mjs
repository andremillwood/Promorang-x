import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import test, {mock, after} from 'node:test';
// Deterministic isolated clock: these explicitly bounded event dates must not age out of CI.
mock.timers.enable({apis:['Date'],now:new Date('2026-12-25T21:53:00Z')});
after(()=>mock.timers.reset());
const {PGlite}=await import(process.env.PGLITE_MODULE || '@electric-sql/pglite');
const dir=new URL('./',import.meta.url);
const load=async p=>readFile(new URL(p,dir),'utf8');
const baseline=await load('baseline.sql');
const views=await load('baseline-views.sql');
const migration=await load('../../../supabase/migrations/20261224144049_public_event_discovery_and_claims.sql');
const original=await load('exact-scope-publisher-original.sql');
const previous=await load('../../../supabase/migrations/20261225215322_exact_event_publication_scope.sql');
const guarded=await load('../../../supabase/migrations/20261229201558_extend_exact_event_publication_scope_dec29.sql');
const rollback="update event_publication_policies set enabled=false where source_id in (select id from inventory_sources where source_key in ('genesis-praise-fest-2027-spurropen','chug-it-portmore-2027-ticketgateway'));\n"+previous;
const definitions=JSON.parse(await load('exact-scope-events-dec29.json'));
const one=async(db,q,p=[]) => (await db.query(q,p)).rows[0];
const pub=(db,id)=>one(db,'select public.publish_discovered_event_candidate($1) id',[id]);
const acl= db=>one(db,"select proacl::text acl,prosecdef security_definer,proconfig as settings,has_function_privilege('anon',oid,'EXECUTE') as anonymous, has_function_privilege('authenticated',oid,'EXECUTE') as authenticated,has_function_privilege('service_role',oid,'EXECUTE') as service_role from pg_proc where oid='public.publish_discovered_event_candidate(uuid)'::regprocedure");
async function setup(){
 const db=new PGlite();
 await db.exec(baseline+'\n'+views+'\n'+migration+'\n'+original+'\n'+previous);
 const before=await acl(db);
 await db.exec(guarded);
 assert.deepEqual(await acl(db),before);
 assert.equal(before.anonymous,false);assert.equal(before.authenticated,false);assert.equal(before.service_role,true);assert.equal(before.security_definer,true);
 return db;
}
async function stage(db,def,opt={}){
 const s=randomUUID(),b=randomUUID(),id=randomUUID();
 const {source_key,...tuple}=def;
 const meta=opt.legacy ? {} : {event_publication_scope:{mode:'exact_event_v1',...tuple}};
 await db.query("insert into inventory_sources(id,source_key,name,source_type,base_url,metadata) values($1,$2,'Fixture source','organizer_site',$3,$4)",[s,source_key,tuple.source_url,JSON.stringify(meta)]);
 await db.query("insert into inventory_import_batches(id,source_id) values($1,$2)",[b,s]);
 await db.query("insert into event_publication_policies(source_id,market_key,country_code,country_name,allowed_timezones,enabled,minimum_confidence,max_evidence_age_hours) values($1,'jamaica','JM','Jamaica',array['America/Jamaica'],true,.95,24)",[s]);
 const d={title:tuple.title,starts_at:tuple.starts_at,ends_at:tuple.ends_at,venue_source_url:tuple.venue_source_url,venue_name:tuple.venue_name,venue_address:tuple.venue_address,city:tuple.city,state:tuple.state,country:'Jamaica',country_code:'JM',market_key:'jamaica',timezone:'America/Jamaica',event_status:'scheduled',schedule_precision:'exact',recurrence_enabled:false,category:'Music'};
 await db.query("insert into inventory_candidates(id,batch_id,source_id,entity_type,source_record_id,source_url,raw_data,normalized_data,fingerprint,confidence,review_status,country_code) values($1,$2,$3,'moment',$4,$5,'{}',$6,$7,.98,'approved','JM')",[id,b,s,tuple.source_record_id,tuple.source_url,JSON.stringify(d),randomUUID()]);
 for(const u of new Set([tuple.source_url,tuple.venue_source_url]))await db.query("insert into event_candidate_evidence(inventory_candidate_id,source_url,source_name,evidence_type,observed_facts,is_authoritative) values($1,$2,'Fixture','venue_page',$3,true)",[id,u,JSON.stringify(d)]);
 return {s,b,id,d,meta,tuple};
}
async function counts(db){return one(db,"select (select count(*)::int from moments) moments,(select count(*)::int from venues) venues,(select count(*)::int from pre_populated_venues) imported_venues,(select count(*)::int from venue_profiles) profiles,(select count(*)::int from inventory_candidates where review_status='published') published")}
const scopeError=/outside the exact authorized event scope/;
async function deny(db,x,reason=scopeError){const before=await counts(db), candidate=await one(db,'select review_status,published_record_id from inventory_candidates where id=$1',[x.id]);await assert.rejects(pub(db,x.id),reason);assert.deepEqual(await counts(db),before);assert.deepEqual(await one(db,'select review_status,published_record_id from inventory_candidates where id=$1',[x.id]),candidate);}
async function setD(db,x,d){await db.query('update inventory_candidates set normalized_data=$2 where id=$1',[x.id,JSON.stringify(d)]);}
test('all five exact synthetic candidates pass the real publisher; shared Wavz venue is reused; RPC ACL unchanged',async()=>{
 const db=await setup();
 try{
 for(const def of definitions){const x=await stage(db,def);const m=await pub(db,x.id);assert.ok(m.id);assert.equal((await one(db,'select review_status from inventory_candidates where id=$1',[x.id])).review_status,'published');const row=await one(db,'select ownership_status,claim_status from moments where id=$1',[m.id]);assert.deepEqual(row,{ownership_status:'unclaimed',claim_status:'unclaimed'});}
 assert.deepEqual(await counts(db),{moments:5,venues:4,imported_venues:4,profiles:0,published:5});
 }finally{await db.close()}
});
test('authorized source keys reject unrelated URL, null, query variant, record ID, altered occurrence/title/address/venue source, and missing or invalid scope metadata atomically',async()=>{
 const db=await setup();
 try{
 for(const def of definitions){const x=await stage(db,def);
 for(const u of ['https://www.eventbrite.com/e/unrelated-123',def.source_url+'?utm_source=x',null]){await db.query('update inventory_candidates set source_url=$2 where id=$1',[x.id,u]);await deny(db,x);}
 await db.query('update inventory_candidates set source_url=$2 where id=$1',[x.id,def.source_url]);
 await db.query("update inventory_candidates set source_record_id='other' where id=$1",[x.id]);await deny(db,x);await db.query('update inventory_candidates set source_record_id=$2 where id=$1',[x.id,def.source_record_id]);
 for(const patch of [{title:'Other event'},{starts_at:'2027-01-15T09:00:00-05:00'},{ends_at:'2027-01-18T02:00:00-05:00'},{venue_source_url:'https://unrelated.example/'},{venue_name:'Different venue'},{venue_address:'Different street'},{city:'Kingston'},{state:'St Catherine'},{market_key:'different-market'},{timezone:'UTC'}]){if(Object.entries(patch).every(([k,v])=>x.d[k]===v))continue;await setD(db,x,{...x.d,...patch});await deny(db,x);}
 await setD(db,x,x.d);
 for(const metadata of [{},{event_publication_scope:null},{event_publication_scope:{mode:'exact_event_v1',source_url:'https://example.com'}}]){await db.query('update inventory_sources set metadata=$2 where id=$1',[x.s,JSON.stringify(metadata)]);await deny(db,x);}
 await db.query('update inventory_sources set metadata=$2,base_url=$3 where id=$1',[x.s,JSON.stringify(x.meta),'https://wrong.example/']);await deny(db,x);
 await db.query('update inventory_sources set base_url=$2 where id=$1',[x.s,def.source_url]);
 assert.ok((await pub(db,x.id)).id);
 }
 }finally{await db.close()}
});
test('unknown opted-in source fails closed, and previously enabled source remains compatible',async()=>{
 const db=await setup();
 try{
 const def={...definitions[2],source_key:'legacy-test-scope',title:'Synthetic legacy event',source_record_id:'unscoped-legacy-foo',source_url:'https://legacy.example/event',venue_source_url:'https://legacy.example/hall',venue_name:'Legacy Hall',venue_address:'Legacy Street, Montego Bay, Jamaica'};
 const x=await stage(db,def,{legacy:true});
 assert.ok((await pub(db,x.id)).id);
 const y=await stage(db,{...def,source_key:'unknown-opted-in-source',source_record_id:'unknown-foo',title:'Unknown event'});
 await deny(db,y,/Unrecognized event-specific publication scope/);
 }finally{await db.close()}
});
test('scoped source keeps ownership claim protections after exact-source checks',async()=>{
 const db=await setup();
 try{
 const x=await stage(db,definitions[0]);
 const m=await pub(db,x.id);
 await db.query("update moments set ownership_status='owned',claim_status='claimed' where id=$1",[m.id]);
 await deny(db,x,/owned, reserved, inactive, or retired/);
 const y=await stage(db,definitions[1]);
 const venue=(await one(db,'select venue_id id from moments where id=$1',[m.id])).id;
 await db.query("update venues set claim_status='claimed' where id=$1",[venue]);
 await deny(db,y,/Legacy venue claim state is ambiguous|Conflicting venue claim representations/);
 }finally{await db.close()}
});
test('rollback disables exactly the scoped source policies before original publisher restore; legacy publication still works',async()=>{
 const db=await setup();
 try{
 const x=await stage(db,definitions[4]);
 const legacy={...definitions[2],source_key:'legacy-rollback',source_url:'https://legacy.example/rollback',source_record_id:'legacy-rollback',title:'Legacy rollback event',venue_source_url:'https://legacy.example/hall',venue_name:'Legacy Hall',venue_address:'Legacy Street, Montego Bay, Jamaica'};
 const y=await stage(db,legacy,{legacy:true});
 const beforeAcl=await acl(db);
 await db.exec(rollback);
 assert.deepEqual(await acl(db),beforeAcl);
 await deny(db,x,/Unrecognized event-specific publication scope|publication is not enabled/);
 assert.ok((await pub(db,y.id)).id);
 }finally{await db.close()}
});
test('actual source_id reassignment to another scoped source or a legacy source cannot misattribute reserved event',async()=>{
 const db=await setup();
 try{
 const x=await stage(db,definitions[0]);
 const y=await stage(db,definitions[1]);
 const legacy={...definitions[2],source_key:'legacy-source-misattribution',source_url:'https://legacy.example/other',source_record_id:'legacy-other',title:'Legacy unrelated event',venue_source_url:'https://legacy.example/hall',venue_name:'Legacy Hall',venue_address:'Legacy Street, Montego Bay, Jamaica'};
 const z=await stage(db,legacy,{legacy:true});
 for(const other of [y,z]){await db.query('update inventory_candidates set source_id=$2,batch_id=$3 where id=$1',[x.id,other.s,other.b]);await deny(db,x);}
 await db.query('update inventory_candidates set source_id=$2,batch_id=$3 where id=$1',[x.id,x.s,x.b]);assert.ok((await pub(db,x.id)).id);
 }finally{await db.close()}
});

test('new Genesis venue ambiguity remains blocked, and the new source IDs cannot masquerade as legacy',async()=>{
 const db=await setup();
 try {
  const genesis=await stage(db,definitions[3]);
  const chug=await stage(db,definitions[4]);
  const published=await pub(db,genesis.id);
  const venue=(await one(db,'select venue_id id from moments where id=$1',[published.id])).id;
  await db.query("update venues set claim_status='claimed' where id=$1",[venue]);
  await deny(db,genesis,/Legacy venue claim state is ambiguous|Conflicting venue claim representations/);
  const legacy={...definitions[2],source_key:'legacy-new-scope-test',source_url:'https://legacy.example/new',source_record_id:'legacy-new',title:'Legacy unrelated event'};
  const z=await stage(db,legacy,{legacy:true});
  for (const target of [genesis,chug]) {
    await db.query('update inventory_candidates set source_id=$2,batch_id=$3 where id=$1',[target.id,z.s,z.b]);
    await deny(db,target);
    await db.query('update inventory_candidates set source_id=$2,batch_id=$3 where id=$1',[target.id,target.s,target.b]);
  }
  assert.ok((await pub(db,chug.id)).id);
 } finally {await db.close();}
});
