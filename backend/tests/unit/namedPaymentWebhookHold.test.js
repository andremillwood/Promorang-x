const express = require('express');
const request = require('supertest');
const Stripe = require('stripe');
const secret='whsec_fixture_named_hold_only';
process.env.STRIPE_SECRET_KEY='sk_test_fixture_only';
process.env.WEBHOOK_SECRET_STRIPE=secret;
process.env.SUPABASE_URL='https://fixture.invalid';
process.env.SUPABASE_SERVICE_KEY='fixture';
const mockDB={from:jest.fn(()=>{throw new Error('unexpected database call')})};
const mockNamed=jest.fn(async()=>false);
const mockTicket=jest.fn(async()=>false);
const mockProcess=jest.fn(async()=>{});
const mockLog=jest.fn(async()=>{});
jest.mock('@supabase/supabase-js',()=>({createClient:()=>mockDB}));
jest.mock('../../lib/supabase',()=>({supabase:mockDB}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>next()}));
jest.mock('../../services/commercialJm',()=>({live:()=>({event:mockNamed})}));
jest.mock('../../services/ticketBilling',()=>({live:()=>({event:mockTicket})}));
jest.mock('../../services/stripeService',()=>({verifyWebhookSignature:(body,header)=>require('stripe').webhooks.constructEvent(body,header,'whsec_fixture_named_hold_only'),logWebhookEvent:mockLog,processWebhookEvent:mockProcess}));
const stripe=require('../../api/stripe');
const payments=require('../../api/payments');
function app(){
 const a=express(); a.use(express.json({verify:(req,res,buf)=>{req.rawBody=buf.toString()}}));
 a.use('/api/stripe',stripe);a.use('/api/payments',payments.router);return a;
}
function event(metadata={}) {return {id:'evt_fixture',type:'payment_intent.succeeded',data:{object:{id:'pi_fixture',metadata}}}}
async function post(path,obj,valid=true){
 const payload=JSON.stringify(obj);
 const sig=valid?Stripe.webhooks.generateTestHeaderString({payload,secret}):'bad';
 return request(app()).post(path).set('Content-Type','application/json').set('stripe-signature',sig).send(payload);
}
beforeEach(()=>{jest.clearAllMocks();mockNamed.mockResolvedValue(false);mockTicket.mockResolvedValue(false)});
describe.each(['/api/stripe/webhook','/api/payments/webhook/stripe'])('%s',path=>{
 test.each([{type:'gems_purchase'},{economy_flow:'moment_economy_v1'},{type:'gems_purchase',commerce_flow:'merchant_direct_order'}])('retryable hold precedes processing %j',async metadata=>{
   const res=await post(path,event(metadata));
   expect(res.status).toBe(500);expect(mockNamed).not.toHaveBeenCalled();expect(mockTicket).not.toHaveBeenCalled();expect(mockProcess).not.toHaveBeenCalled();expect(mockDB.from).not.toHaveBeenCalled();
 });
 test('genuine named commercial payment stays routed',async()=>{
   mockNamed.mockResolvedValue(true);
   const res=await post(path,event({type:'commercial_fixture'}));
   expect(res.status).toBe(200);expect(mockNamed).toHaveBeenCalledTimes(1);expect(mockTicket).not.toHaveBeenCalled();
 });
 test('genuine ticket payment stays routed',async()=>{
   mockTicket.mockResolvedValue(true);
   const res=await post(path,event({type:'ticket_fixture'}));
   expect(res.status).toBe(200);expect(mockNamed).toHaveBeenCalledTimes(1);expect(mockTicket).toHaveBeenCalledTimes(1);
 });
 test('invalid signature remains rejected',async()=>{
   const res=await post(path,event({type:'gems_purchase'}),false);
   expect(res.status).toBe(400);expect(mockNamed).not.toHaveBeenCalled();expect(mockDB.from).not.toHaveBeenCalled();
 });
});
