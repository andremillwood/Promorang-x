const express = require('express');
const request = require('supertest');
const ID = '10000000-0000-4000-8000-000000000001';
const ORDER = '20000000-0000-4000-8000-000000000001';
const RECEIPT = '30000000-0000-4000-8000-000000000001';
const mockFrom = jest.fn(), mockRpc = jest.fn(), mockProvider = jest.fn(), mockCommercial = jest.fn();
let mockActor = 'admin', mockWrites = [], mockOrderStatus = 'paid', mockReceiptExists = true;
jest.mock('../../lib/supabase', () => ({supabase:{from:mockFrom,rpc:mockRpc},admin:null}));
jest.mock('../../middleware/auth', () => ({
    requireAuth:(req,res,next)=>{if(!mockActor)return res.sendStatus(401);req.user={id:ID,roles:[mockActor]};req.supabase={from:mockFrom,rpc:mockRpc};next();},
    requireAdmin:(req,res,next)=>mockActor==='admin'?next():res.sendStatus(403),
    requirePlatformAdmin:(req,res,next)=>mockActor==='admin'?next():res.sendStatus(403),
    requireMasterAdmin:(req,res,next)=>mockActor==='admin'?next():res.sendStatus(403),
}));
jest.mock('../../services/stripeService',()=>({createRefund:mockProvider,createPayout:mockProvider,reverseTransfer:mockProvider,isStripeConfigured:mockProvider}));
jest.mock('../../services/economyService',()=>({}));
jest.mock('../../services/revenueService',()=>({}));
jest.mock('../../services/commercialAttributionService',()=>({processCommerceReceipt:mockCommercial}));
jest.mock('../../services/merchantProductService',()=>({}));
jest.mock('../../services/merchantSalesService',()=>({}));
jest.mock('../../services/resendService',()=>({sendSupportTicketResponseEmail:jest.fn()}));
jest.mock('../../services/simpleKYCService',()=>({}));
jest.mock('../../services/experienceAutomationService',()=>({}));
jest.mock('../../api/mockStore',()=>({getUserProfile:jest.fn()}));
const settlements = require('../../services/merchantSettlementService');
const marketplace = require('../../services/marketplaceService');
const app=express();
app.use(express.json());
app.use('/admin',require('../../api/admin'));
app.use('/merchant',require('../../api/merchant'));

const RECEIPT_ROW = {id:RECEIPT,merchant_id:ID,sale_id:ORDER,receipt_type:'purchase',status:'issued',amount:100,currency:'JMD',attribution:{commerce_order_id:ORDER,stripe_payment_intent_id:'pi_synthetic'}};
function query(table) {
    let mutation=null;
    const q={};
    for (const key of ['select','eq','in','order','limit']) q[key]=()=>q;
    for (const key of ['update','insert','upsert','delete']) q[key]=(value)=>{mutation={table,key,value};mockWrites.push(mutation);return q;};
    function result(){
        if(table==='commerce_receipts')return {data:mockReceiptExists?{...RECEIPT_ROW,...(mutation?.value||{})}:null,error:mockReceiptExists?null:{message:'missing'}};
        if(table==='commerce_orders')return {data:{id:ORDER,merchant_id:ID,payment_status:mockOrderStatus,fulfillment_status:'unfulfilled'},error:null};
        if(table==='support_tickets')return {data:{id:ID,user_id:ID,receipt_id:RECEIPT,status:'open'},error:null};
        if(table==='product_sales')return {data:null,error:null};
        throw new Error('Unexpected table '+table);
    }
    q.single=q.maybeSingle=async()=>result();
    q.then=(resolve,reject)=>Promise.resolve(result()).then(resolve,reject);
    return q;
}
beforeEach(()=>{
    mockActor='admin';mockWrites=[];mockOrderStatus='paid';mockReceiptExists=true;
    mockFrom.mockImplementation(query);
    mockProvider.mockImplementation(()=>{throw new Error('A real provider must never be called');});
});
function noFinancialAction(){expect(mockProvider).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();expect(mockCommercial).not.toHaveBeenCalled();expect(mockWrites.every(w=>w.table!=='merchant_settlement_ledger')).toBe(true);}

test('scheduled payout explicitly reports held, not successful empty queue',async()=>{
    expect(await settlements.processDueSettlements()).toEqual({success:false,status:'held',code:settlements.SETTLEMENT_HOLD,processed:0,paid:0});
    expect(mockFrom).not.toHaveBeenCalled();noFinancialAction();
});
test('fulfillment cannot move funds into a pending payout queue',async()=>{
    expect(await settlements.releaseOrderSettlement(ORDER)).toEqual({success:false,status:'held',code:settlements.SETTLEMENT_HOLD});
    expect(mockFrom).not.toHaveBeenCalled();noFinancialAction();
});
test.each([null,10,20,100,200])('cumulative reversal %p holds before ledger/provider',async(amount)=>{
    await expect(settlements.reverseOrderSettlement(ORDER,amount)).rejects.toMatchObject({code:settlements.REFUND_HOLD});
    expect(mockFrom).not.toHaveBeenCalled();noFinancialAction();
});
test.each([undefined,0,10,100])('marketplace receipt refund %p holds before any read/write/provider',async(amount)=>{
    await expect(marketplace.refundCommerceReceipt({receiptId:RECEIPT,actorId:ID,amount})).rejects.toMatchObject({code:settlements.REFUND_HOLD});
    expect(mockFrom).not.toHaveBeenCalled();expect(mockWrites).toEqual([]);noFinancialAction();
});
test('admin refund status returns a precise 503 without marking receipt refunded',async()=>{
    const res=await request(app).patch('/admin/commerce/receipts/'+RECEIPT+'/status').send({status:'refunded',reason:'Synthetic request'});
    expect(res.status).toBe(503);expect(res.body).toMatchObject({success:false,code:settlements.REFUND_HOLD});
    expect(mockWrites).toEqual([]);noFinancialAction();
});
test('support refund does not resolve a case or notify a customer',async()=>{
    const res=await request(app).post('/admin/support/'+ID+'/resolve-commerce').send({remedy:'refund',notes:'Synthetic request'});
    expect(res.status).toBe(503);expect(res.body).toMatchObject({success:false,code:settlements.REFUND_HOLD});
    expect(mockWrites).toEqual([]);noFinancialAction();
});
test('merchant cannot directly mark refunded without money movement',async()=>{
    mockActor='merchant';
    const res=await request(app).patch('/merchant/receipts/'+RECEIPT+'/status').send({status:'refunded'});
    expect(res.status).toBe(503);expect(res.body.code).toBe(settlements.REFUND_HOLD);
    expect(mockFrom).not.toHaveBeenCalled();expect(mockWrites).toEqual([]);noFinancialAction();
});
test('merchant recorded delivery remains distinct from held settlement',async()=>{
    mockActor='merchant';
    const res=await request(app).patch('/merchant/receipts/'+RECEIPT+'/status').send({status:'fulfilled'});
    expect(res.status).toBe(200);expect(res.body.receipt.status).toBe('fulfilled');
    expect(res.body.settlement).toEqual({success:false,status:'held',code:settlements.SETTLEMENT_HOLD});
    expect(mockWrites.map(w=>w.table)).toEqual(['commerce_receipts','commerce_orders','product_sales']);
    noFinancialAction();
});
test('unpaid fulfillment remains denied',async()=>{
    mockActor='merchant';mockOrderStatus='processing';
    const res=await request(app).patch('/merchant/receipts/'+RECEIPT+'/status').send({status:'fulfilled'});
    expect(res.status).toBe(409);expect(mockWrites).toEqual([]);noFinancialAction();
});
test('merchant refund unauthenticated remains 401; nonadmin admin refund 403',async()=>{
    mockActor=null;
    expect((await request(app).patch('/merchant/receipts/'+RECEIPT+'/status').send({status:'refunded'})).status).toBe(401);
    mockActor='merchant';
    expect((await request(app).patch('/admin/commerce/receipts/'+RECEIPT+'/status').send({status:'refunded',reason:'Synthetic'})).status).toBe(403);
    expect(mockFrom).not.toHaveBeenCalled();noFinancialAction();
});
