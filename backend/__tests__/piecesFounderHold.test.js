const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
const express=require('express');
let touches=0;const db=new Proxy({}, {get(){touches++;throw Error('Unexpected DB access')}});
function loader(db,env={NODE_ENV:'production'},stubs={}) {
 const cache={};
 function load(file){
  if(cache[file])return cache[file].exports;
  const module=cache[file]={exports:{}};
  const dir=path.dirname(file);
  vm.runInNewContext(fs.readFileSync(file,'utf8'),{module,exports:module.exports,require:(id)=>{
   if(id in stubs)return stubs[id];
   if(id==='express')return express;
   if(id==='crypto')return require('crypto');
   if(id.includes('middleware/auth'))return {requireAuth:(q,s,n)=>q.headers.authorization?(q.user={id:'owner'},n()):s.sendStatus(401),requireAdmin:(q,s,n)=>q.headers['x-admin']?n():s.sendStatus(403)};
   if(id.includes('lib/supabase'))return {supabase:db};
   if(id.startsWith('.') && /^(pieceAMMService|pieceMintingService|pieceDividendService|pieceTradingService|pieceGovernanceService|marketMakerService|gemsService|pieceEarningService|piecesReleaseHold)$/.test(path.basename(id)))return load(path.resolve(dir,id+'.js'));
   return {};
  },global:{},process:{env},console,Map,Date});
  return module.exports;
 }
 return load;
}
const load=loader(db);
const endpoints=[['post','/content/a/buy'],['post','/content/a/sell'],['post','/content/a/pool/create'],['post','/pools/1/add-liquidity'],['post','/pools/1/remove-liquidity'],['post','/pools/1/swap'],['patch','/admin/assets/content/a/approval'],['post','/admin/pools'],['post','/pools/1/trade/gems-to-pieces'],['post','/pools/1/trade/pieces-to-gems'],['post','/mint/ipo'],['post','/mint/airdrop'],['post','/dividends/claim'],['patch','/controls'],['post','/content/a/proposals'],['post','/proposals/1/vote']];
async function withApp(db,env,fn){
 const app=express();app.use(express.json());app.use('/api/pieces',loader(db,env)(root+'/backend/api/pieces.js'));
 const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
 try{await fn(async(method,p,body={},headers={authorization:'synthetic','x-admin':'yes'})=>fetch('http://127.0.0.1:'+server.address().port+'/api/pieces'+p,{method:method.toUpperCase(),headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)}));}
 finally{server.closeAllConnections();await new Promise(r=>server.close(r));}
}
test('real Express held routes, activation, auth, demo production failure',async()=>{
 await withApp(db,{NODE_ENV:'production'},async request=>{
  for(const [m,p] of endpoints){const r=await request(m,p);assert.equal(r.status,503,p);assert.equal((await r.json()).code,'PIECES_RELEASE_HOLD',p);}
  let r=await request('patch','/admin/pools/1/status',{status:'active'});assert.equal(r.status,503);assert.equal((await r.json()).code,'PIECES_RELEASE_HOLD');
  r=await request('patch','/admin/pools/1/status',{status:'paused'},{authorization:'synthetic'});assert.equal(r.status,403);
  r=await request('post','/content/a/buy',{},{});assert.equal(r.status,401);
  r=await request('patch','/admin/pools/1/status',{status:'invalid'});assert.equal(r.status,400);
  assert.equal(touches,0);
 });
 await withApp(null,{NODE_ENV:'production',USE_DEMO_CONTENT:'true'},async request=>{
  const r=await request('patch','/admin/pools/1/status',{status:'paused'});assert.equal(r.status,503);assert.equal((await r.json()).code,'PIECES_SOURCE_UNAVAILABLE');
 });
});
test('owner-bound cancellation and authorized pool pause/close only',async()=>{
 const ops=[];let state='active';
 const stub={rpc:async(name,args)=>{ops.push({name,args});return {error:args.p_listing==='not-owned'?new Error('Active listing not found'):null}},from(table){
  const q={select(){return q},eq(){return q},maybeSingle:async()=>({data:{id:'1',status:state,piece_type:'moment'}}),update(fields){ops.push({table,fields});state=fields.status;return q},insert(fields){ops.push({table,fields});return q},single:async()=>({data:{id:'1',status:state,piece_type:'moment'},error:null})};return q;
 }};
 await withApp(stub,{NODE_ENV:'production'},async request=>{
  let r=await request('delete','/listings/owned');assert.equal(r.status,200);assert.equal(ops[0].name,'cancel_piece_listing');assert.equal(ops[0].args.p_owner,'owner');
  r=await request('delete','/listings/not-owned');assert.equal(r.status,400);
  for(const status of ['paused','closed']){r=await request('patch','/admin/pools/1/status',{status});assert.equal(r.status,200);assert.equal((await r.json()).pool.status,status);}
  assert.equal(ops.filter(o=>o.table==='piece_liquidity_pools').length,2);
  for(const o of ops.filter(o=>o.table==='piece_liquidity_pools'))assert.deepEqual(Object.keys(o.fields).sort(),['status','updated_at']);
 });
});
const guarded={
 pieceAMM:['createPool','addLiquidity','removeLiquidity','swapCurrencyForPieces','swapPiecesForCurrency'],
 pieceMinting:['launchIPO','airdropPieces','mintRewardPieces','mintAdditional','processVestingUnlocks','createLockup'],
 pieceDividend:['recordRevenue','distributeDividends','claimDividends','runDailyDistribution','processDividendPayments'],
 pieceTrading:['executeMarketBuy','createSellListing','createBuyListing','cancelListing'],
 pieceGovernance:['createProposal','castVote','finalizeProposal','executeProposal','autoFinalizeProposals'],
 marketMaker:['seedInitialLiquidity','runMarketMakingCycle','managePoolLiquidity','handleLargeTrade','provideCounterLiquidity','togglePoolMonitoring'],
 gems:['tradeGemsForPieces','tradePiecesForGems']
};
for(const [svc,methods] of Object.entries(guarded)){
 const m=load(root+'/backend/services/'+svc+'Service.js');
 for(const name of methods)test('shared boundary '+svc+'.'+name,async()=>{await assert.rejects(m[name]({},true),e=>e.code==='PIECES_RELEASE_HOLD'&&e.status===503);assert.equal(touches,0)});
}
const earning=load(root+'/backend/services/pieceEarningService.js');
for(const name of ['recordEarning','awardMomentJoin','awardMomentCheckIn','awardContentProofVerified'])test('no issuance '+name,async()=>{const value=await earning[name]({userId:'user',assetId:'asset',momentId:'moment',contentId:'content',invitedByUserId:'friend',sourceContentId:'content',sourceType:'receipt',sourceId:'source',quantity:1});assert.equal(Array.isArray(value)?value.length:value,Array.isArray(value)?0:null);assert.equal(touches,0)});

test('actual commerce receipt path retains unrelated PromoShare and commercial attribution without Pieces issuance',async()=>{
 let update;
 const receiptDb={from(table){assert.equal(table,'commerce_receipts');return {update(fields){update=fields;return {eq:async(key,id)=>{assert.equal(key,'id');assert.equal(id,'synthetic-receipt');return {error:null}}}}}}};
 const receiptLoader=loader(receiptDb,{NODE_ENV:'production'},{
  './promoShareService':{awardTicket:async()=>({id:'synthetic-promoshare'})},
  './commercialAttributionService':{processCommerceReceipt:async()=>({recorded:true})}
 });
 const result=await receiptLoader(root+'/backend/services/commerceOutcomeService.js').processReceipt({id:'synthetic-receipt',user_id:'user',moment_id:'moment',content_id:'content',receipt_type:'purchase',status:'issued',amount:20});
 assert.equal(result.processed,true);
 assert.equal(result.outcomes.moment_piece,null);
 assert.equal(result.outcomes.content_piece,null);
 assert.equal(result.outcomes.commercial.recorded,true);
 assert.equal(update.attribution.commerce_outcomes.promoshare_ticket.awarded,true);
 assert.equal(update.attribution.commerce_outcomes.moment_piece.awarded,false);
 assert.equal(update.attribution.commerce_outcomes.content_piece.awarded,false);
});

test('issued or fulfilled reservations, claims and refunds do not produce purchase rewards',async()=>{
 let called=0;
 const receiptDb={from(){throw new Error('No outcome write on non-purchases');}};
 const receiptLoader=loader(receiptDb,{NODE_ENV:'production'},{
  './promoShareService':{awardTicket:async()=>{throw new Error('No purchase ticket');}},
  './commercialAttributionService':{processCommerceReceipt:async()=>{called++;return {processed:false,reason:'reconciliation_held'};}}
 });
 const {processReceipt}=receiptLoader(root+'/backend/services/commerceOutcomeService.js');
 for(const [receipt_type,status,amount] of [['reservation','issued',0],['reservation','fulfilled',0],['claim','fulfilled',0],['refund','refunded',20],['purchase','refunded',20],['purchase','issued',0]]){
   const result=await processReceipt({id:'synthetic-receipt',user_id:'user',receipt_type,status,amount,attribution:{campaign_id:'forged'}});
   assert.equal(result.processed,false);
   assert.equal(result.reason,'not_paid_purchase');
 }
 assert.equal(called,6);
});
