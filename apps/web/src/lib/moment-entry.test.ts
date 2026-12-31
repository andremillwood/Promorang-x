import {describe,expect,it} from "vitest";
import {readEntryStatus,readMomentEconomy,readMomentOffers,resolveMomentEntry,waitingSources,failedSources,type EntrySources} from "./moment-entry";
const moment="11111111-2222-4333-8444-555555555555",actor="22222222-2222-4222-8222-222222222222",offer="33333333-3333-4333-8333-333333333333";
const quote={object_type:"moment",object_id:moment,access_type:"join",allowed:true,already_unlocked:false,final_key_cost:0};
const readStatus=(q:any=quote)=>readEntryStatus({success:true,joined:false,participation:null,access_quote:q},moment,actor);
const base=():EntrySources=>({status:{state:"ready",data:readStatus()},offers:{state:"ready",data:[]},economy:{state:"ready",data:readMomentEconomy({success:true,economics:null,moves:[]},moment)}});
const item={id:offer,title:"Test option",kind:"ticket",price_jmd:null,unavailable:false,ends:"2035-01-01T00:00:00Z"};
const paid={moment_id:moment,money_source:"entry",entry_fee_jmd:1500,reward_pool_jmd:0,total_funded_jmd:0,funding_status:"pending",payout_status:"pending"};
const at=Date.parse("2030-01-01T00:00:00Z");
describe("source-backed Moment entry",()=>{
 it("does not infer entry from absent or malformed status",()=>{
   expect(resolveMomentEntry(waitingSources(),true)).toEqual({kind:"checking"});
   expect(resolveMomentEntry(failedSources(),true)).toEqual({kind:"retry"});
   const s=base();s.status={state:"ready",data:readStatus(null)};expect(resolveMomentEntry(s,true).kind).toBe("retry");
   s.status={state:"ready",data:readStatus({...quote,object_id:offer})};expect(resolveMomentEntry(s,true).kind).toBe("retry");
 });
 it("requires explicit known-empty offers and verified economy before legacy RSVP",()=>{
   const s=base();expect(resolveMomentEntry(s,true)).toEqual({kind:"reserve",keys:0});
   s.offers={state:"error"};expect(resolveMomentEntry(s,true).kind).toBe("retry");
   s.offers={state:"ready",data:[]};s.economy={state:"error"};expect(resolveMomentEntry(s,true).kind).toBe("retry");
 });
 it("prioritizes configured canonical options, never falls back when they are closed",()=>{
   const s=base();s.economy={state:"ready",data:readMomentEconomy({success:true,economics:paid,moves:[]},moment)};
   expect(resolveMomentEntry(s,true).kind).toBe("held");
   s.offers={state:"ready",data:readMomentOffers([item])};
   expect(resolveMomentEntry(s,true,at).kind).toBe("offers");
   s.offers={state:"ready",data:readMomentOffers([{...item,unavailable:true}])};
   expect(resolveMomentEntry(s,true,at).kind).toBe("closed");
   s.offers={state:"ready",data:readMomentOffers([item])};
   expect(resolveMomentEntry(s,true,Date.parse("2036-01-01")).kind).toBe("closed");
 });
 it("keeps zero fee distinct from positive Keys and does not claim blocked eligibility",()=>{
   const s=base();s.status={state:"ready",data:readStatus({...quote,final_key_cost:4})};
   expect(resolveMomentEntry(s,true)).toEqual({kind:"reserve",keys:4});
   s.status={state:"ready",data:readStatus({...quote,final_key_cost:4,already_unlocked:true,allowed:false,denial_reason:"capacity_full"})};
   expect(resolveMomentEntry(s,true).kind).toBe("full");
   expect(resolveMomentEntry(s,false).kind).toBe("inactive");
 });
 it("holds funded-benefit state and malformed data",()=>{
   const s=base();s.economy={state:"ready",data:readMomentEconomy({success:true,economics:{...paid,money_source:"host",entry_fee_jmd:null,reward_pool_jmd:500},moves:[]},moment)};
   expect(resolveMomentEntry(s,true).kind).toBe("blocked");
   s.economy={state:"ready",data:readMomentEconomy({success:true,economics:{...paid,money_source:"host"},moves:[]},moment)};
   expect(resolveMomentEntry(s,true).kind).toBe("retry");
   expect(()=>readMomentOffers(null)).toThrow();
   expect(()=>readMomentOffers([{...item,kind:"paid",price_jmd:null}])).toThrow();
   expect(()=>readMomentOffers([item,item])).toThrow();
   expect(()=>readMomentEconomy({success:true,economics:{...paid,moment_id:offer},moves:[]},moment)).toThrow();
 });
 it("does not expose a joined state from another actor; verified joined survives quote failure",()=>{
   const payload={success:true,joined:true,participation:{moment_id:moment,user_id:actor},access_quote:null};
   expect(()=>readEntryStatus(payload,moment,offer)).toThrow();
   expect(resolveMomentEntry({...failedSources(),status:{state:"ready",data:readEntryStatus(payload,moment,actor)}},true).kind).toBe("joined");
 });
});
