const {processCommerceReceipt}=require('../../services/commercialAttributionService');
const {reservationMetadata}=require('../../services/commerceReceiptBoundary');
const id=n=>'10000000-0000-4000-8000-'+String(n).padStart(12,'0');
const R=id(1),U=id(2),M=id(3),P=id(4),S=id(5),MO=id(6),A=id(7),C=id(8),CH=id(9),PA=id(10),J=id(11);
function fixture() {
  const row={id:R,user_id:U,merchant_id:M,listing_id:P,sale_id:S,moment_id:MO,receipt_type:'purchase',status:'issued',amount:20,currency:'USD',occurred_at:'2026-12-30T17:00:00Z',proposal_id:null,promopush_campaign_id:null,promopush_channel_id:null};
  const tables={
    commerce_receipts:row,
    merchant_products:{id:P,merchant_id:M,linked_moment_id:MO},
    commerce_orders:{id:S,buyer_id:U,merchant_id:M,payment_status:'paid',total_amount:20,currency:'USD'},
    commerce_order_items:[{product_id:P}],
    product_sales:{id:S,product_id:P,user_id:U,merchant_id:M,sale_type:'reservation',amount_paid:0,points_paid:0,status:'pending'},
    moment_participants:{id:PA,user_id:U,moment_id:MO,status:'joined'},
    promopush_events:[{id:J,user_id:U,moment_id:MO,campaign_id:C,channel_id:CH,event_type:'join',created_at:'2026-12-30T16:00:00Z',metadata:{source:'server_participation',participant_id:PA}}],
    promopush_campaigns:{id:C,proposal_id:A,host_id:M,linked_moment_id:MO,start_time:'2026-12-30T15:00:00Z',end_time:'2026-12-31T15:00:00Z'},
    promopush_channels:{id:CH,campaign_id:C,owner_user_id:id(12)},
    proposals:{id:A,planner_id:M,target_moment_id:MO},
  };
  const calls=[];
  const db={from(table){
    calls.push(table);
    if(!(table in tables))throw new Error('Unexpected read '+table);
    const response=()=>({data:tables[table],error:null});
    const q={select:()=>q,eq:()=>q,contains:()=>q,limit:()=>q,maybeSingle:async()=>response(),then:(resolve,reject)=>Promise.resolve(response()).then(resolve,reject)};
    for(const op of ['update','insert','upsert','delete'])q[op]=()=>{throw new Error('Receipt boundary must never write');};
    return q;
  }};
  return {db,tables,row,calls};
}
test('canonical paid single-listing purchase may be verified, but never creates allocation or grants access',async()=>{
 const {db,calls}=fixture();
 expect(await processCommerceReceipt({id:R,proposal_id:id(99),attribution:{campaign_id:id(98),source_receipt_id:id(97)}},{db})).toEqual({processed:false,reason:'commercial_allocation_reconciliation_held',proposalId:A,promoPushCampaignId:C,promoPushChannelId:CH});
 expect(calls).toContain('proposals');
});
test('canonical unpaid reservation remains a nonfinancial relationship',async()=>{
 const {db,row}=fixture();Object.assign(row,{receipt_type:'reservation',amount:0});
 expect(await processCommerceReceipt({id:R},{db})).toMatchObject({processed:false,reason:'commercial_allocation_reconciliation_held',proposalId:A});
});
test.each([
 ['merchant_products','merchant_id',id(90)],['merchant_products','linked_moment_id',id(90)],
 ['commerce_orders','buyer_id',id(90)],['commerce_orders','merchant_id',id(90)],['commerce_orders','total_amount',99],['commerce_orders','currency','GBP'],['commerce_orders','payment_status','requires_payment'],
 ['commerce_receipts','moment_id',null],['commerce_receipts','proposal_id',id(90)],['commerce_receipts','promopush_channel_id',id(90)],
 ['commerce_receipts','status','cancelled'],['commerce_receipts','receipt_type','claim'],['moment_participants','status','cancelled'],
 ['promopush_campaigns','host_id',id(90)],['promopush_campaigns','linked_moment_id',id(90)],['promopush_campaigns','end_time','2026-12-30T15:30:00Z'],
 ['promopush_channels','campaign_id',id(90)],['promopush_channels','owner_user_id',U],['proposals','planner_id',id(90)],['proposals','target_moment_id',id(90)],
])('fails closed for mismatched canonical %s.%s',async(table,key,value)=>{
 const {db,tables}=fixture();tables[table][key]=value;
 expect(await processCommerceReceipt({id:R,attribution:{proposal_id:A,promopush_channel_id:CH}},{db})).toEqual({processed:false,reason:'no_verified_activation'});
});
test.each(['late','duplicate','missing','forged'])('rejects %s participation marker',async(kind)=>{
 const {db,tables}=fixture();const joins=tables.promopush_events;
 if(kind==='late')joins[0].created_at='2026-12-30T18:00:00Z';
 if(kind==='duplicate')joins.push({...joins[0]});
 if(kind==='missing')joins.length=0;
 if(kind==='forged')joins[0].metadata={source:'public'};
 expect(await processCommerceReceipt({id:R},{db})).toEqual({processed:false,reason:'no_verified_activation'});
});
test('mixed cart cannot attribute total to first listing',async()=>{
 const {db,tables}=fixture();tables.commerce_order_items.push({product_id:id(90)});
 expect(await processCommerceReceipt({id:R},{db})).toEqual({processed:false,reason:'no_verified_activation'});
});
test.each([{receipt_type:'refund'},{status:'refunded'}])('refund/reversal is held independent of raw source identifier',async(change)=>{
 const {db,row,calls}=fixture();Object.assign(row,change);
 expect(await processCommerceReceipt({id:R,attribution:{source_receipt_id:id(99)}},{db})).toEqual({processed:false,reason:'refund_reconciliation_held'});
 expect(calls).toEqual(['commerce_receipts']);
});
test('unrecognized metadata is discarded including invalid source',()=>{
 expect(reservationMetadata({source:'anything-private',proposal_id:A})).toEqual({source:'merchant_reservation'});
});
