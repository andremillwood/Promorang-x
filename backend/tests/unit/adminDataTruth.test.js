const express = require('express');
const request = require('supertest');
const ID = '10000000-0000-4000-8000-000000000001';
const unavailable = { success:false, code:'ADMIN_DATA_UNAVAILABLE', error:'Administration data is temporarily unavailable' };
const routes = [
  ['get','/kyc/pending'],
  ['post','/kyc/action',{ verificationId:ID,action:'approve' }],
  ['get','/proofs/pending'],
  ['post','/proofs/'+ID+'/review',{action:'approve'}],
  ['get','/withdrawals/pending'],
  ['post','/withdrawals/'+ID+'/review',{action:'approve'}],
  ['post','/users/role',{ userId:ID,newRole:'participant' }],
  ['get','/economy/transactions'],
  ['post','/economy/adjust-balance',{ user_id:ID,currency:'points',amount:1,reason:'synthetic' }],
  ['get','/operations/overview']
];
function chain(result) {
  const q={...result};
  for (const method of ['select','eq','is','gte','in','order','limit','range','not']) q[method]=jest.fn(()=>q);
  q.maybeSingle=jest.fn(async()=>result);
  q.single=jest.fn(async()=>result);
  return q;
}
function setup(db=null,roles=['master_admin']) {
  jest.resetModules();
  const authClient={
    auth:{getUser:jest.fn(async()=>({data:{user:{id:ID,email:'synthetic@example.test'}},error:null}))},
    from:jest.fn(table=>chain({data:table==='user_roles'?roles.map(role=>({role})):{id:ID,user_type:'participant'},error:null}))
  };
  const e=process.env;const URL=e.SUPABASE_URL, KEY=e.SUPABASE_SERVICE_KEY;
  e.SUPABASE_URL='https://auth-test.invalid';e.SUPABASE_SERVICE_KEY='test-only';
  jest.doMock('@supabase/supabase-js',()=>({createClient:()=>authClient}));
  jest.doMock('../../lib/supabase',()=>({supabase:db,admin:null}));
  jest.doMock('../../services/resendService',()=>({sendSupportTicketResponseEmail:jest.fn(),sendAdminAlertEmail:jest.fn(),sendKycApprovedEmail:jest.fn(),sendKycRejectedEmail:jest.fn(),sendKycAdditionalInfoEmail:jest.fn()}));
  jest.doMock('../../api/mockStore',()=>({getUserProfile:jest.fn()}));
  jest.doMock('../../services/experienceAutomationService',()=>({}));
  const app=express();app.use(express.json());app.use('/api/admin',require('../../api/admin'));
  if (URL===undefined) delete e.SUPABASE_URL; else e.SUPABASE_URL=URL;
  if (KEY===undefined) delete e.SUPABASE_SERVICE_KEY; else e.SUPABASE_SERVICE_KEY=KEY;
  return {app,authClient};
}
function dbFixture({brokenTable,brokenCount=false,invalidCount=false}={}) {
  const writes=[];
  const db={from:jest.fn(table=>{
    const kyc=['simple_kyc_submissions','kyc_profiles'].includes(table);
    const q=chain({data:kyc?null:[],count:kyc?(invalidCount?null:0):null,error:table===brokenTable||kyc&&brokenCount?{code:'PGRST205',message:'synthetic unavailable'}:null});
    for(const method of ['insert','update','delete','upsert']) q[method]=jest.fn(value=>{writes.push(method);return q;});
    return q;
  }),rpc:jest.fn(()=>{writes.push('rpc');throw new Error('Unexpected mutation');})};
  return {db,writes};
}
async function call(app,method,path,body,token=true) {
  let r=request(app)[method]('/api/admin'+path);
  if(token)r=r.set('Authorization','Bearer synthetic-token');
  if(body)r=r.send(body);
  return r;
}
beforeEach(()=>{jest.spyOn(console,'error').mockImplementation(()=>{});jest.spyOn(console,'log').mockImplementation(()=>{});});
afterEach(()=>jest.restoreAllMocks());

test.each(routes.map(([method,path,body=null])=>[method,path,body]))('fails honestly with unavailable admin DB: %s %s',async(method,path,body)=>{
  const {app,authClient}=setup();
  const r=await call(app,method,path,body);
  expect(r.status).toBe(503);
  expect(r.body).toEqual(unavailable);
  expect(authClient.auth.getUser).toHaveBeenCalledWith('synthetic-token');
});
test('unauthenticated request remains denied by actual auth middleware',async()=>{
  const {app}=setup();
  expect((await call(app,'post','/kyc/action',{verificationId:ID,action:'approve'},false)).status).toBe(401);
});
test('non-admin remains denied by actual admin guard before data reads',async()=>{
  const {db,writes}=dbFixture();
  const {app}=setup(db,['participant']);
  expect((await call(app,'post','/kyc/action',{verificationId:ID,action:'approve'})).status).toBe(403);
  expect(db.from).not.toHaveBeenCalled();expect(writes).toEqual([]);
});
test('non-master-admin cannot change role',async()=>{
  const {db,writes}=dbFixture();
  const {app}=setup(db,['admin']);
  expect((await call(app,'post','/users/role',{userId:ID,newRole:'participant'})).status).toBe(403);
  expect(db.from).not.toHaveBeenCalled();expect(writes).toEqual([]);
});
test('overview cannot turn a failed aggregate read into zeros',async()=>{
  const {db,writes}=dbFixture({brokenTable:'rewards'});
  const {app}=setup(db);
  const r=await call(app,'get','/operations/overview');
  expect(r.status).toBe(503);expect(r.body).toEqual(unavailable);expect(writes).toEqual([]);
});
test.each([{brokenCount:true},{invalidCount:true}])('overview fails on unavailable or invalid exact KYC count (%j)',async(failure)=>{
  const {db,writes}=dbFixture(failure);
  const {app}=setup(db);
  const r=await call(app,'get','/operations/overview');
  expect(r.status).toBe(503);expect(r.body).toEqual(unavailable);expect(writes).toEqual([]);
});
test('verified empty successful reads and exact KYC counts remain zero',async()=>{
  const {db,writes}=dbFixture();
  const {app}=setup(db);
  const r=await call(app,'get','/operations/overview');
  expect(r.status).toBe(200);
  expect(r.body.kyc).toEqual({pending_review:0,in_review:0,approved_today:0,rejected_today:0,total_verified:0});
  expect(r.body.rewards_24h.issued_count).toBe(0);expect(writes).toEqual([]);
});
