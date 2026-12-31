import type { AccessQuote } from "./access";

export const momentUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const offerActions = {
  paid:"growth.reserve-a-paid-ticket",ticket:"growth.claim-complimentary-admission",
  gate:"growth.request-pay-at-gate-access",rsvp:"growth.rsvp",table:"growth.request-a-table",
  hotel:"growth.request-a-stay",appointment:"growth.request-an-appointment",quote:"growth.request-a-quote",
  callback:"growth.request-a-callback",purchase:"growth.verify-a-purchase",sample:"growth.claim-a-sample",coupon:"growth.claim-a-coupon"
} as const;
export type MomentOffer = {id:string;title:string;kind:keyof typeof offerActions;price_jmd:number|null;unavailable:boolean;ends:string};
export type MomentEconomy = {
  economics: {
    money_source: "entry" | "host" | "event" | "platform" | "content" | "hybrid";
    entry_fee_jmd: number | null; total_funded_jmd: number; reward_pool_jmd: number;
    funding_status: string; payout_status: string;
  } | null;
  moves: Array<{id:string;title:string;description?:string|null;proof_type:string;reward_amount_jmd:number;max_completions?:number|null}>;
};
export type Source<T> = {state:"waiting"|"error"} | {state:"ready";data:T};
export type EntryStatus = {joined:boolean;quote:AccessQuote|null};
export type EntrySources = {status:Source<EntryStatus>;offers:Source<MomentOffer[]>;economy:Source<MomentEconomy>};
export const waitingSources = ():EntrySources=>({status:{state:"waiting"},offers:{state:"waiting"},economy:{state:"waiting"}});
export const failedSources = ():EntrySources=>({status:{state:"error"},offers:{state:"error"},economy:{state:"error"}});
export type EntryDecision =
  | {kind:"checking"|"retry"|"held"|"blocked"|"full"|"inactive"|"joined"|"unavailable"}
  | {kind:"reserve";keys:number}
  | {kind:"offers"|"closed";offers:MomentOffer[];open:MomentOffer[]};

function object(value:unknown):value is Record<string,unknown> { return value!==null && typeof value==="object" && !Array.isArray(value); }
function amount(v:unknown):boolean {return typeof v==="number" && Number.isFinite(v) && v>=0;}
export function readEntryStatus(payload:unknown,momentId:string,actor:string):EntryStatus {
  if(!object(payload)||payload.success!==true||typeof payload.joined!=="boolean") throw new Error();
  if(payload.joined&&(!object(payload.participation)||payload.participation.moment_id!==momentId||payload.participation.user_id!==actor))throw new Error();
  if(!payload.joined&&payload.participation!==null)throw new Error();
  const quote=payload.access_quote;
  // A missing or malformed quote is not permission. Existing participation remains independently verified.
  const valid=object(quote)&&quote.object_id===momentId&&quote.object_type==="moment"&&quote.access_type==="join"
    &&typeof quote.allowed==="boolean"&&typeof quote.already_unlocked==="boolean"
    &&Number.isSafeInteger(quote.final_key_cost)&&Number(quote.final_key_cost)>=0;
  return {joined:payload.joined,quote:valid?quote as AccessQuote:null};
}
export function readMomentOffers(payload:unknown):MomentOffer[] {
  if(!Array.isArray(payload))throw new Error();
  if(!payload.every(x=>object(x)&&typeof x.id==="string"&&momentUuid.test(x.id)&&typeof x.title==="string"&&x.title.trim()
    &&typeof x.kind==="string"&&Object.prototype.hasOwnProperty.call(offerActions,x.kind)
    &&(x.price_jmd===null||amount(x.price_jmd))&&(x.kind!=="paid"||(typeof x.price_jmd==="number"&&x.price_jmd>0))&&typeof x.unavailable==="boolean"&&typeof x.ends==="string"&&Number.isFinite(Date.parse(x.ends))))throw new Error();
  // Duplicate or conflicting records are not a clean authoritative offer list.
  if(new Set(payload.map(x=>x.id)).size!==payload.length)throw new Error();
  return payload as MomentOffer[];
}
export function readMomentEconomy(payload:unknown,momentId:string):MomentEconomy {
  if(!object(payload)||payload.success!==true||!Array.isArray(payload.moves)||!Object.prototype.hasOwnProperty.call(payload,"economics"))throw new Error();
  const e=payload.economics;
  if(e!==null&&(!object(e)||e.moment_id!==momentId||!["entry","host","event","platform","content","hybrid"].includes(String(e.money_source))
    ||!(e.entry_fee_jmd===null||amount(e.entry_fee_jmd))||!amount(e.reward_pool_jmd)||!amount(e.total_funded_jmd)||typeof e.funding_status!=="string"||typeof e.payout_status!=="string"))throw new Error();
  return {economics:e,moves:payload.moves} as MomentEconomy;
}
export function offerHref(id:string) {return "/participate/"+encodeURIComponent(id)+"?channel=moment";}
export function resolveMomentEntry(s:EntrySources, active:boolean, now=Date.now()):EntryDecision {
  if(s.status.state==="ready"&&s.status.data.joined)return {kind:"joined"};
  if(!active)return {kind:"inactive"};
  if(s.status.state==="error"||s.offers.state==="error")return {kind:"retry"};
  if(s.status.state==="waiting"||s.offers.state==="waiting")return {kind:"checking"};
  if(s.status.state!=="ready"||s.offers.state!=="ready")return {kind:"retry"};
  // Canonical configured offers are independently administered. Never substitute a legacy RSVP
  // when a listed offer is closed, nor promise payment, entitlement or inventory on its behalf.
  if(s.offers.data.length) {
    const open=s.offers.data.filter(x=>!x.unavailable&&Date.parse(x.ends)>now);
    return open.length?{kind:"offers",offers:s.offers.data,open}:{kind:"closed",offers:s.offers.data,open:[]};
  }
  if(s.economy.state==="waiting")return {kind:"checking"};
  if(s.economy.state!=="ready"||!s.status.data.quote)return {kind:"retry"};
  const e=s.economy.data.economics;
  if(e&&Number(e.entry_fee_jmd)>0)return {kind:["entry","hybrid"].includes(e.money_source)?"held":"retry"};
  if(e?.money_source==="entry")return {kind:"retry"};
  if(e&&Number(e.reward_pool_jmd)>0&&e.funding_status!=="locked"&&!["entry","hybrid"].includes(e.money_source))return {kind:"blocked"};
  const quote=s.status.data.quote;
  if(!quote.allowed)return {kind:quote.denial_reason==="capacity_full"?"full":"blocked"};
  return {kind:"reserve",keys:quote.already_unlocked?0:quote.final_key_cost};
}
