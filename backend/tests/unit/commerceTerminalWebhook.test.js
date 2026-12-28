const express = require('express');
const request = require('supertest');
const Stripe = require('stripe');
const secret='whsec_fixture_terminal_only';
process.env.STRIPE_SECRET_KEY='sk_test_fixture_only';
process.env.WEBHOOK_SECRET_STRIPE=secret;
process.env.SUPABASE_URL='https://fixture.invalid';
process.env.SUPABASE_SERVICE_KEY='fixture';
const mockRead=jest.fn();
const mockDB={from:jest.fn(()=>({select:()=>({eq:(field,value)=>({limit:()=>({maybeSingle:()=>mockRead(field,value)})})})}))};
const mockNamed=jest.fn(async()=>false);
const mockTicket=jest.fn(async()=>false);
const mockProcess=jest.fn(async()=>{});
const mockLog=jest.fn(async()=>{});
jest.mock('@supabase/supabase-js',()=>({createClient:()=>mockDB}));
jest.mock('../../lib/supabase',()=>({supabase:mockDB}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>next()}));
jest.mock('../../services/commercialJm',()=>({live:()=>({event:mockNamed})}));
jest.mock('../../services/ticketBilling',()=>({live:()=>({event:mockTicket})}));
jest.mock('../../services/stripeService',()=>({verifyWebhookSignature:(body,header)=>require('stripe').webhooks.constructEvent(body,header,'whsec_fixture_terminal_only'),logWebhookEvent:mockLog,processWebhookEvent:mockProcess}));
const stripe=require('../../api/stripe');
const payments=require('../../api/payments');
function app(){
 const a=express(); a.use(express.json({verify:(req,res,buf)=>{req.rawBody=buf.toString()}}));
 a.use('/api/stripe',stripe); a.use('/api/payments',payments.router);return a;
}
function event(fields={}) {return {id:'evt_fixture',type:'payment_intent.canceled',data:{object:{id:'pi_fixture',...fields}}}}
async function post(path,obj,valid=true){
 const payload=JSON.stringify(obj);
 const sig=valid?Stripe.webhooks.generateTestHeaderString({payload,secret}):'bad';
 return request(app()).post(path).set('Content-Type','application/json').set('stripe-signature',sig).send(payload);
}
beforeEach(()=>{jest.clearAllMocks(); mockRead.mockResolvedValue({data:null,error:null});});
describe.each(['/api/stripe/webhook','/api/payments/webhook/stripe'])('%s',path=>{
 test('signed canonical metadata held before named dispatch or fulfillment',async()=>{
   const res=await post(path,event({metadata:{commerce_order_id:'forged'}}));
   expect(res.status).toBe(500); expect(mockNamed).not.toHaveBeenCalled(); expect(mockProcess).not.toHaveBeenCalled();
   expect(mockRead).not.toHaveBeenCalled();
 });
 test('signed stored binding held before named dispatch',async()=>{
   mockRead.mockResolvedValue({data:{id:'order_fixture'},error:null});
   const res=await post(path,event());expect(res.status).toBe(500);expect(mockNamed).not.toHaveBeenCalled();expect(mockProcess).not.toHaveBeenCalled();
 });
 test('database failure remains retryable',async()=>{
   mockRead.mockResolvedValue({error:new Error('fixture failure')});
   const res=await post(path,event());expect(res.status).toBe(500);expect(mockNamed).not.toHaveBeenCalled();
 });
 test('unbound canonical-unmatched event still goes through named dispatcher',async()=>{
   const res=await post(path,event());expect(res.status).toBe(200);expect(mockNamed).toHaveBeenCalledTimes(1);expect(mockTicket).toHaveBeenCalledTimes(1);
 });
 test('invalid signature not dispatched or read',async()=>{
   const res=await post(path,event(),false);expect(res.status).toBe(400);expect(mockNamed).not.toHaveBeenCalled();expect(mockRead).not.toHaveBeenCalled();
 });
});
