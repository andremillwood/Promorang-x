const express = require('express');
const request = require('supertest');
const merchant = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const mockPublic = jest.fn();
jest.mock('../../lib/publicSupabase', () => ({ getPublicSupabaseClient: () => mockPublic() }));
jest.mock('../../middleware/auth', () => ({ requireAuth: (req,res,next) => res.sendStatus(401) }));
const app = express(); app.use('/api/commerce', require('../../api/commerce'));
const valid = { id:'approved',title:'Published offer',terms:'Eligible terms',owner_user_id:merchant,status:'active',reward_type:'coupon',starts_at:'2026-01-01T00:00:00Z',ends_at:null,quantity_total:10,quantity_reserved:1,quantity_redeemed:1,value_amount:5,value_currency:'USD',metadata:{checkout_discount:{kind:'fixed',category:'food',minimum_spend:10,private_hint:'should not leak'},other_private_metadata:'should not leak'},offer_distributions:[{channel:'direct',is_active:true}] };
function mockDb(rows,error=null){
 const chain={select:jest.fn(),eq:jest.fn(),lte:jest.fn(),limit:jest.fn()};
 for(const k of ['select','eq','lte']) chain[k].mockReturnValue(chain);
 chain.limit.mockResolvedValue({data:rows,error});
 return {from:jest.fn(()=>chain),chain};
}
beforeEach(()=>{mockPublic.mockReset();global.supabase={from:jest.fn(()=>{throw Error('unexpected global service client access')})};});
afterEach(()=>{delete global.supabase;});
test('public route uses anon client, exact active direct scope, and whitelists checkout fields',async()=>{
 const db=mockDb([valid,{...valid,id:'other',owner_user_id:other},{...valid,id:'draft',status:'draft'},{...valid,id:'expired',ends_at:'2000-01-01'},{...valid,id:'future',starts_at:'2999-01-01'},{...valid,id:'full',quantity_total:2},{...valid,id:'wrong',offer_distributions:[{channel:'private',is_active:true}]},{...valid,id:'inactive',offer_distributions:[{channel:'direct',is_active:false}]},{...valid,id:'invalid',value_amount:-1},{...valid,id:'incorrect reward type',reward_type:'product'},{...valid,id:'wrong currency',value_currency:'JMD'}]);mockPublic.mockReturnValue(db);
 const res=await request(app).get('/api/commerce/store-benefits/'+merchant);
 expect(res.status).toBe(200);expect(res.body).toEqual({benefits:[{id:'approved',title:'Published offer',terms:'Eligible terms',value_amount:5,value_currency:'USD',checkout_discount:{kind:'fixed',category:'food',minimum_spend:10}}]});
 expect(db.chain.eq.mock.calls).toEqual([['owner_user_id',merchant],['status','active'],['offer_distributions.channel','direct'],['offer_distributions.is_active',true]]);
 expect(db.chain.lte.mock.calls[0][0]).toBe('starts_at');expect(db.chain.limit).toHaveBeenCalledWith(50);expect(global.supabase.from).not.toHaveBeenCalled();
});
test('genuine empty data returns empty public offers',async()=>{mockPublic.mockReturnValue(mockDb([]));const r=await request(app).get('/api/commerce/store-benefits/'+merchant);expect(r.status).toBe(200);expect(r.body).toEqual({benefits:[]});});
test.each([[null],[mockDb(null,{message:'private database diagnostic'})],[mockDb({})]])('unavailable or malformed data returns safe unavailable without service fallback',async(db)=>{mockPublic.mockReturnValue(db);const r=await request(app).get('/api/commerce/store-benefits/'+merchant);expect(r.status).toBe(503);expect(r.body).toEqual({error:'Store benefits are temporarily unavailable'});expect(global.supabase.from).not.toHaveBeenCalled();});
test('rejects invalid merchant identifiers before querying',async()=>{const r=await request(app).get('/api/commerce/store-benefits/not-a-uuid');expect(r.status).toBe(400);expect(mockPublic).not.toHaveBeenCalled();});
test('does not alter authenticated cart route authorization',async()=>{const r=await request(app).get('/api/commerce/cart-benefits/'+merchant);expect(r.status).toBe(401);expect(mockPublic).not.toHaveBeenCalled();});
