const express=require('express'),request=require('supertest');
const mockFrom=jest.fn(),mockRpc=jest.fn(),actor='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',id='33333333-3333-4333-8333-333333333333';
jest.mock('../../lib/supabase',()=>({supabase:{from:(...a)=>mockFrom(...a),rpc:(...a)=>mockRpc(...a)}}));
jest.mock('../../middleware/auth',()=>({
 requireAuth:(req,res,next)=>{if(req.headers.authorization!=='Bearer synthetic')return res.sendStatus(401);req.user={id:'11111111-1111-4111-8111-111111111111'};next();},
 requireAdmin:(_req,_res,next)=>next()
}));
const service=require('../../services/featuredMarketplaceService');
const app=express();app.use(express.json());app.use(require('../../api/featured-marketplace'));
let calls,data;
beforeEach(()=>{
 jest.clearAllMocks();calls=[];data={id,user_id:actor,status:'active',payment_transaction_id:'synthetic-private',total_amount:100};
 mockFrom.mockImplementation(table=>{
  const info={table,filters:[],projection:null};calls.push(info);
  const q={select:fields=>{info.projection=fields;return q},eq:(...args)=>{info.filters.push(args);return q},order:()=>q,limit:()=>q,
   maybeSingle:async()=>({data,error:null}),then:(resolve,reject)=>Promise.resolve({data:[data],error:null}).then(resolve,reject)};
  return q;
 });
});
test.each(['createBooking','checkAvailability','getActivePlacements','recordImpression','recordClick','getRevenueStats','activateBooking','createCheckoutSession','handlePaymentSuccess'])('legacy %s fails closed before database, provider or analytics',async name=>{
 await expect(service[name]('fixture')).rejects.toMatchObject({status:503,code:'FEATURED_PLACEMENT_HELD'});
 expect(mockFrom).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();
});
test.each([['get','/placement-types'],['get','/pricing/homepage_hero'],['get','/availability/homepage_hero'],['get','/active'],['post','/book'],['post','/'+id+'/checkout'],['post','/'+id+'/activate'],['post','/'+id+'/record-impression'],['post','/'+id+'/record-click'],['get','/revenue-stats']])('%s %s held without storage',async(method,path)=>{
 const r=await request(app)[method](path).set('Authorization','Bearer synthetic');
 expect(r.status).toBe(503);expect(r.body.code).toBe('FEATURED_PLACEMENT_HELD');expect(mockFrom).not.toHaveBeenCalled();
});
test('protected booking and payment reads reject guest',async()=>{
 expect((await request(app).get('/my-bookings')).status).toBe(401);
 expect((await request(app).get('/'+id+'/payment-status')).status).toBe(401);
 expect(mockFrom).not.toHaveBeenCalled();
});
test('owner history only scoped thin projection; no false payment proof/raw references',async()=>{
 const r=await request(app).get('/my-bookings?status=active').set('Authorization','Bearer synthetic');
 expect(r.status).toBe(200);expect(r.headers['cache-control']).toBe('private, no-store');
 expect(calls[0].filters).toContainEqual(['user_id',actor]);expect(calls[0].projection).not.toContain('*');
 expect(r.body.bookings).toEqual([{id,status:'active'}]);expect(r.body.paymentVerification).toBe('unavailable');
 data={...data,user_id:other};expect((await request(app).get('/my-bookings').set('Authorization','Bearer synthetic')).body.bookings).toEqual([]);
});
test('payment status requires exact actor and booking, legacy active is not paid',async()=>{
 const r=await request(app).get('/'+id+'/payment-status').set('Authorization','Bearer synthetic');
 expect(r.status).toBe(200);expect(r.body).toEqual({success:true,status:'active',isPaid:null,paymentVerification:'unavailable'});
 expect(calls[0].filters).toEqual([['id',id],['user_id',actor]]);
 data={...data,user_id:other};expect((await request(app).get('/'+id+'/payment-status').set('Authorization','Bearer synthetic')).status).toBe(404);
});
test('invalid or unavailable history never masquerades as empty',async()=>{
 expect((await request(app).get('/my-bookings?status=unknown').set('Authorization','Bearer synthetic')).status).toBe(400);
 expect(mockFrom).not.toHaveBeenCalled();mockFrom.mockImplementation(()=>{throw Error('fixture outage')});
 const r=await request(app).get('/my-bookings').set('Authorization','Bearer synthetic');expect(r.status).toBe(503);expect(r.body).not.toHaveProperty('bookings');
});
