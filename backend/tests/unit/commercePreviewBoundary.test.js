const express = require('express');
const request = require('supertest');
const ALIASES = ['devon-house-tasting-passport','devon-house-passport','fat-wednesday-vip-pack','fat-wednesday-pack','blue-mountain-coffee-flight','blue-mountain-flight','downtown-artwalk-reggae-pass','artwalk-reggae-pass'];
const ID = '10000000-0000-4000-8000-000000000099';
const BUYER = '10000000-0000-4000-8000-000000000001';
const MERCHANT = '10000000-0000-4000-8000-000000000002';
function fixtures(product) {
  const writes = [];
  const from = jest.fn((table) => {
    const result = {
      eq: jest.fn(() => result),
      select: jest.fn(() => result),
      single: jest.fn(async () => table === 'merchant_products'
        ? {data: product, error: product ? null : {message: 'Product unavailable'}}
        : {data: {id:'synthetic-sale', redemption_code:'SYNTHETIC'}, error: null}),
      maybeSingle: jest.fn(async () => ({data: null, error:null})),
      insert: jest.fn(value => {writes.push({table,value}); return result;}),
    };
    return result;
  });
  const db = {from, rpc: jest.fn(async () => ({data:null,error:new Error('Product unavailable')}))};
  const stripe = {isStripeConfigured:jest.fn(()=>true), createConnectedCheckoutSession:jest.fn(), createPaymentIntent:jest.fn()};
  jest.resetModules();
  jest.doMock('../../lib/supabase', () => ({supabase:db}));
  jest.doMock('../../middleware/auth', () => ({requireAuth:(req,res,next)=> { req.user={id:BUYER}; req.supabase=db; next(); }}));
  jest.doMock('../../utils/codeGenerator', () => ({generateUniqueCode:jest.fn(async()=> 'SYNTHETIC')}));
  jest.doMock('../../services/economyService', () => ({}));
  jest.doMock('../../services/revenueService', () => ({}));
  jest.doMock('../../services/stripeService', () => stripe);
  const app=express(); app.use(express.json());
  app.use('/api/merchant', require('../../api/merchant'));
  app.use('/api/stripe', require('../../api/stripe'));
  app.use('/api/commerce', require('../../api/commerce'));
  return {app,db,writes,stripe};
}
beforeEach(()=>jest.spyOn(console,'error').mockImplementation(()=>{}));
afterEach(()=>jest.restoreAllMocks());
test.each(ALIASES)('illustrative alias %s cannot reach a sale, receipt, or Stripe checkout',async id=>{
  const {app,db,writes,stripe}=fixtures(null);
  for (const [path,body] of [
    ['/api/merchant/sales',{product_id:id,sale_type:'reservation'}],
    ['/api/stripe/commerce/checkout',{product_id:id,quantity:1}],
    ['/api/stripe/commerce/checkout',{items:[{product_id:id,quantity:1}]}],
    ['/api/commerce/merchant-payment-orders',{product_id:id,quantity:1,payment_method_id:ID}],
    ['/api/commerce/gem-orders',{product_id:id,quantity:1}],
  ]) {
    const res=await request(app).post(path).send(body);
    expect(res.status).toBe(400);
  }
  expect(writes).toEqual([]);
  expect(stripe.createConnectedCheckoutSession).not.toHaveBeenCalled();
  expect(stripe.createPaymentIntent).not.toHaveBeenCalled();
  expect(db.rpc.mock.calls.map(a=>a[0])).toEqual(['reserve_commerce_order']);
});
test.each([[false,8],[true,0]])('unavailable product (active=%s, stock=%s) cannot issue an unpaid reservation',async(active,stock)=>{
  const {app,writes}=fixtures({id:ID,merchant_id:MERCHANT,is_active:active,inventory_count:stock});
  expect((await request(app).post('/api/merchant/sales').send({product_id:ID,sale_type:'reservation'})).status).toBe(400);
  expect(writes).toEqual([]);
});
test.each([{amount_paid:50},{points_paid:1},{amount_paid:-1},{amount_paid:'0'},{points_paid:null}])('rejects unverified payment values on unpaid route: %j',async payment=>{
  const {app,db,writes}=fixtures({id:ID,merchant_id:MERCHANT,is_active:true,inventory_count:8});
  const res=await request(app).post('/api/merchant/sales').send({product_id:ID,sale_type:'reservation',...payment});
  expect(res.status).toBe(422);
  expect(writes).toEqual([]);
  expect(db.from).not.toHaveBeenCalled();
});
test('active stock permits an explicitly unpaid reservation with canonical owner',async()=>{
  const {app,writes}=fixtures({id:ID,merchant_id:MERCHANT,is_active:true,inventory_count:8,currency:'USD'});
  const res=await request(app).post('/api/merchant/sales').send({product_id:ID,sale_type:'reservation',amount_paid:0,points_paid:0});
  expect(res.status).toBe(201);
  expect(writes.map(x=>x.table)).toEqual(['product_sales','commerce_receipts']);
  expect(writes[0].value).toMatchObject({product_id:ID,user_id:BUYER,merchant_id:MERCHANT,sale_type:'reservation',amount_paid:0,points_paid:0,status:'pending'});
  expect(writes[1].value).toMatchObject({amount:0,receipt_type:'reservation',merchant_id:MERCHANT,user_id:BUYER});
});

test('buyer metadata cannot choose receipt authority, outcome flags, or a different Moment',async()=>{
  const linked='10000000-0000-4000-8000-000000000055';
  const {app,writes}=fixtures({id:ID,merchant_id:MERCHANT,is_active:true,inventory_count:8,currency:'USD',linked_moment_id:linked});
  const res=await request(app).post('/api/merchant/sales').send({product_id:ID,sale_type:'reservation',
    metadata:{source:'mobile_product',proposal_id:ID,promopush_channel_id:ID,campaign_id:ID,source_receipt_id:ID,
      moment_id:ID,outcomes_processed_at:'forged',proof_verified:true,commerce_outcomes:{earned:true}}});
  expect(res.status).toBe(201);
  expect(writes[0].value.metadata).toEqual({source:'mobile_product'});
  expect(writes[1].value).toMatchObject({moment_id:linked,attribution:{source:'mobile_product'}});
  expect(writes[1].value.attribution).toEqual({source:'mobile_product'});
});
