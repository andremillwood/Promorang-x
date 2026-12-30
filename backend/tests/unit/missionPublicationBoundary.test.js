const express=require('express');
const request=require('supertest');
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const publicId='10000000-0000-0000-0002-000000000001',hiddenId=id(2),contentId=id(3),draftContentId=id(4),linkId='10000000-0000-0000-0002-000000000005',hiddenLinkId=id(6),draftLinkId=id(7),missionId=id(8),hiddenMissionId=id(9),controlledId=id(10);
let rows,queries,writes,failDirectory;
const published=(id,status='scheduled')=>({id,status,visibility:'open',is_active:true,content_origin:'stakeholder_created',title:'Fixture'});
function mockQuery(table){
 const record={table,filters:[],projection:null};queries.push(record);
 let current=rows[table]||[],limit=Infinity,inserted=null;
 const q={select(v){record.projection=v;return q},eq(k,v){record.filters.push([k,v]);current=current.filter(r=>r[k]===v);return q},in(k,v){current=current.filter(r=>v.includes(r[k]));return q},lte(k,v){current=current.filter(r=>r[k]<=v);return q},or(filter){const parts=filter.split(',').map(s=>s.split('.eq.'));current=current.filter(r=>parts.some(([k,v])=>r[k]===v));return q},order(){return q},limit(n){limit=n;return q},insert(v){writes.push({table,v});inserted=v;return q},single(){return Promise.resolve({data:inserted,error:null})},maybeSingle(){return Promise.resolve({data:current[0]||null,error:null})},then(resolve,reject){return Promise.resolve(table==='view_public_moment_directory'&&failDirectory?{data:null,error:new Error('fixture unavailable')}:{data:current.slice(0,limit),error:null}).then(resolve,reject)}};
 return q;
}
jest.mock('../../lib/supabase',()=>({supabase:{from:t=>mockQuery(t)}}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>req.headers.authorization?(req.user={id:'participant'},next()):res.sendStatus(401)}));
jest.mock('../../services/proofService',()=>({}));
const missions=require('../../api/missions'),o2o=require('../../api/o2o');
const app=express();app.use(express.json());app.use('/missions',missions);app.use('/o2o',o2o);
beforeEach(()=>{
 const content=(id,status)=>({id,status,content_origin:'stakeholder_created',posted_at:'2026-01-01T00:00:00Z',title:'fixture'});
 rows={
  view_public_moment_directory:[published(publicId)],
  moments:[published(publicId),published(hiddenId,'draft')],
  content_items:[content(contentId,'published'),content(draftContentId,'draft')],
  content_moment_links:[{id:linkId,moment_id:publicId,content_item_id:contentId},{id:hiddenLinkId,moment_id:hiddenId,content_item_id:contentId},{id:draftLinkId,moment_id:publicId,content_item_id:draftContentId}],
  content_missions:[{id:controlledId,moment_id:publicId,status:'live',metadata:{controlled:true},title:'Private task'},{id:missionId,moment_id:publicId,status:'live',metadata:{private:'do not expose'},title:'Public task'},{id:hiddenMissionId,moment_id:hiddenId,status:'live',metadata:{},title:'Hidden draft'}],
  mission_participations:[],
 };queries=[];writes=[];failDirectory=false;
});
test('public mission list requires canonical published parent and strips controlled and metadata',async()=>{
 const visible=await request(app).get('/missions/moments/'+publicId);expect(visible.status).toBe(200);expect(visible.body.missions.map(r=>r.id)).toEqual([missionId]);expect(visible.body.missions[0].metadata).toBeUndefined();expect(visible.headers['cache-control']).toBe('no-store');
 const hidden=await request(app).get('/missions/moments/'+hiddenId);expect(hidden.body.missions).toEqual([]);
});
test('hidden mission cannot acquire new participation by guessed ID',async()=>{
 const r=await request(app).post('/missions/'+hiddenMissionId+'/join').set('Authorization','Bearer fixture');expect(r.status).toBe(404);expect(writes).toEqual([]);
});
test('public mission can be joined via existing authenticated path',async()=>{
 const r=await request(app).post('/missions/'+missionId+'/join').set('Authorization','Bearer fixture');expect(r.status).toBe(201);expect(writes).toEqual([{table:'mission_participations',v:{mission_id:missionId,user_id:'participant'}}]);
});
test('existing participant retains idempotent reservation after parent is unpublished',async()=>{
 rows.mission_participations=[{mission_id:hiddenMissionId,user_id:'participant',id:'record'}];
 const r=await request(app).post('/missions/'+hiddenMissionId+'/join').set('Authorization','Bearer fixture');expect(r.status).toBe(200);expect(r.body.already_joined).toBe(true);expect(writes).toEqual([]);
});
test('O2O feed accepts only public Moment and published content, not controlled details',async()=>{
 const r=await request(app).get('/o2o/feed');expect(r.status).toBe(200);expect(r.body.feed.map(x=>x.id)).toEqual([linkId]);expect(r.body.feed[0].content_mission_id).toBe(missionId);expect(r.body.feed[0].metadata).toBeUndefined();
});
test('O2O detail keeps public link and rejects hidden parent/draft content/invalid lookup',async()=>{
 const r=await request(app).get('/o2o/missions/'+linkId);expect(r.status).toBe(200);expect(r.body.mission.content_mission_id).toBe(missionId);expect(r.body.mission.metadata).toBeUndefined();
 for(const link of [hiddenLinkId,draftLinkId,'invalid,injection'])expect((await request(app).get('/o2o/missions/'+link)).status).toBe(404);
});
test('publication lookup failure fails closed and no raw fallback',async()=>{
 failDirectory=true;const r=await request(app).get('/missions/moments/'+publicId);expect(r.status).toBe(500);expect(queries.every(q=>q.table!=='moments'&&q.table!=='content_missions')).toBe(true);
});
