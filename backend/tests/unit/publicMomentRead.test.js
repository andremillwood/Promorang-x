const express=require('express');
const request=require('supertest');
const publicId='00000000-0000-4000-8000-000000000001',draftId='00000000-0000-4000-8000-000000000002',unpublishedId='00000000-0000-4000-8000-000000000003';
const makeRow=(id,extra={})=>({id,slug:id===publicId?'public-fixture':id===draftId?'draft-fixture':'unpublished-fixture',title:id===publicId?'Public fixture':'Hidden fixture',status:'scheduled',visibility:'open',is_active:true,content_origin:'stakeholder_created',starts_at:new Date(Date.now()+3600e3).toISOString(),ends_at:new Date(Date.now()+7200e3).toISOString(),location:'Fixture',host_id:'fixture-owner',...extra});
let directoryRows,rawRows,failDirectory,failRaw,queries;
function mockQuery(table){
 const record={table,projection:null,filters:[],limit:null};queries.push(record);
 const b={select(p){record.projection=p;return b},eq(k,v){record.filters.push(['eq',k,v]);return b},ilike(k,v){record.filters.push(['ilike',k,v]);return b},in(k,v){record.filters.push(['in',k,v]);return b},order(){return b},limit(n){record.limit=n;return b},then(resolve,reject){
  const failed=table==='view_public_moment_directory'?failDirectory:table==='moments'?failRaw:false;
  let rows=table==='view_public_moment_directory'?directoryRows:table==='moments'?rawRows:[];
  rows=rows.filter(row=>record.filters.every(([op,key,v])=>op==='eq'?row[key]===v:op==='in'?v.includes(row[key]):String(row[key]).toLowerCase().includes(v.slice(1,-1).toLowerCase())));
  if(record.limit)rows=rows.slice(0,record.limit);
  return Promise.resolve(failed?{error:new Error('fixture unavailable'),data:null}:{error:null,data:rows}).then(resolve,reject);
 }};
 return b;
}
jest.mock('../../lib/supabase',()=>({supabase:{from:table=>mockQuery(table)}}));
jest.mock('../../services/momentService',()=>({}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>req.headers.authorization?(req.user={id:'fixture-owner'},next()):res.sendStatus(401)}));
const router=require('../../api/moments');
function app(){const a=express();a.use(express.json());a.use('/api/moments',router);return a}
beforeEach(()=>{
 directoryRows=[makeRow(publicId,{private_metadata:'fixture-hidden'}),makeRow(draftId,{status:'draft'})];
 rawRows=[makeRow(publicId,{type:'event',recurrence_enabled:false,private_metadata:'fixture-hidden',internal_payment:'fixture-secret'}),makeRow(draftId,{status:'draft',organizer_id:'fixture-owner'}),makeRow(unpublishedId,{organizer_id:'fixture-owner'})];
 queries=[];failDirectory=false;failRaw=false;
});
test('public list returns only canonical directory-backed rows and safe projection',async()=>{
 const res=await request(app()).get('/api/moments');expect(res.status).toBe(200);expect(res.headers['cache-control']).toBe('no-store');
 expect(res.body.map(r=>r.id)).toEqual([publicId]);expect(res.body[0].type).toBe('event');expect(res.body[0].private_metadata).toBeUndefined();expect(res.body[0].internal_payment).toBeUndefined();
 expect(queries[0].table).toBe('view_public_moment_directory');expect(queries[1].filters).toContainEqual(['in','id',[publicId]]);expect(queries[1].projection).not.toContain('*');
});
test('feed preserves eligible live/time-aware object but never raw draft/unpublished rows',async()=>{
 const res=await request(app()).get('/api/moments/feed');expect(res.status).toBe(200);expect(res.headers['cache-control']).toBe('no-store');expect(res.body.data.moments.map(r=>r.id)).toEqual([publicId]);expect(res.body.data.moments[0].lifecycle).toBe('starting_soon');expect(res.body.data.moments[0].private_metadata).toBeUndefined();
});
test.each([draftId,unpublishedId,'draft-fixture','unpublished-fixture'])('unauthorized public detail returns 404: %s',async id=>{
 const res=await request(app()).get('/api/moments/'+id);expect(res.status).toBe(404);
 expect(queries.every(q=>q.table==='view_public_moment_directory')).toBe(true);
});
test.each([publicId,'public-fixture','Public%20fixture'])('canonical detail remains available: %s',async id=>{
 const res=await request(app()).get('/api/moments/'+id);expect(res.status).toBe(200);expect(res.body.id).toBe(publicId);expect(res.body.private_metadata).toBeUndefined();
});
test('stale raw closed status cannot reintroduce row',async()=>{rawRows[0].status='closed';const res=await request(app()).get('/api/moments');expect(res.status).toBe(200);expect(res.body).toEqual([]);});
test.each(['/api/moments','/api/moments/feed','/api/moments/'+publicId])('publication source error fails closed without raw fallback %s',async path=>{failDirectory=true;const res=await request(app()).get(path);expect(res.status).toBe(500);expect(queries.every(q=>q.table==='view_public_moment_directory')).toBe(true)});
test('canonical empty does not trigger raw read',async()=>{directoryRows=[];const res=await request(app()).get('/api/moments/feed');expect(res.status).toBe(200);expect(res.body.data.moments).toEqual([]);expect(queries).toHaveLength(1)});
test('supplement read failure never becomes inventory success',async()=>{failRaw=true;const res=await request(app()).get('/api/moments');expect(res.status).toBe(500)});
test('authorized managed owner path still handles its own drafts, anonymous blocked',async()=>{
 expect((await request(app()).get('/api/moments/managed/list')).status).toBe(401);
 const res=await request(app()).get('/api/moments/managed/list').set('Authorization','Bearer fixture');expect(res.status).toBe(200);expect(res.body.moments.map(m=>m.id)).toContain(draftId);expect(queries[0].filters).toContainEqual(['eq','organizer_id','fixture-owner']);
});
