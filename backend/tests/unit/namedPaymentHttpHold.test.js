const express=require('express');
const request=require('supertest');
const mockDB={from:jest.fn(()=>{throw new Error('Unexpected DB access')})};
jest.mock('../../lib/supabase',()=>({supabase:mockDB}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>req.headers.authorization?(req.user={id:'fixture'},next()):res.sendStatus(401), requireAdmin:(req,res,next)=>res.sendStatus(403),getUserRoles:async()=>[]}));
jest.mock('../../services/pieceTradingService',()=>({}));
jest.mock('../../services/pieceMintingService',()=>({}));
jest.mock('../../services/pieceDividendService',()=>({}));
jest.mock('../../services/pieceGovernanceService',()=>({}));
jest.mock('../../services/pieceAMMService',()=>({}));
jest.mock('../../services/marketMakerService',()=>({}));
jest.mock('../../services/simpleKYCService',()=>({}));
jest.mock('../../services/proofService',()=>({}));
const pieces=require('../../api/pieces');
const moments=require('../../api/moment-economy');
function app(){const a=express();a.use(express.json());a.use('/pieces',pieces);a.use('/moment',moments);return a}
const endpoints=['/pieces/gems/purchase','/moment/moments/fixture/fund','/moment/moments/fixture/payment-intent','/moment/moments/fixture/payments/confirm'];
beforeEach(()=>jest.clearAllMocks());
test.each(endpoints)('%s authentication and explicit unavailable status',async route=>{
 let res=await request(app()).post(route).send({usd_amount:25,amount_jmd:100,payment_reference:'unverified'});
 expect(res.status).toBe(401);
 res=await request(app()).post(route).set('Authorization','Bearer fixture').send({usd_amount:25,amount_jmd:100,payment_reference:'unverified'});
 expect(res.status).toBe(503);expect(res.body).toMatchObject({success:false,code:'NAMED_PAYMENT_RECONCILIATION_REQUIRED'});expect(res.body.client_secret).toBeUndefined();expect(mockDB.from).not.toHaveBeenCalled();
});

test.each([{type:'gems_purchase'},{economy_flow:'moment_economy_v1'}])('direct Stripe dispatcher holds before status or ledger writes: %j',async metadata=>{
 const service=require('../../services/stripeService');
 await expect(service.processWebhookEvent({id:'evt_fixture',type:'payment_intent.succeeded',data:{object:{id:'pi_fixture',metadata}}})).rejects.toMatchObject({code:'NAMED_PAYMENT_RECONCILIATION_REQUIRED'});
 expect(mockDB.from).not.toHaveBeenCalled();
});
