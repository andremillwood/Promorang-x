const express = require('express');
const request = require('supertest');
const mockFrom = jest.fn();
let mockAuthenticated = true;
jest.mock('../../services/merchantProductService',()=>({}));
jest.mock('../../services/merchantSalesService',()=>({}));
jest.mock('../../middleware/auth',()=>({requireAuth:(req,res,next)=>{
 if(!mockAuthenticated)return res.sendStatus(401);
 req.user={id:'merchant-a'};req.supabase={from:mockFrom};next();
}}));
const router=require('../../api/merchant');
const app=express();app.use('/merchant',router);
let calls;
function responses(map){
 mockFrom.mockImplementation(table=>{
  const record={table,filters:[]};calls.push(record);
  const chain={select:()=>chain,eq:(...args)=>{record.filters.push(args);return chain},order:()=>chain,limit:()=>chain,in:(...args)=>{record.filters.push(args);return chain},then(resolve,reject){const value=map[table];return (value instanceof Error?Promise.reject(value):Promise.resolve(value===undefined?{data:[],error:null}:value)).then(resolve,reject)}};
  return chain;
 });
}
beforeEach(()=>{mockFrom.mockReset();mockAuthenticated=true;calls=[];jest.spyOn(console,'warn').mockImplementation(()=>{});jest.spyOn(console,'error').mockImplementation(()=>{});});
afterEach(()=>jest.restoreAllMocks());
for(const [path,table,key] of [
 ['/commerce/direct-payment-methods','merchant_direct_payment_methods','methods'],
 ['/commerce/merchant-payment-orders','commerce_orders','orders']
]){
 test(path+' genuine empty results remain empty success',async()=>{responses({});const result=await request(app).get('/merchant'+path);expect(result.status).toBe(200);expect(result.body[key]).toEqual([]);expect(calls[0].filters).toContainEqual(['merchant_id','merchant-a']);});
 test(path+' database response error returns 503',async()=>{responses({[table]:{data:null,error:{message:'fixture failure'}}});const result=await request(app).get('/merchant'+path);expect(result.status).toBe(503);expect(result.body[key]).toBeUndefined();});
 test(path+' thrown error returns 503',async()=>{responses({[table]:new Error('fixture unavailable')});expect((await request(app).get('/merchant'+path)).status).toBe(503)});
 test(path+' malformed result returns 503',async()=>{responses({[table]:{data:{},error:null}});expect((await request(app).get('/merchant'+path)).status).toBe(503)});
}
test('live ops reports linked moment read failure',async()=>{responses({merchant_products:{data:[{id:'p',linked_moment_id:'m'}]},moments:{data:null,error:{message:'fixture failure'}}});expect((await request(app).get('/merchant/live-ops')).status).toBe(503)});
test('live ops genuine empty returns structured empty',async()=>{responses({});const r=await request(app).get('/merchant/live-ops');expect(r.status).toBe(200);expect(r.body).toMatchObject({listings:[],receipts:[],moments:[],live_moment_ids:[]});expect(calls.every(c=>c.filters.some(f=>f[0]==='merchant_id'&&f[1]==='merchant-a'))).toBe(true)});
test('live ops malformed receipts returns 503',async()=>{responses({commerce_receipts:{data:null,error:null}});expect((await request(app).get('/merchant/live-ops')).status).toBe(503)});
test('unauthenticated requests never reach the database',async()=>{mockAuthenticated=false;for(const path of ['/live-ops','/commerce/direct-payment-methods','/commerce/merchant-payment-orders'])expect((await request(app).get('/merchant'+path)).status).toBe(401);expect(mockFrom).not.toHaveBeenCalled()});
