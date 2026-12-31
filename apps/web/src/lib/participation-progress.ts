import { supabase } from "@/integrations/supabase/client";
import { API_BASE_URL } from "@/lib/api";

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const participationId = (value: unknown): value is string => typeof value === "string" && ID.test(value);
const db = supabase as any;
const record = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max=240): string | null => typeof v === "string" && !!v.trim() && v.length <= max ? v.trim() : null;
const date = (v: unknown): string | null => typeof v === "string" && Number.isFinite(Date.parse(v)) ? v : null;
function numeric(value: unknown, signed=false): number | null {
  if (typeof value !== "number" && !(typeof value==="string" && /^-?\d+(?:\.\d+)?$/.test(value))) return null;
  const n=Number(value);
  return Number.isFinite(n) && Math.abs(n)<=Number.MAX_SAFE_INTEGER && (signed || n>=0) ? n : null;
}
function count(v: unknown) {
  const n=numeric(v); return n!==null && Number.isSafeInteger(n) ? n : null;
}
function ownerId(userId: string) { if (!participationId(userId)) throw new Error(); return userId; }
async function readJSON(path: string, token?: string, signal?: AbortSignal) {
  const response=await fetch(`${API_BASE_URL}${path}`, {headers:token?{Authorization:`Bearer ${token}`}:undefined,signal});
  if(!response.ok) throw new Error();
  const json:unknown=await response.json(); if(!record(json)) throw new Error(); return json;
}
export type RecordedWallet = { points:number; keys:number };
/** Read only the user's actual RLS-protected row; no getBalance creation, legacy/profile
 * fallback, or fabricated zero. Points and PromoKeys are not money. */
export async function readParticipationWallet(userId:string):Promise<RecordedWallet|null> {
  const {data,error}=await db.from("economy_wallets").select("user_id,points,promokeys").eq("user_id",ownerId(userId)).maybeSingle();
  if(error)throw new Error();
  if(!data)return null;
  if(data.user_id!==userId)throw new Error();
  const points=count(data.points),keys=count(data.promokeys);
  if(points===null||keys===null)throw new Error();
  return {points,keys};
}
export type RecordedGems={ balance:number };
/** This is the same account-owned ledger row used by getGemsBalance. It proves
 * a recorded Gems amount, not a funded spending/withdrawal entitlement. */
export async function readParticipationGems(userId:string):Promise<RecordedGems|null> {
  const {data,error}=await db.from("user_balances").select("user_id,balance,balance_type,currency").eq("user_id",ownerId(userId)).eq("balance_type","gems").eq("currency","GEMS").maybeSingle();
  if(error)throw new Error();
  if(!data)return null;
  const balance=numeric(data.balance);
  if(data.user_id!==userId||data.balance_type!=="gems"||data.currency!=="GEMS"||balance===null)throw new Error();
  return {balance};
}
const STATES=["submitted","verified","issued","available","reversed","failed"] as const;
export type ReceiptState=typeof STATES[number];
export type ReceiptReward={currency:"points"|"keys"|"gems"|"memory"|"entry";amount:number};
export type ParticipationReceipt={id:string;state:ReceiptState;title:string;description:string|null;created:string;momentId:string|null;proofMemoryId?:string|null;rewards:ReceiptReward[]};
function rewardCurrency(v:unknown):ReceiptReward["currency"]|null {
  if(v==="points")return "points"; if(v==="promokeys"||v==="keys")return "keys";
  if(v==="gems")return "gems"; if(v==="memory")return "memory"; if(v==="promoshare_entry")return "entry"; return null;
}
export function projectParticipationReceipt(row:unknown,userId:string):ParticipationReceipt|null {
  if(!record(row)||row.user_id!==userId||!participationId(row.id)||!STATES.includes(row.lifecycle_status)||!date(row.created_at)||!text(row.headline))return null;
  const state=row.lifecycle_status as ReceiptState;
  const proof=record(row.proof)?row.proof:null;
  // Authoritative receipt proof may explicitly name this Moment. Never infer
  // a Moment from a receipt title, source id, unrelated action, or return URL.
  const momentId=participationId(proof?.moment_id)?proof.moment_id:null;
  const rewards:ReceiptReward[]=[];
  if(state==="issued"||state==="available") {
    for(const reward of Array.isArray(row.rewards)?row.rewards:[]) {
      if(!record(reward))continue;
      const currency=rewardCurrency(reward.currency),amount=numeric(reward.amount,true);
      if(currency&&amount!==null&&amount!==0 && ((currency==="gems")||Number.isSafeInteger(amount)))rewards.push({currency,amount});
    }
  }
  // Only exact canonical reviewed proof receipts may get a friendly verification title.
  const proofMemoryId=(state==="issued"||state==="available")&&row.source_type==="proof_submission"&&
    participationId(proof?.proof_submission_id)&&row.source_id===proof.proof_submission_id&&momentId&&participationId(proof?.memory_id)&&
    rewards.some(r=>r.currency==="memory"&&r.amount===1)?proof.memory_id:null;
  return {id:row.id,state,title:text(row.headline)!,description:text(row.description,360),created:date(row.created_at)!,momentId,proofMemoryId,rewards};
}
export async function readParticipationReceipts(userId:string,momentId:string|null):Promise<ParticipationReceipt[]> {
  let q=db.from("reward_receipts").select("id,user_id,source_type,source_id,lifecycle_status,headline,description,rewards,proof,created_at").eq("user_id",ownerId(userId));
  if(momentId) {
    if(!participationId(momentId))throw new Error();
    q=q.eq("proof->>moment_id",momentId);
  }
  const {data,error}=await q.order("created_at",{ascending:false}).limit(12);
  if(error||!Array.isArray(data))throw new Error();
  const projected=data.map((r:unknown)=>projectParticipationReceipt(r,userId));
  if(projected.some((r:ParticipationReceipt|null)=>!r))throw new Error();
  if(momentId&&projected.some((r:ParticipationReceipt)=>r.momentId!==momentId))throw new Error();
  if(new Set(projected.map((r:ParticipationReceipt)=>r.id)).size!==projected.length)throw new Error();
  return projected as ParticipationReceipt[];
}
export type RetainedPiece = {id:string;title:string;momentId:string|null;issuedAt:string|null};
export function projectParticipationMemories(payload:unknown):RetainedPiece[]|null {
  if(!record(payload)||payload.success!==true||!record(payload.vault)||!Array.isArray(payload.vault.memories)||!record(payload.vault.summary))return null;
  const rows=payload.vault.memories;
  if(count(payload.vault.summary.total_memories)!==rows.length)return null;
  const projected:RetainedPiece[]=[];
  for(const row of rows){if(!record(row)||!participationId(row.id)||!text(row.title))return null;projected.push({id:row.id,title:text(row.title)!,momentId:participationId(row.moment_id)?row.moment_id:null,issuedAt:date(row.issued_at)});}
  if(new Set(projected.map(r=>r.id)).size!==projected.length)return null;
  return projected;
}
export async function readParticipationMemories(token:string,signal?:AbortSignal) {
  const payload=await readJSON("/vault",token,signal);const result=projectParticipationMemories(payload);if(!result)throw new Error();return result;
}
type ProofState="needed"|"pending"|"verified"|"rejected"|"expired"|"not_required";
export type MomentProgressFacts={reservation:"recorded"|"cancelled"|"not_recorded";arrival:boolean;proof:ProofState;memoryId:string|null};
export function projectMomentProgress(payload:unknown,momentId:string):MomentProgressFacts|null {
  if(!record(payload)||payload.success!==true||!record(payload.facts)||payload.facts.moment_id!==momentId)return null;
  const f=payload.facts;
  if(!["needed","pending","verified","rejected","expired","not_required"].includes(f.proof_state)||
    (f.checked_in_at!=null&&!date(f.checked_in_at))|| (f.memory_id!=null&&!participationId(f.memory_id)))return null;
  // Cancellation is never a held reservation. Only known actual active
  // participation states and their recorded timestamp qualify.
  const status=typeof f.participation_status==="string"?f.participation_status.toLowerCase():null;
  const cancelled=!!status&&["cancelled","canceled","declined","removed"].includes(status);
  const active=!!date(f.joined_at)&&!!status&&["joined","confirmed","reserved","checked_in","attended","verified","completed"].includes(status);
  return {reservation:cancelled?"cancelled":active?"recorded":"not_recorded",arrival:!!date(f.checked_in_at),proof:f.proof_state,memoryId:f.memory_id||null};
}
export async function readMomentProgress(momentId:string,token:string,signal?:AbortSignal) {
  if(!participationId(momentId))throw new Error();
  const payload=await readJSON(`/participation/moments/${momentId}/journey`,token,signal);
  const facts=projectMomentProgress(payload,momentId);if(!facts)throw new Error();return facts;
}
export type PioneerStanding={season:{name:string;status:string}|null;entries:{rank:number,name:string|null,points:number}[]};
export function publicStandingName(v:unknown):string|null {
  const name=text(v,80);return name&&!participationId(name)&&!name.includes("@")&&!/^\+?[0-9\s()-]{7,}$/.test(name)&&name!=="Pioneer"?name:null;
}
export function projectPioneerStanding(payload:unknown):PioneerStanding|null {
  if(!record(payload)||!Array.isArray(payload.entries)||payload.entries.length>10)return null;
  if(payload.season===null)return payload.entries.length?null:{season:null,entries:[]};
  if(!record(payload.season)||!text(payload.season.name,100)||!["active","frozen","reviewing","completed"].includes(payload.season.status))return null;
  const entries:PioneerStanding["entries"]=[];
  for(const row of payload.entries){
    if(!record(row)||row.contributor_type!=="member"||row.beneficiary_type!=="user"||!participationId(row.beneficiary_id)||count(row.rank)===null||row.rank<1||count(row.verified_points)===null)return null;
    const points=count(row.verified_points)!;if(points===0)continue;
    entries.push({rank:count(row.rank)!,points,name:publicStandingName(row.identity?.name)});
  }
  if(new Set(entries.map(r=>r.rank)).size!==entries.length)return null;
  return {season:{name:text(payload.season.name)!,status:payload.season.status},entries:entries.sort((a,b)=>a.rank-b.rank)};
}
export async function readPioneerStanding(signal?:AbortSignal) {
  const result=projectPioneerStanding(await readJSON("/pioneer-points/public/leaderboard?type=member&limit=10",undefined,signal));
  if(!result)throw new Error();return result;
}
