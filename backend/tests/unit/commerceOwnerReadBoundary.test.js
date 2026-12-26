const express=require('express');
const request=require('supertest');
const BUYER='10000000-0000-4000-8000-000000000001';
const MERCHANT='10000000-0000-4000-8000-000000000002';
const ORDER='20000000-0000-4000-8000-000000000001';
const RECEIPT='30000000-0000-4000-8000-000000000001';
function setup({key='sb_publishable_fixture',responses={}}={}){
 jest.resetModules();const queries=[];const clients=[];
 const auth={auth:{getUser:jest.fn(async()=>({data:{user:{id:BUYER,email:'synthetic@example.test'}},error:null}))},from:jest.fn(table=>{
   const q={data:table==='user_roles'?[{role:'participant'}]:{id:BUYER,user_type:'participant'},error:null};
   for(const method of ['select','eq','is'])q[method]=jest.fn(()=>q);
   q.maybeSingle=jest.fn(async()=>q);return q;
 })};
 const actor={from:jest.fn(table=>{
   const outcome=responses[table] || {data:null,error:null};
   const q={...outcome, calls:[]};queries.push({table,q});
   for(const method of ['select','eq','contains','order','limit'])q[method]=jest.fn((...args)=>{q.calls.push([method,...args]);return q;});
   q.maybeSingle=jest.fn(async()=>outcome);return q;
 }),rpc:jest.fn(()=>{throw new Error('Unexpected mutation')})};
 jest.doMock('@supabase/supabase-js',()=>({createClient:jest.fn((url,k,options)=>{clients.push({url,k,options});return k==='service-fixture'?auth:actor;})}));
 const prior={};const env={SUPABASE_URL:'https://auth-test.invalid',SUPABASE_SERVICE_KEY:'service-fixture',SUPABASE_PUBLISHABLE_KEY:undefined,SUPABASE_ANON_KEY:key,NEXT_PUBLIC_SUPABASE_ANON_KEY:undefined};
 for(const [k,v] of Object.entries(env)){prior[k]=process.env[k];if(v===undefined)delete process.env[k];else process.env[k]=v;}
 const app=express();app.use(express.json());app.use('/api/commerce',require('../../api/commerce'));
 return {app,actor,auth,queries,clients,restore:()=>{for(const [k,v] of Object.entries(prior)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}};
}
const get=(app,path)=>request(app).get('/api/commerce'+path).set('Authorization','Bearer synthetic-token');
beforeEach(()=>{jest.spyOn(console,'error').mockImplementation(()=>{});jest.spyOn(console,'log').mockImplementation(()=>{});});
afterEach(()=>jest.restoreAllMocks());
test('cart benefit read scopes the actor, claimed state and merchant, using request JWT only',async()=>{
 const f=setup({responses:{offer_issuances:{data:[],error:null}}});try{
  const r=await get(f.app,'/cart-benefits/'+MERCHANT);
  expect(r.status).toBe(200);expect(r.body).toEqual({benefits:[]});
  expect(f.auth.auth.getUser).toHaveBeenCalledWith('synthetic-token');
  expect(f.clients[1]).toMatchObject({k:'sb_publishable_fixture',options:{global:{headers:{Authorization:'Bearer synthetic-token'}}}});
  expect(f.queries[0].q.calls).toEqual(expect.arrayContaining([['eq','user_id',BUYER],['eq','status','claimed'],['eq','offers.owner_user_id',MERCHANT],['eq','offers.status','active']]));
  expect(f.actor.rpc).not.toHaveBeenCalled();
 }finally{f.restore();}
});
test('cart order and linked receipt queries retain buyer identity; actual no receipt remains null',async()=>{
 const order={id:ORDER,currency:'USD',payment_status:'processing',total_amount:50};
 const f=setup({responses:{commerce_orders:{data:order,error:null},commerce_receipts:{data:null,error:null}}});try{
  const r=await get(f.app,'/cart-orders/'+ORDER);expect(r.status).toBe(200);expect(r.body).toEqual({order,receipt_id:null});
  expect(f.queries[0].q.calls).toEqual(expect.arrayContaining([['eq','id',ORDER],['eq','buyer_id',BUYER]]));
  expect(f.queries[1].q.calls).toEqual(expect.arrayContaining([['eq','sale_id',ORDER],['eq','user_id',BUYER]]));
 }finally{f.restore();}
});
test('missing or foreign order returns 404 and never queries a receipt',async()=>{
 const f=setup();try{
  expect((await get(f.app,'/cart-orders/'+ORDER)).status).toBe(404);expect(f.queries.map(x=>x.table)).toEqual(['commerce_orders']);
 }finally{f.restore();}
});
test('payment-intent receipt lookup retains explicit user and attribution filters',async()=>{
 const receipt={id:RECEIPT,status:'issued'};
 const f=setup({responses:{commerce_receipts:{data:receipt,error:null}}});try{
  const r=await get(f.app,'/receipts/by-payment-intent/synthetic-intent');
  expect(r.status).toBe(200);expect(r.body).toEqual({success:true,receipt});
  expect(f.queries[0].q.calls).toEqual(expect.arrayContaining([['eq','user_id',BUYER],['contains','attribution',{stripe_payment_intent_id:'synthetic-intent'}]]));
 }finally{f.restore();}
});
test('no receipt by payment intent is honestly processing rather than invented receipt',async()=>{
 const f=setup();try{const r=await get(f.app,'/receipts/by-payment-intent/synthetic-intent');expect(r.status).toBe(404);}finally{f.restore();}
});
test.each(['','service-fixture','sb_secret_fixture'])('missing/unsafe public key %s denies owner reads without fallback',async key=>{
 const f=setup({key});try{
   for(const p of ['/cart-benefits/'+MERCHANT,'/cart-orders/'+ORDER,'/receipts/by-payment-intent/synthetic-intent']) expect((await get(f.app,p)).status).toBe(503);
   expect(f.actor.from).not.toHaveBeenCalled();expect(f.clients).toHaveLength(1);
 }finally{f.restore();}
});
test.each([['/cart-benefits/'+MERCHANT,'offer_issuances'],['/cart-orders/'+ORDER,'commerce_orders'],['/receipts/by-payment-intent/synthetic-intent','commerce_receipts']])('query failure %s returns unavailable',async(path,table)=>{
 const f=setup({responses:{[table]:{data:null,error:{code:'PGRST205'}}}});try{
   expect((await get(f.app,path)).status).toBe(503);expect(f.actor.rpc).not.toHaveBeenCalled();
 }finally{f.restore();}
});
test('malformed benefit result is not an empty list',async()=>{
 const f=setup();try{expect((await get(f.app,'/cart-benefits/'+MERCHANT)).status).toBe(503);}finally{f.restore();}
});
test('unauthenticated actor cannot reach any owner query',async()=>{
 const f=setup();try{
   expect((await request(f.app).get('/api/commerce/cart-orders/'+ORDER)).status).toBe(401);
   expect(f.actor.from).not.toHaveBeenCalled();
 }finally{f.restore();}
});

test('cart benefits preserve eligible claimed coupon and omit expired/non-discount entries',async()=>{
 const valid={id:'fixture-issuance',expires_at:'2099-01-01T00:00:00Z',offers:{title:'A valid synthetic coupon',starts_at:'2000-01-01T00:00:00Z',ends_at:'2099-01-01T00:00:00Z',reward_type:'coupon',metadata:{checkout_discount:{kind:'fixed'}}}};
 const expired={...valid,id:'fixture-expired',expires_at:'2001-01-01T00:00:00Z'};
 const unsupported={...valid,id:'fixture-unsupported',offers:{...valid.offers,reward_type:'experience'}};
 const f=setup({responses:{offer_issuances:{data:[valid,expired,unsupported],error:null}}});try{
  const r=await get(f.app,'/cart-benefits/'+MERCHANT);expect(r.status).toBe(200);expect(r.body).toEqual({benefits:[valid]});
 }finally{f.restore();}
});
test('verified linked receipt is returned for an owned order',async()=>{
 const order={id:ORDER,payment_status:'paid',total_amount:50,currency:'USD'};
 const f=setup({responses:{commerce_orders:{data:order,error:null},commerce_receipts:{data:{id:RECEIPT},error:null}}});try{
  const r=await get(f.app,'/cart-orders/'+ORDER);expect(r.status).toBe(200);expect(r.body).toEqual({order,receipt_id:RECEIPT});
 }finally{f.restore();}
});
