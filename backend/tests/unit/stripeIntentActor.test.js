const OWNER='00000000-0000-4000-8000-000000000001';
const OTHER='00000000-0000-4000-8000-000000000002';
test('internal creation uses authoritative actor for provider metadata and tracking, with fake Stripe only',async()=>{
 jest.resetModules();
 const old=process.env.STRIPE_SECRET_KEY;
 process.env.STRIPE_SECRET_KEY='sk_test_fixture_not_real';
 const fakeCreate=jest.fn(async()=>({id:'pi_fixture',client_secret:'fixture_secret',status:'requires_payment_method'}));
 const insert=jest.fn(async()=>({data:null,error:null}));
 jest.doMock('stripe',()=>jest.fn(()=>({paymentIntents:{create:fakeCreate}})));
 jest.doMock('../../lib/supabase',()=>({supabase:{from:jest.fn(()=>({insert}))}}));
 try{
   const service=require('../../services/stripeService');
   const result=await service.createPaymentIntent(OWNER,20,'USD',{user_id:OTHER,economy_flow:'moment_economy_v1',moment_id:'fixture'});
   expect(fakeCreate.mock.calls[0][0].metadata).toEqual({user_id:OWNER,economy_flow:'moment_economy_v1',moment_id:'fixture'});
   expect(insert).toHaveBeenCalledWith(expect.objectContaining({user_id:OWNER,metadata:{user_id:OWNER,economy_flow:'moment_economy_v1',moment_id:'fixture'}}));
   expect(result.paymentIntentId).toBe('pi_fixture');
 } finally {if(old===undefined)delete process.env.STRIPE_SECRET_KEY;else process.env.STRIPE_SECRET_KEY=old;}
});
