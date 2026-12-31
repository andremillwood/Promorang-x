import { beforeEach, describe, expect, it, vi } from "vitest";
const db=vi.hoisted(()=>({from:vi.fn(),select:vi.fn(),eq:vi.fn(),maybeSingle:vi.fn(),order:vi.fn(),limit:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:db}));
import { projectMomentProgress, projectParticipationMemories, projectParticipationReceipt, projectPioneerStanding, readParticipationGems, readParticipationReceipts, readParticipationWallet } from "./participation-progress";
const uid="11111111-1111-4111-8111-111111111111", other="22222222-2222-4222-8222-222222222222", moment="33333333-3333-4333-8333-333333333333",receipt="44444444-4444-4444-8444-444444444444",when="2026-12-31T19:00:00Z";
const row={id:receipt,user_id:uid,headline:"Proof recorded",created_at:when,lifecycle_status:"available",proof:{moment_id:moment},rewards:[{currency:"points",amount:5},{currency:"gems",amount:2},{currency:"usd",amount:50}]};
describe("authority-bound participation sources",()=>{
 beforeEach(()=>{vi.clearAllMocks();for(const method of [db.from,db.select,db.eq,db.order])method.mockReturnValue(db);});
 it("distinguishes missing wallet, recorded zero and unavailable",async()=>{
  db.maybeSingle.mockResolvedValueOnce({data:null,error:null}).mockResolvedValueOnce({data:{user_id:uid,points:0,promokeys:0},error:null}).mockResolvedValueOnce({data:{user_id:other,points:5,promokeys:1},error:null});
  expect(await readParticipationWallet(uid)).toBeNull();expect(await readParticipationWallet(uid)).toEqual({points:0,keys:0});await expect(readParticipationWallet(uid)).rejects.toThrow();expect(db.from).toHaveBeenCalledWith("economy_wallets");expect(db.eq).toHaveBeenCalledWith("user_id",uid);
 });
 it("reads recorded Gems only, never substitutes historic currency",async()=>{
  db.maybeSingle.mockResolvedValueOnce({data:{user_id:uid,balance:0,balance_type:"gems",currency:"GEMS"},error:null}).mockResolvedValueOnce({data:{user_id:uid,balance:5,balance_type:"cash",currency:"USD"},error:null});
  expect(await readParticipationGems(uid)).toEqual({balance:0});await expect(readParticipationGems(uid)).rejects.toThrow();expect(db.eq).toHaveBeenCalledWith("currency","GEMS");
 });
 it("projects explicit linked receipt with allowed instruments and suppresses unissued amounts",()=>{
  expect(projectParticipationReceipt(row,uid)).toMatchObject({momentId:moment,rewards:[{currency:"points",amount:5},{currency:"gems",amount:2}]});
  expect(projectParticipationReceipt({...row,user_id:other},uid)).toBeNull();
  for(const state of ["submitted","verified","reversed","failed"])expect(projectParticipationReceipt({...row,lifecycle_status:state},uid)?.rewards).toEqual([]);
  expect(projectParticipationReceipt({...row,proof:{},headline:"Moment "+moment},uid)?.momentId).toBeNull();
 });
 it("only recognizes an explicit canonical proof-memory receipt, never a headline",()=>{
  const good={...row,source_type:"proof_submission",source_id:receipt,proof:{moment_id:moment,proof_submission_id:receipt,memory_id:other},rewards:[{currency:"memory",amount:1}]};
  expect(projectParticipationReceipt(good,uid)?.proofMemoryId).toBe(other);
  expect(projectParticipationReceipt({...good,source_id:other},uid)?.proofMemoryId).toBeNull();
  expect(projectParticipationReceipt({...good,lifecycle_status:"verified"},uid)?.proofMemoryId).toBeNull();
  expect(projectParticipationReceipt({...good,source_type:"ledger"},uid)?.proofMemoryId).toBeNull();
 });
 it("enforces owner, explicit moment, bounded recent receipt lookup and rejects mismatched responses",async()=>{
  db.limit.mockResolvedValueOnce({data:[row],error:null}).mockResolvedValueOnce({data:[{...row,proof:{moment_id:other}}],error:null});
  expect((await readParticipationReceipts(uid,moment)).length).toBe(1);expect(db.eq).toHaveBeenCalledWith("proof->>moment_id",moment);expect(db.limit).toHaveBeenCalledWith(12);await expect(readParticipationReceipts(uid,moment)).rejects.toThrow();
 });
 it("checks retained count and never infers linkage",()=>{
  expect(projectParticipationMemories({success:true,vault:{memories:[],summary:{total_memories:0}}})).toEqual([]);
  expect(projectParticipationMemories({success:true,vault:{memories:[{id:receipt,title:"Kept"}],summary:{total_memories:1}}})).toEqual([{id:receipt,title:"Kept",momentId:null,issuedAt:null}]);
  expect(projectParticipationMemories({success:true,vault:{memories:[],summary:{total_memories:1}}})).toBeNull();
 });
 it("does not confuse reservation, check-in, proof and retained Piece",()=>{
  const f={moment_id:moment,joined_at:when,checked_in_at:null,participation_status:"cancelled",proof_state:"pending",memory_id:null};
  expect(projectMomentProgress({success:true,facts:f},moment)).toEqual({reservation:"cancelled",arrival:false,proof:"pending",memoryId:null});
  expect(projectMomentProgress({success:true,facts:{...f,participation_status:"joined",checked_in_at:when,proof_state:"verified",memory_id:receipt}},moment)).toEqual({reservation:"recorded",arrival:true,proof:"verified",memoryId:receipt});
  expect(projectMomentProgress({success:true,facts:f},other)).toBeNull();
 });
 it("reports empty standings honestly, filters private identifiers, and never converts impact to Points",()=>{
  const season={name:"Fixture season",status:"active"};
  const entry={rank:1,contributor_type:"member",beneficiary_type:"user",beneficiary_id:uid,verified_points:30,identity:{name:"Ada"}};
  expect(projectPioneerStanding({season,entries:[]})).toEqual({season,entries:[]});
  expect(projectPioneerStanding({season,entries:[entry]})).toEqual({season,entries:[{rank:1,name:"Ada",points:30}]});
  for(const name of [uid,"test@example.invalid","Pioneer","+1 876 555 0101"])expect(projectPioneerStanding({season,entries:[{...entry,identity:{name}}]})?.entries[0].name).toBeNull();
  expect(projectPioneerStanding({season,entries:[{...entry,verified_points:0,impact_score:200}]})).toEqual({season,entries:[]});
 });
});
