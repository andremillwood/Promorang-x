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

function candidateQuery(data, error = null, includeCatch=true) {
  const result={data,error};
  const query={then: (yes,no) => Promise.resolve(result).then(yes,no)};
  if(includeCatch) query.catch=(no)=>Promise.resolve(result).catch(no);
  for (const name of ['select','eq','neq','in','order','limit','single','maybeSingle','gte','lte','not']) query[name]=jest.fn(()=>query);
  return query;
}

test('block-list reads the canonical own rows without relying on a non-existent builder catch method and suppresses all known blocked owners', async () => {
  const blocksQuery=candidateQuery([{blocked_id:blocked}], null, false);
  const rows=[
    {id:'blocked-creator',title:'Blocked',creator_id:blocked,is_active:true},
    {id:'blocked-secondary-owner',title:'Blocked as organizer',host_id:other,organizer_id:blocked,is_active:true},
    {id:'allowed',title:'Visible',host_id:other,is_active:true},
  ];
  supabase.from.mockImplementation((table)=>{
    if(table==='user_blocks') return blocksQuery;
    if(table==='moments') return candidateQuery(rows);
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
    if(table==='moments') return candidateQuery([{id:'must-not-appear',creator_id:blocked,title:'Unsafe'}]);
    return candidateQuery([]);
  });
  const result=await request(app).get('/for-you').set('Authorization','test');
  expect(result.status).toBe(200); expect(result.body.warning).toMatch(/could not be fully loaded/i);
  expect(result.body.data.feed).toEqual([]);
});
