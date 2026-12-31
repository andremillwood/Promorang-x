const express = require('express');
const request = require('supertest');
const momentId='11111111-1111-4111-8111-111111111111';
const userId='22222222-2222-4222-8222-222222222222';
const otherId='44444444-4444-4444-8444-444444444444';
const path='/api/participation/moments/'+momentId+'/join';
const now='2026-12-31T10:00:00.000Z';
const participant=(extra={})=>({id:'33333333-3333-4333-8333-333333333333',moment_id:momentId,user_id:userId,status:'joined',checked_in_at:null,joined_at:now,...extra});
const unlock=(extra={})=>({id:'55555555-5555-4555-8555-555555555555',user_id:userId,object_type:'moment',object_id:momentId,access_type:'join',access_rule_id:null,keys_spent:0,status:'consumed',created_at:now,updated_at:now,...extra});
const debit=(extra={})=>({id:'66666666-6666-4666-8666-666666666666',user_id:userId,currency:'promokeys',source:'moment_join',transaction_type:'spend',reference_id:momentId,amount:-5,idempotency_key:'moment_join:spend:'+momentId+':promokeys',...extra});
const paid={moment_id:momentId,money_source:'entry',entry_fee_jmd:2000,reward_pool_jmd:0,funding_status:'pending'};
function fixture(options={}) {
  let row=options.row||null, access=options.unlock||null;
  const mut=[], reads=[];
  const moment={id:momentId,is_active:true,status:'active',content_origin:'stakeholder_created',title:'Synthetic Moment',...options.moment};
  const db={
    rpc:jest.fn(async(name,args)=>{
      if(name==='acquisition_action')return {data:Object.hasOwn(options,'offers')?options.offers:[],error:options.offerError||null};
      if(name==='calculate_access_key_cost')return {data:[{
        object_type:'moment',object_id:momentId,access_type:'join',allowed:true,rule_id:null,
        base_key_cost:0,raw_key_cost:0,final_key_cost:0,key_cost_multiplier:1,already_unlocked:!!access,...options.quote
      }],error:null};
      if(name==='record_access_unlock'){
        mut.push({op:'unlock',args});
        if(access){access={...access,updated_at:'2026-12-31T11:00:00.000Z'};return {data:access,error:null};}
        access=unlock(options.unlockOnWrite||{});return {data:access,error:null};
      }
      throw Error('Unexpected RPC '+name);
    }),
    from(table){
      let op='read', values;const filters={};
      const pass=v=>Object.entries(filters).every(([k,x])=>v?.[k]===x);
      const result=()=>{
        if(op==='insert'){
          mut.push({table,op,values});
          if(table==='moment_participants'){if(row)throw Error('duplicate');row=participant(values);return {data:row,error:null};}
          return {data:{id:'synthetic-insert'},error:null};
        }
        if(op==='delete'){
          mut.push({table,op,filters:{...filters}});
          if(options.raceLeave)row=participant({status:'checked_in',checked_in_at:'2026-12-31T11:00:00.000Z'});
          if(!pass(row))return {data:null,error:null};
          const old=row;row=null;return {data:{id:old.id},error:null};
        }
        reads.push({table,filters:{...filters}});
        if(table==='moments')return {data:moment,error:null};
        if(table==='moment_participants')return {data:pass(row)?row:null,error:null};
        if(table==='moment_economics')return {data:options.economy||null,error:options.economyError||null};
        if(table==='access_unlocks')return {data:pass(access)?access:null,error:null};
        if(table==='economy_transactions')return {data:options.ledger||[],error:options.ledgerError||null};
        if(table==='proof_requirements')return {data:[],error:null};
        return {data:null,error:null};
      };
      const b={select(){return b;},eq(k,v){filters[k]=v;return b;},is(k,v){filters[k]=v;return b;},
        limit(){return b;},order(){return b;},insert(v){op='insert';values=v;return b;},delete(){op='delete';return b;},
        maybeSingle:async()=>result(),single:async()=>result(),then:(resolve,reject)=>Promise.resolve().then(result).then(resolve,reject)};
      return b;
    }
  };
  const calls={
    pulse:{recalculateMomentPulse:jest.fn(async()=>({})),getPulseForMoment:jest.fn(async()=>({})),getParticipationEligibility:jest.fn(async()=>({can_join:true}))},
    share:{recordVerifiedAction:jest.fn()},attribution:{recordMissionJoin:jest.fn(async()=>null)},
    creator:{recordCreatorLedgerEntry:jest.fn()},economy:{recordEntryPayment:jest.fn(),getMomentEconomy:jest.fn()},
    wallet:{spendCurrency:jest.fn(),addCurrency:jest.fn()},
    pieces:{awardMomentJoin:jest.fn(async()=>[])},push:{trackPromoPushEvent:jest.fn(async()=>null)},
    memory:{},offers:{},growth:{recordEvent:jest.fn()},master:{},demand:{recordEvent:jest.fn()},
    experience:{},world:{},promoCard:{},crew:{},proof:{},impact:{processJoinImpact:jest.fn(),processGatheringActivationImpact:jest.fn()}
  };
  jest.resetModules();
  jest.doMock('../../lib/supabase',()=>({supabase:db}));
  jest.doMock('../../middleware/auth',()=>({requireAuth(req,res,next){
    if(req.headers.authorization!=='Bearer synthetic')return res.status(401).json({error:'Authentication required'});
    req.user={id:userId};return next();
  }}));
  const mocks={pulseService:'pulse',promoShareService:'share',missionAttributionService:'attribution',
    creatorEconomicsService:'creator',momentEconomyService:'economy',economyService:'wallet',
    pieceEarningService:'pieces',promoPushTrackingService:'push',memoryService:'memory',offerService:'offers',
    growthOperatingService:'growth',masterKeyService:'master',demandEventService:'demand',peopleExperienceService:'experience',
    worldLayer:'world',promoCardReturnService:'promoCard',worldCrewService:'crew',proofService:'proof',impactService:'impact'};
  for(const [name,key] of Object.entries(mocks))jest.doMock('../../services/'+name,()=>calls[key]);
  // Actual mounted route, actual core, actual accessRulesService. No real wallet.
  const app=express();app.use(express.json());app.use('/api/participation',require('../../api/participation'));
  const post=(body={})=>request(app).post(path).set('Authorization','Bearer synthetic').send(body);
  const leave=()=>request(app).delete(path).set('Authorization','Bearer synthetic');
  return {app,db,mut,reads,calls,post,leave,row:()=>row};
}
function noMoney(f){
  expect(f.calls.wallet.spendCurrency).not.toHaveBeenCalled();
  expect(f.calls.wallet.addCurrency).not.toHaveBeenCalled();
  expect(f.calls.economy.recordEntryPayment).not.toHaveBeenCalled();
}
function noBenefits(f){
  expect(f.calls.pieces.awardMomentJoin).not.toHaveBeenCalled();
  expect(f.calls.push.trackPromoPushEvent).not.toHaveBeenCalled();
  expect(f.calls.impact.processJoinImpact).not.toHaveBeenCalled();
  expect(f.calls.creator.recordCreatorLedgerEntry).not.toHaveBeenCalled();
}
const keyQuote={base_key_cost:5,raw_key_cost:5,final_key_cost:0,already_unlocked:true};
const paidUnlock=unlock({keys_spent:5});

test('genuine ordinary zero-cost join succeeds without storing supplied fake payment reference',async()=>{
  const f=fixture({offers:[{kind:'purchase',price_jmd:500}]});
  const r=await f.post({entry_payment_reference:'synthetic-untrusted',entry_amount_jmd:2000});
  expect(r.status).toBe(201);expect(r.body.participation.status).toBe('joined');
  expect(f.row().entry_paid_jmd).toBe(0);expect(f.row().entry_payment_reference).toBeNull();
  expect(f.calls.impact.processJoinImpact).toHaveBeenCalledTimes(1);
  expect(f.calls.pieces.awardMomentJoin).toHaveBeenCalledTimes(1);
  expect(f.mut.filter(x=>x.op==='unlock')).toHaveLength(1);noMoney(f);
});
test('authoritative active-rule zero multiplier remains free, not an inferred key payment',async()=>{
  const f=fixture({quote:{rule_id:'active-tier-rule',base_key_cost:10,raw_key_cost:10,final_key_cost:0,key_cost_multiplier:0}});
  const r=await f.post();expect(r.status).toBe(201);expect(f.row().entry_paid_jmd).toBe(0);noMoney(f);
});
test.each([
  {economy:paid},{moment:{paid_admission_jmd:2000}},
  {offers:[{kind:'paid',price_jmd:2000,unavailable:true}]},{offers:[{kind:'gate',price_jmd:0}]},
  {offers:[{kind:'ticket',price_jmd:0}]},{offers:[{kind:'rsvp',price_jmd:0}]},
  {offers:[{kind:'ticket',price_jmd:1000}]},{offers:[{kind:'unknown',price_jmd:0}]},
  {economy:{...paid,money_source:'host'}},{economy:{...paid,money_source:'hybrid',entry_fee_jmd:0,reward_pool_jmd:50}},
  {quote:{base_key_cost:5,raw_key_cost:5,final_key_cost:5,already_unlocked:false}},
  {quote:{base_key_cost:null,raw_key_cost:null,final_key_cost:null}},
  {moment:{metadata:{key_cost:'invalid'}}},
  {offers:null},{offerError:{message:'unavailable'}},{economyError:{message:'unavailable'}},
])('uncertain or separately administered admission cannot auto-join %#',async options=>{
  const f=fixture(options);const r=await f.post({entry_amount_jmd:2000,entry_payment_reference:'synthetic-reference'});
  expect(r.status).toBe(409);expect(r.body.code).toBe('MOMENT_ADMISSION_REVIEW_REQUIRED');
  expect(f.mut).toEqual([]);noMoney(f);noBenefits(f);
});
test.each([
  {ledger:[]},{ledger:[debit({user_id:otherId})]},{ledger:[debit({amount:-2})]},
  {ledger:[debit({idempotency_key:'unbound'})]},{ledger:[debit({source:'other-workflow'})]},
  {ledger:[debit(),debit({id:'duplicate'})]},{ledger:[debit(),debit({transaction_type:'earn',source:'access_unlock_refund',amount:5})]},
  {ledger:[debit(),debit({transaction_type:'refund',source:'refund',amount:5})]},
  {ledgerError:{message:'unavailable'}},
])('legacy nominal key unlock does not establish actual debit %#',async options=>{
  const f=fixture({unlock:paidUnlock,quote:keyQuote,...options});const r=await f.post();
  expect(r.status).toBe(409);expect(r.body.code).toBe('MOMENT_ADMISSION_REVIEW_REQUIRED');
  expect(f.mut).toEqual([]);noMoney(f);noBenefits(f);
});
test('existing consumed key admission with exact actor-bound unrefunded canonical debit can be reused',async()=>{
  const f=fixture({unlock:paidUnlock,quote:keyQuote,ledger:[debit()]});const r=await f.post();
  expect(r.status).toBe(201);expect(r.body.access.reusedVerifiedAdmission).toBe(true);
  expect(r.body.rejoined).toBe(true);expect(r.body.participation.entry_paid_jmd).toBe(0);
  expect(f.mut).toEqual([expect.objectContaining({table:'moment_participants',op:'insert'})]);
  expect(f.reads).toContainEqual({table:'economy_transactions',filters:{user_id:userId,currency:'promokeys',reference_id:momentId}});
  noMoney(f);noBenefits(f);
});
test('existing paid/key nominal RSVP cannot claim new admission; verified recorded attendance preserved',async()=>{
  let f=fixture({row:participant({entry_paid_jmd:2000,entry_payment_reference:'untrusted'}),economy:paid});
  let r=await f.post();expect(r.status).toBe(409);expect(f.mut).toEqual([]);noMoney(f);noBenefits(f);
  f=fixture({row:participant({status:'checked_in',checked_in_at:now}),economy:paid,quote:keyQuote});
  r=await f.post();expect(r.status).toBe(200);expect(r.body.already_joined).toBe(true);expect(f.mut).toEqual([]);noBenefits(f);
});
test('existing free guest RSVP remains recorded even if a complimentary action is listed',async()=>{
  const f=fixture({row:participant(),offers:[{kind:'ticket',price_jmd:0}]});
  const r=await f.post();expect(r.status).toBe(200);expect(r.body.already_joined).toBe(true);
  expect(f.mut).toEqual([]);noMoney(f);noBenefits(f);
});
test('valid free reservation can leave/rejoin; persistent unlock suppresses repeated join-side effects',async()=>{
  const f=fixture();expect((await f.post()).status).toBe(201);
  const leave=await f.leave();expect(leave.status).toBe(200);
  expect(f.row()).toBeNull();const next=await f.post();
  expect(next.status).toBe(201);expect(next.body.rejoined).toBe(true);
  expect(f.calls.impact.processJoinImpact).toHaveBeenCalledTimes(1);
  expect(f.calls.pieces.awardMomentJoin).toHaveBeenCalledTimes(1);
  expect(f.calls.push.trackPromoPushEvent).toHaveBeenCalledTimes(1);
  expect(f.mut.filter(x=>x.op==='unlock')).toHaveLength(1);noMoney(f);
});
test.each(['checked_in','completed'])('recorded %s cannot be deleted or reset through leave',async status=>{
  const f=fixture({row:participant({status,checked_in_at:now})});
  const r=await f.leave();expect(r.status).toBe(409);expect(r.body.code).toBe('ATTENDANCE_ALREADY_RECORDED');
  expect(f.mut).toEqual([]);expect(f.row().checked_in_at).toBe(now);noBenefits(f);
});
test('concurrent check-in wins a guarded leave; no row deletion',async()=>{
  const f=fixture({row:participant(),raceLeave:true});const r=await f.leave();
  expect(r.status).toBe(409);expect(r.body.code).toBe('PARTICIPATION_CHANGED');
  expect(f.row().status).toBe('checked_in');
  expect(f.mut[0].filters).toEqual({id:participant().id,moment_id:momentId,user_id:userId,status:'joined',checked_in_at:null});
});
test('cancelled rows no longer return already joined, imported authority unchanged',async()=>{
  let f=fixture({row:participant({status:'cancelled'})});let r=await f.post();
  expect(r.status).toBe(409);expect(r.body.code).toBe('PARTICIPATION_NOT_ELIGIBLE');expect(f.mut).toEqual([]);
  f=fixture({moment:{content_origin:'imported',ownership_status:'unclaimed',claim_status:'unclaimed'}});
  r=await f.post();expect(r.status).toBe(409);expect(r.body.code).toBe('EXTERNAL_MOMENT_NOT_AUTHORIZED');expect(f.mut).toEqual([]);
});
test('uncertain fresh unlock response suppresses optional effects rather than issuing again',async()=>{
  const f=fixture({unlockOnWrite:{updated_at:'2026-12-31T11:00:00.000Z'}});
  const r=await f.post();expect(r.status).toBe(201);expect(r.body.rejoined).toBe(true);
  noMoney(f);noBenefits(f);
});
