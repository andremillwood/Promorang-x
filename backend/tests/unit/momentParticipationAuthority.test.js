const { requireExternalMomentAuthority } = require('../../lib/momentParticipationAuthority');

const unclaimed = {id:'source', content_origin:'imported', ownership_status:'unclaimed', claim_status:'unclaimed', host_id:null, organizer_id:null};
function fixture(result) {
  const calls=[];
  const db={from(table){calls.push(table);return {select(columns){calls.push(columns);return {eq(column,id){calls.push([column,id]);return {maybeSingle:async()=>result};}};}};}};
  const res={status:jest.fn().mockReturnThis(),json:jest.fn()};
  const next=jest.fn();
  return {db,res,next,calls};
}

test.each(['join','checkin','complete'])('unclaimed imported %s is refused before participation processing', async action=>{
  const {db,res,next,calls}=fixture({data:unclaimed,error:null});
  await requireExternalMomentAuthority(db)({method:'POST',path:'/moments/source/'+action},res,next);
  expect(res.status).toHaveBeenCalledWith(409);
  expect(res.json).toHaveBeenCalledWith(expect.objectContaining({code:'EXTERNAL_MOMENT_NOT_AUTHORIZED'}));
  expect(next).not.toHaveBeenCalled();
  expect(calls).toEqual(['moments','id,content_origin,ownership_status,claim_status,host_id,organizer_id',['id','source']]);
});
test.each([
  {...unclaimed,content_origin:'scraped'},
  {...unclaimed,claim_status:'claimed',host_id:'host'},
  {...unclaimed,ownership_status:'owned',claim_status:'claimed'},
  {...unclaimed,ownership_status:null,claim_status:null},
])('ambiguous external authority fails closed',async data=>{
  const {db,res,next}=fixture({data,error:null});
  await requireExternalMomentAuthority(db)({method:'POST',path:'/moments/source/join'},res,next);
  expect(res.status).toHaveBeenCalledWith(409);expect(next).not.toHaveBeenCalled();
});
test.each([
  {...unclaimed,content_origin:'stakeholder_created',host_id:'host'},
  {...unclaimed,ownership_status:'owned',claim_status:'claimed',host_id:'host'},
  {...unclaimed,ownership_status:'owned',claim_status:'verified',organizer_id:'host'},
  null,
])('existing host and not-found contracts continue to original boundary without changing it',async data=>{
  const {db,res,next}=fixture({data,error:null});
  await requireExternalMomentAuthority(db)({method:'POST',path:'/moments/source/join'},res,next);
  expect(next).toHaveBeenCalledTimes(1);expect(res.status).not.toHaveBeenCalled();
});
test('authority query errors deny, reads/cancellations do not invoke mutation guard', async()=>{
  const {db,res,next,calls}=fixture({data:null,error:{code:'42703'}});
  const boundary=requireExternalMomentAuthority(db);
  await boundary({method:'GET',path:'/moments/source/join'},res,next);
  await boundary({method:'DELETE',path:'/moments/source/join'},res,next);
  expect(calls).toEqual([]);expect(next).toHaveBeenCalledTimes(2);
  await boundary({method:'POST',path:'/moments/source/join'},res,next);
  expect(res.status).toHaveBeenCalledWith(503);expect(next).toHaveBeenCalledTimes(2);
});

test('mounted mutation routes authenticate before source-authority lookup', async () => {
  const express = require('express');
  const request = require('supertest');
  const dbFixture = fixture({data:unclaimed,error:null});
  jest.resetModules();
  jest.doMock('../../lib/supabase', () => ({supabase: dbFixture.db}));
  jest.doMock('../../middleware/auth', () => ({requireAuth: (req,res,next) => {
    if (req.headers.authorization !== 'Bearer synthetic') return res.status(401).json({error:'Authentication required'});
    req.user = {id:'synthetic-actor'}; return next();
  }}));
  jest.doMock('../../api/participation-core', () => require('express').Router());
  jest.doMock('../../services/proofService', () => ({}));
  jest.doMock('../../services/promoPushTrackingService', () => ({}));
  const app=express(); app.use('/api/participation',require('../../api/participation'));
  for(const action of ['join','complete','checkin']){
    const route='/api/participation/moments/source/'+action;
    expect((await request(app).post(route)).status).toBe(401);
    expect(dbFixture.calls.length).toBe(0);
  }
  for(const action of ['join','complete','checkin']){
    expect((await request(app).post('/api/participation/moments/source/'+action).set('Authorization','Bearer synthetic')).status).toBe(409);
  }
  expect(dbFixture.calls.filter(x=>x==='moments')).toHaveLength(3);
});
