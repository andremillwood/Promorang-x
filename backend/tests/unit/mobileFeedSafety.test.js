const express = require('express');
const request = require('supertest');

const mockActor = '11111111-1111-4111-8111-111111111111';
const blocked = '22222222-2222-4222-8222-222222222222';
const other = '33333333-3333-4333-8333-333333333333';

jest.mock('../../lib/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('../../middleware/auth', () => ({
  requireAuth: (req, res, next) => {
    if (!req.headers.authorization) return res.sendStatus(401);
    req.user = { id: mockActor };
    next();
  },
}));

const { supabase } = require('../../lib/supabase');
const app = express();
app.use(express.json());
app.use(require('../../api/feed'));

const upcoming = new Date(Date.now()+24*60*60*1000).toISOString();
const publicMoment = {title:'Fixture', status:'scheduled',visibility:'open',is_active:true,content_origin:'stakeholder_created',starts_at:upcoming,timezone:'America/Jamaica'};
const supp = rows=>candidateQuery(rows.map(row=>({id:row.id,status:row.status,visibility:row.visibility,is_active:row.is_active,content_origin:row.content_origin})));
const from = (name) => supabase.from.mock.calls.find(c => c[0] === name);
beforeEach(() => {
  supabase.from.mockReset();
});

test('anonymous report and block are denied without touching persistence', async () => {
  expect((await request(app).post('/report').send({target_type:'moment',target_id:'m',reason:'spam'})).status).toBe(401);
  expect((await request(app).post('/block').send({blocked_user_id:blocked})).status).toBe(401);
  expect(supabase.from).not.toHaveBeenCalled();
});

test('report stores only authenticated actor and submission fields, ignoring forged review metadata', async () => {
  const insert = jest.fn().mockResolvedValue({error:null});
  supabase.from.mockReturnValue({insert});
  const response = await request(app).post('/report').set('Authorization','test').send({
    reporter_user_id:other, target_type:'moment',target_id:'m',reason:'spam', details:'d',
    reported_user_id:blocked, status:'actioned', reviewed_by:other, resolution_notes:'fake',
  });
  expect(response.status).toBe(201);
  expect(from('content_reports')).toBeDefined();
  expect(insert).toHaveBeenCalledWith({
    reporter_user_id:mockActor,target_type:'moment',target_id:'m',reported_user_id:blocked,reason:'spam',
    details:'d',source:'mobile_feed',
  });
});

test('report propagates persistence failure without claiming success',async()=>{
  supabase.from.mockReturnValue({insert:jest.fn().mockResolvedValue({error:{code:'XX001'}})});
  jest.spyOn(console,'error').mockImplementation(()=>{});
  const result=await request(app).post('/report').set('Authorization','test').send({target_type:'moment',target_id:'m',reason:'spam'});
  expect(result.status).toBe(500);
  expect(result.body.success).toBeUndefined();
});

test('invalid report source user and target are rejected without persistence',async()=>{
  expect((await request(app).post('/report').set('Authorization','test').send({target_type:'moment',target_id:'m',reason:'spam',reported_user_id:'invalid'})).status).toBe(422);
  expect((await request(app).post('/report').set('Authorization','test').send({target_type:'moment',target_id:' ',reason:'spam'})).status).toBe(422);
  expect(supabase.from).not.toHaveBeenCalled();
});

test('block uses existing canonical unique columns and preserves existing record on retry',async()=>{
  const upsert=jest.fn().mockResolvedValue({error:null});
  supabase.from.mockReturnValue({upsert});
  const body={blocked_user_id:blocked,blocker_user_id:other,reason:'forged'};
  for(let i=0;i<2;i++) expect((await request(app).post('/block').set('Authorization','test').send(body)).status).toBe(201);
  expect(supabase.from).toHaveBeenCalledWith('user_blocks');
  expect(upsert).toHaveBeenCalledTimes(2);
  expect(upsert).toHaveBeenCalledWith({blocker_id:mockActor,blocked_id:blocked},{onConflict:'blocker_id,blocked_id',ignoreDuplicates:true});
});

test('rejects invalid/self-block before persistence',async()=>{
  expect((await request(app).post('/block').set('Authorization','test').send({blocked_user_id:mockActor.toUpperCase()})).status).toBe(422);
  expect((await request(app).post('/block').set('Authorization','test').send({blocked_user_id:'invalid'})).status).toBe(422);
  expect(supabase.from).not.toHaveBeenCalled();
});

test('block persistence failure does not claim success',async()=>{
  jest.spyOn(console,'error').mockImplementation(()=>{});
  supabase.from.mockReturnValue({upsert:jest.fn().mockResolvedValue({error:{code:'XX001'}})});
  const result=await request(app).post('/block').set('Authorization','test').send({blocked_user_id:blocked});
  expect(result.status).toBe(500); expect(result.body.success).toBeUndefined();
});

function candidateQuery(data, error = null, includeCatch=false) {
  const result={data,error};
  const query={then: (yes,no) => Promise.resolve(result).then(yes,no)};
  if(includeCatch) query.catch=(no)=>Promise.resolve(result).catch(no);
  for (const name of ['select','eq','neq','in','order','limit','single','maybeSingle','gte','lte','not']) query[name]=jest.fn(()=>query);
  return query;
}

test('block-list reads the canonical own rows without relying on a non-existent builder catch method and suppresses all known blocked owners', async () => {
  const blocksQuery=candidateQuery([{blocked_id:blocked}], null, false);
  const publicFields={status:'joinable',visibility:'open',content_origin:'stakeholder_created'};
  const rows=[
    {id:'blocked-creator',title:'Blocked',host_id:blocked,is_active:true},
    {id:'blocked-secondary-owner',title:'Blocked as organizer',host_id:other,organizer_id:blocked,is_active:true},
    {id:'allowed',title:'Visible',host_id:other,is_active:true},
  ];
  supabase.from.mockImplementation((table)=>{
    if(table==='user_blocks') return blocksQuery;
    if(table==='view_public_moment_directory') return candidateQuery(rows.map(row=>({...publicMoment,...publicFields,...row})));
    if(table==='moments') return supp(rows.map(row=>({...publicMoment,...publicFields,...row})));
    return candidateQuery([]);
  });
  const result=await request(app).get('/for-you').set('Authorization','test');
  expect(result.status).toBe(200);
  expect(blocksQuery.select).toHaveBeenCalledWith('blocked_id');
  expect(blocksQuery.eq).toHaveBeenCalledWith('blocker_id',mockActor);
  expect(result.body.data.feed.map(x=>x.id)).toEqual(['allowed']);
});

test('block-list query failure never returns unfiltered candidates',async()=>{
  jest.spyOn(console,'error').mockImplementation(()=>{});
  supabase.from.mockImplementation((table)=>{
    if(table==='user_blocks') return candidateQuery(null,{code:'XX001'},false);
    if(table==='view_public_moment_directory') return candidateQuery([{id:'must-not-appear',host_id:blocked,title:'Unsafe',status:'joinable',visibility:'open',is_active:true,content_origin:'stakeholder_created'}]);
    return candidateQuery([]);
  });
  const result=await request(app).get('/for-you').set('Authorization','test');
  expect(result.status).toBe(503); expect(result.body.warning).toMatch(/could not be fully loaded/i);
  expect(result.body.data.feed).toEqual([]);
});

test('personalized feed uses only canonical public Moments and strips unexpected sensitive fields',async()=>{
  const base={...publicMoment,content_origin:'imported'};
  const directory=candidateQuery([
    {...base,id:'published',check_in_code:'SYNTHETIC_SECRET',payment_reference:'SYNTHETIC_PAYMENT',pricing_metadata:{hidden:true}},
    {...base,id:'draft',status:'draft'},
    {...base,id:'private',visibility:'private'},
    {...base,id:'demo',content_origin:'demo'},
    {...base,id:'closed',status:'closed'},
    {...base,id:'inactive',is_active:false}
  ],null,false);
  supabase.from.mockImplementation(table=>{
    if(table==='view_public_moment_directory') return directory;
    if(table==='moments') return supp([{...base,id:'published'}]);
    return candidateQuery([]);
  });
  const result=await request(app).get('/for-you').set('Authorization','test');
  expect(result.status).toBe(200);
  expect(result.body.data.feed.map(x=>x.id)).toEqual(['published']);
  const items=result.body.data.feed;
  for(const field of ['check_in_code','payment_reference','pricing_metadata']) expect(items[0]).not.toHaveProperty(field);
  expect(directory.select.mock.calls[0][0]).not.toContain('*');
  expect(supabase.from).toHaveBeenCalledWith('moments');
});

test('directory error shows an explicit warning, never raw fallback, and keeps other sources',async()=>{
  supabase.from.mockImplementation(table=>{
    if(table==='view_public_moment_directory') return candidateQuery(null,{code:'XX001'},false);
    if(table==='moments') throw new Error('raw rows forbidden');
    if(table==='content_items') return candidateQuery([{id:'published-content',title:'Separate published content',status:'published',content_origin:'stakeholder_created',posted_at:'2020-01-01T00:00:00Z'}]);
    return candidateQuery([]);
  });
  const result=await request(app).get('/for-you').set('Authorization','test');
  expect(result.status).toBe(200);
  expect(result.body.warning).toMatch(/Some feed sources could not be loaded/);
  expect(result.body.data.meta.partial_sources).toContain('moments');
  expect(result.body.data.feed.map(x=>x.id)).toContain('published-content');
  expect(supabase.from).not.toHaveBeenCalledWith('moments');
});

test('ordinary thenables can assemble published Moment, Content, and public catalog; no raw legacy reads',async()=>{
 const pref=candidateQuery({user_id:mockActor,interests:['music'],location_data:{city:'Kingston',country:'Jamaica',private:'synthetic-private'}});
 const momentRows=[{...publicMoment,id:'m',title:'Moment'}]; const moments=candidateQuery(momentRows);
 const content=candidateQuery([
  {id:'c',title:'Published',status:'published',content_origin:'stakeholder_created',posted_at:'2020-01-01T00:00:00Z',creator_id:other,media_metadata:{private:'synthetic-secret'}},
  {id:'ghost',title:'Ghost',status:'ghost',content_origin:'stakeholder_created'},
  {id:'demo-content',title:'Demo',status:'published',content_origin:'demo'},
  {id:'blocked-content',title:'Blocked',status:'published',content_origin:'stakeholder_created',posted_at:'2020-01-01T00:00:00Z',creator_id:blocked}
 ]);
 const catalog=candidateQuery([
  {listing_id:'merchant_product:1',source_id:'1',source_table:'merchant_products',name:'Product',is_active:true,visibility:'public',moment_exclusive:false,merchant_user_id:other,price:10,currency:'JMD',linked_moment_title:'Hidden title',variants:[{private:'synthetic-secret'}]},
  {listing_id:'private',source_table:'merchant_products',is_active:true,visibility:'moment_participants',moment_exclusive:false},
  {listing_id:'exclusive',source_table:'merchant_products',is_active:true,visibility:'public',moment_exclusive:true},
  {listing_id:'expired',source_table:'merchant_products',is_active:true,visibility:'public',moment_exclusive:false,expires_at:'2000-01-01'},
  {listing_id:'blocked-listing',source_table:'merchant_products',is_active:true,visibility:'public',moment_exclusive:false,merchant_user_id:blocked}
 ]);
 supabase.from.mockImplementation(name=>{
  const map={user_preferences:pref,view_public_moment_directory:moments,moments:supp(momentRows),content_items:content,view_public_commerce_directory:catalog,user_blocks:candidateQuery([{blocked_id:blocked}])};
  if(!map[name])throw Error('Unverified legacy table '+name);
  return map[name];
 });
 const result=await request(app).get('/for-you').set('Authorization','test');
 expect(result.status).toBe(200);
 expect(result.body.data.feed.map(x=>x.id).sort()).toEqual(['c','m','merchant_product:1']);
 expect(result.body.data.meta.user_interests).toEqual(['music']);
 expect(result.body.data.meta.partial_sources).toEqual([]);
 expect(result.body.data.meta.held_sources).toContain('pieces');
 expect(pref.eq).toHaveBeenCalledWith('user_id',mockActor);
 expect(content.eq).toHaveBeenCalledWith('status','published');
 expect(catalog.eq).toHaveBeenCalledWith('visibility','public');
 expect(JSON.stringify(result.body)).not.toContain('synthetic-secret');
 expect(JSON.stringify(result.body)).not.toContain('Hidden title');
 expect(supabase.from.mock.calls.map(c=>c[0]).sort()).toEqual(['content_items','moments','user_blocks','user_preferences','view_public_commerce_directory','view_public_moment_directory']);
});
test('source failure is isolated and preferences mismatch does not leak another actor interests',async()=>{
 supabase.from.mockImplementation(name=>{
  if(name==='user_preferences')return candidateQuery({user_id:other,interests:['synthetic-private']});
  if(name==='content_items')return {then(resolve,reject){reject(Error('fixture outage'))}};
  if(name==='view_public_moment_directory')return candidateQuery([{...publicMoment,id:'moment'}]);
  if(name==='moments') return supp([{...publicMoment,id:'moment'}]);
  return candidateQuery([]);
 });
 const result=await request(app).get('/for-you').set('Authorization','test');
 expect(result.body.data.feed.map(x=>x.id)).toEqual(['moment']);
 expect(result.body.data.meta.partial_sources.sort()).toEqual(['content','preferences']);
 expect(JSON.stringify(result.body)).not.toContain('synthetic-private');
});

test('anonymous personalized request denied without read, authenticated response never cacheable',async()=>{
 expect((await request(app).get('/for-you')).status).toBe(401);
 expect(supabase.from).not.toHaveBeenCalled();
 supabase.from.mockImplementation(table=>candidateQuery(table==='user_preferences'?null:[]));
 const result=await request(app).get('/for-you?limit=99999&offset=-3&intent=__proto__').set('Authorization','test');
 expect(result.status).toBe(200);
 expect(result.headers['cache-control']).toMatch(/private, no-store/);
 expect(result.body.data.meta.next_offset).toBe(0);
 expect(result.body.data.meta.active_intent).toBeNull();
});


test('saved-area lens requires matching explicit city and country before pagination; same city abroad is not nearby',async()=>{
 const rows=[{...publicMoment,id:'local',city:'Kingston',country:'Jamaica'},{...publicMoment,id:'remote',city:'Kingston',country:'Canada'},{...publicMoment,id:'unknown',city:'Kingston'}];
 supabase.from.mockImplementation(name=>name==='view_public_moment_directory'?candidateQuery(rows):name==='moments'?supp(rows):name==='user_preferences'?candidateQuery({user_id:mockActor,location_data:{city:'Kingston',country:'Jamaica'}}):candidateQuery([]));
 const res=await request(app).get('/for-you?intent=nearby&limit=1').set('Authorization','test');
 expect(res.body.data.feed.map(x=>x.id)).toEqual(['local']);expect(res.body.data.meta.has_more).toBe(false);
 expect(res.body.data.feed[0].reason_labels).toContain('In saved area');
});

test('tonight requires evening start on the event recorded local calendar date',async()=>{
 const now=Date.now; const frozen=new Date('2030-01-02T19:00:00Z').getTime();
 const spy=jest.spyOn(Date,'now').mockReturnValue(frozen);
 // buildMomentFeed uses new Date(), so use a fixed fake clock without faking timers used by Supertest.
 jest.useFakeTimers({doNotFake:['nextTick','setImmediate','setTimeout','clearTimeout']}).setSystemTime(frozen);
 try {
 const rows=[{...publicMoment,id:'evening',starts_at:'2030-01-03T00:00:00Z',ends_at:'2030-01-03T03:00:00Z'}, {...publicMoment,id:'tomorrow',starts_at:'2030-01-04T00:00:00Z'}, {...publicMoment,id:'afternoon',starts_at:'2030-01-02T21:00:00Z'}, {...publicMoment,id:'no-zone',starts_at:'2030-01-03T00:00:00Z',timezone:null}];
 supabase.from.mockImplementation(name=>name==='view_public_moment_directory'?candidateQuery(rows):name==='moments'?supp(rows):candidateQuery([]));
 const res=await request(app).get('/for-you?intent=tonight').set('Authorization','test');expect(res.body.data.feed.map(x=>x.id)).toEqual(['evening']);
 } finally {jest.useRealTimers();spy.mockRestore();}
});

test('all canonical source outages are unavailable, not an honest empty feed',async()=>{
 supabase.from.mockImplementation(name=>['view_public_moment_directory','content_items','view_public_commerce_directory'].includes(name)?candidateQuery(null,{code:'XX001'}):candidateQuery([]));
 const res=await request(app).get('/for-you').set('Authorization','test');
 expect(res.status).toBe(503);expect(res.body.data.feed).toEqual([]);
});
test('only visible current Moments are surfaced; stale publication or invalid occurrence is not restored by the supplementary read',async()=>{
 const rows=[{...publicMoment,id:'current'},{...publicMoment,id:'old',starts_at:'2020-01-01T10:00:00Z'},{...publicMoment,id:'changed'}];
 supabase.from.mockImplementation(name=>name==='view_public_moment_directory'?candidateQuery(rows):name==='moments'?supp(rows.map(row=>row.id==='changed'?{...row,status:'draft'}:row)):candidateQuery([]));
 const res=await request(app).get('/for-you').set('Authorization','test');expect(res.body.data.feed.map(x=>x.id)).toEqual(['current']);
});
