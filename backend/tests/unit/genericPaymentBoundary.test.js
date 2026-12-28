const express = require('express');
const request = require('supertest');
const OWNER='00000000-0000-4000-8000-000000000001';
const OTHER='00000000-0000-4000-8000-000000000002';
const INTENT='pi_fixture';
function mount(result={data:null,error:null}){
 jest.resetModules();
 const chain={
  select:jest.fn(()=>chain),eq:jest.fn(()=>chain),maybeSingle:jest.fn(async()=>result)
 };
 const db={from:jest.fn(()=>chain),rpc:jest.fn()};
 const stripe={isStripeConfigured:jest.fn(()=>true),getPaymentIntent:jest.fn(),createPaymentIntent:jest.fn()};
 jest.doMock('../../lib/supabase',()=>({supabase:db}));
 jest.doMock('../../lib/publicSupabase',()=>({getAuthenticatedSupabaseClient:()=>db}));
 jest.doMock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>{
  if(!req.headers.authorization)return res.status(401).json({error:'Unauthorized'});
  req.user={id:OWNER};req.supabase=db;next();
 }}));
 jest.doMock('../../services/stripeService',()=>stripe);
 jest.doMock('../../services/economyService',()=>({}));
 jest.doMock('../../services/revenueService',()=>({}));
 const app=express();app.use(express.json());app.use('/api/stripe',require('../../api/stripe'));
 const marketplace=require('../../services/marketplaceService');
 return {app,chain,db,stripe,marketplace};
}
test('generic caller amount and metadata cannot create provider objects or local records',async()=>{
 const {app,db,stripe}=mount();
 const body={amount:1,currency:'USD',metadata:{user_id:OTHER,commerce_flow:'merchant_product_purchase',type:'gems_purchase'}};
 expect((await request(app).post('/api/stripe/payment-intent').send(body)).status).toBe(401);
 const response=await request(app).post('/api/stripe/payment-intent').set('Authorization','Bearer synthetic').send(body);
 expect(response.status).toBe(503);
 expect(response.body.code).toBe('UNBOUND_PAYMENT_INTENT_HELD');
 expect(stripe.createPaymentIntent).not.toHaveBeenCalled();
 expect(db.from).not.toHaveBeenCalled();expect(db.rpc).not.toHaveBeenCalled();
});
test('intent lookup uses both actor and recorded ID, does not leak raw data or client secrets',async()=>{
 const {app,db,chain,stripe}=mount({data:{stripe_payment_intent_id:INTENT,amount:20,currency:'USD',status:'processing',updated_at:'2026-12-28T00:00:00Z',client_secret:'never return',metadata:{private:true}},error:null});
 const r=await request(app).get('/api/stripe/payment-intent/'+INTENT).set('Authorization','Bearer synthetic');
 expect(r.status).toBe(200);
 expect(r.body).toEqual({id:INTENT,recorded_amount:20,currency:'USD',recorded_status:'processing',updated_at:'2026-12-28T00:00:00Z',source:'recorded'});
 expect(db.from).toHaveBeenCalledWith('stripe_payment_intents');
 expect(chain.eq).toHaveBeenCalledWith('user_id',OWNER);
 expect(chain.eq).toHaveBeenCalledWith('stripe_payment_intent_id',INTENT);
 expect(chain.select).toHaveBeenCalledWith('stripe_payment_intent_id,amount,currency,status,updated_at');
 expect(stripe.getPaymentIntent).not.toHaveBeenCalled();
});
test('no local ownership record returns not found without provider call',async()=>{
 const {app,stripe,chain}=mount();
 expect((await request(app).get('/api/stripe/payment-intent/'+INTENT)).status).toBe(401);
 expect(chain.eq).not.toHaveBeenCalled();
 const r=await request(app).get('/api/stripe/payment-intent/'+INTENT).set('Authorization','Bearer synthetic');
 expect(r.status).toBe(404);
 expect(stripe.getPaymentIntent).not.toHaveBeenCalled();
});
test.each([{data:null,error:new Error('private details')},{data:undefined,error:null}])('a failed status read is not fabricated as not-found or paid',async result=>{
 const {app,stripe}=mount(result);
 const r=await request(app).get('/api/stripe/payment-intent/'+INTENT).set('Authorization','Bearer synthetic');
 expect(r.status).toBe(503);expect(r.body.code).toBe('INTENT_READ_UNAVAILABLE');
 expect(JSON.stringify(r.body)).not.toContain('private details');expect(stripe.getPaymentIntent).not.toHaveBeenCalled();
});
test('legacy metadata-only fulfillment remains retryable and writes no receipt, balance, inventory or transaction',async()=>{
 const {marketplace,db}=mount();
 const synthetic={id:INTENT,status:'succeeded',currency:'usd',amount_received:100,metadata:{commerce_flow:'merchant_product_purchase',user_id:OTHER,product_id:'synthetic'}};
 await expect(marketplace.finalizeStripePurchase(synthetic)).rejects.toMatchObject({code:'LEGACY_COMMERCE_PAYMENT_HELD'});
 expect(db.from).not.toHaveBeenCalled();expect(db.rpc).not.toHaveBeenCalled();
});
test('unrelated signed payment types remain outside legacy commerce',async()=>{
 const {marketplace,db}=mount();
 await expect(marketplace.finalizeStripePurchase({id:INTENT,metadata:{type:'gems_purchase'}})).resolves.toEqual({handled:false,reason:'not_commerce_purchase'});
 expect(db.from).not.toHaveBeenCalled();expect(db.rpc).not.toHaveBeenCalled();
});
