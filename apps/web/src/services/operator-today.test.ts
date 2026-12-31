import {beforeEach,afterEach,describe,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({session:vi.fn(),from:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:state.session},from:state.from}}));
import {readOwnerToday,readHostedMomentRecords,formatOwnerSchedule} from "./operator-today";
const actor="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222";
const auth=(id=actor)=>({data:{session:{user:{id},access_token:"test"}},error:null});
const calls:any[]=[];
function query(table:string,data:any[],error:any=null){
 const q:any={table};
 for(const name of ["select","eq","is","or","in","lte","gt","order","limit","abortSignal"]){q[name]=vi.fn((...args:any[])=>{calls.push([table,name,...args]);return q;});}
 q.then=(yes:any,no:any)=>Promise.resolve({data,error}).then(yes,no);
 return q;
}
beforeEach(()=>{state.session.mockReset();state.session.mockResolvedValue(auth());state.from.mockReset();calls.length=0;});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});
const product={id:"product",merchant_id:actor,name:"Sample listing",is_active:true,secret:"not exposed"};
const receipt={id:"receipt",merchant_id:actor,receipt_type:"reservation",status:"pending",recipient:"not exposed"};
const host={id:"moment",host_id:null,organizer_id:actor,title:"Fixture host",status:"scheduled",content_origin:"stakeholder_created",is_active:true,recurrence_enabled:false,schedule_precision:"exact",recurrence_timezone:"America/Jamaica",starts_at:new Date(Date.now()-3600000).toISOString(),ends_at:new Date(Date.now()+3600000).toISOString(),pass_code:"secret"};
describe("owner task reads",()=>{
 it("rejects mismatched actor and malformed UUID before any record query",async()=>{
  state.session.mockResolvedValue(auth(other));await expect(readOwnerToday(actor,"host")).rejects.toThrow();await expect(readOwnerToday("bad","merchant")).rejects.toThrow();expect(state.from).not.toHaveBeenCalled();
 });
 it("prioritizes an actual pending merchant record and returns no private receipt values",async()=>{
  state.from.mockImplementation((table:string)=>query(table,table==="commerce_receipts"?[receipt]:[product]));
  const result=await readOwnerToday(actor,"merchant");expect(result).toEqual({task:{kind:"merchant-pending",receiptType:"reservation"},partial:false});
  expect(calls).toContainEqual(["commerce_receipts","eq","merchant_id",actor]);expect(calls).toContainEqual(["merchant_products","eq","merchant_id",actor]);
  expect(calls.filter(x=>x[1]==="select").every(x=>!x[2].includes("*")&&!x[2].includes("user_id")&&!x[2].includes("amount"))).toBe(true);
  expect(JSON.stringify(result)).not.toMatch(/recipient|secret|receipt"/);
 });
 it("partial source failure preserves local listing but cannot claim no pending work",async()=>{
  state.from.mockImplementation((table:string)=>table==="commerce_receipts"?query(table,[],{code:"fixture"}):query(table,[product]));
  expect(await readOwnerToday(actor,"merchant")).toEqual({task:{kind:"merchant-listing",title:"Sample listing",active:true},partial:true});
 });
 it("rejects foreign server rows and all-source failure rather than calling them empty",async()=>{
  state.from.mockImplementation((table:string)=>query(table,table==="commerce_receipts"?[{...receipt,merchant_id:other}]:[{...product,merchant_id:other}]));
  await expect(readOwnerToday(actor,"merchant")).rejects.toThrow();
 });
 it("shows a verified scheduled window, scoped by either owner field, not admission",async()=>{
  state.from.mockReturnValueOnce(query("moments",[host])).mockReturnValueOnce(query("moments",[])).mockReturnValueOnce(query("moments",[]));
  const result=await readOwnerToday(actor,"host");
  expect(result.task).toMatchObject({kind:"host-window",title:"Fixture host",timeZone:"America/Jamaica"});
  expect(calls.filter(x=>x[1]==="or").every(x=>x[2]===`host_id.eq.${actor},organizer_id.eq.${actor}`)).toBe(true);
  expect(JSON.stringify(result)).not.toContain("secret");
 });
 it("does not infer a current window from missing end or synthetic recurrence; surfaces draft",async()=>{
  state.from.mockReturnValueOnce(query("moments",[{...host,ends_at:null},{...host,recurrence_enabled:true}]))
   .mockReturnValueOnce(query("moments",[{...host,starts_at:"not-a-time"}]))
   .mockReturnValueOnce(query("moments",[{...host,status:"draft",title:"Draft fixture"}]));
  expect(await readOwnerToday(actor,"host")).toEqual({task:{kind:"host-draft",title:"Draft fixture"},partial:false});
 });
 it("discards response after identity changes and aborts stale request",async()=>{
  state.from.mockImplementation((table:string)=>query(table,[]));
  state.session.mockResolvedValueOnce(auth()).mockResolvedValueOnce(auth(other));
  await expect(readOwnerToday(actor,"merchant")).rejects.toThrow();
  const ac=new AbortController();ac.abort();await expect(readOwnerToday(actor,"host",ac.signal)).rejects.toThrow();
 });
 it("supports aligned Host Studio organizer records with explicit projection, no raw credentials",async()=>{
  state.from.mockReturnValue(query("moments",[host]));const data=await readHostedMomentRecords(actor);
  expect(data[0].organizer_id).toBe(actor);expect(data[0].title).toBe("Fixture host");expect(data[0]).not.toHaveProperty("pass_code");
  expect(calls.filter(x=>x[1]==="select").every(x=>!x[2].includes("*")&&!x[2].includes("check_in_code"))).toBe(true);
 });
 it("never guesses event timezone or malformed time",()=>{
  expect(formatOwnerSchedule("invalid","America/Jamaica","en")).toBeNull();expect(formatOwnerSchedule("2030-01-02T00:00:00Z","unknown","en")).toBeNull();expect(formatOwnerSchedule("2030-01-02T00:00:00Z","America/Jamaica","en")).toContain("Jan 1");
 });
});

describe("other signed-in stakeholder work",()=>{
 const api=(payload:any,ok=true)=>{const mocked=vi.fn().mockResolvedValue({ok,json:async()=>payload});vi.stubGlobal("fetch",mocked);return mocked;};
 it("uses canonical creator owner endpoint and prioritizes draft without exposing economic details",async()=>{
  const mocked=api({success:true,data:[{owner_id:actor,title:"Live release",status:"active",budget_amount:500},{owner_id:actor,title:"My draft release",status:"draft",metadata:{secret:"hidden"}}]});
  expect(await readOwnerToday(actor,"creator")).toEqual({task:{kind:"creator-release",title:"My draft release",status:"draft"},partial:false,more:[{kind:"creator-release",title:"Live release",status:"active"}]});
  expect(mocked.mock.calls[0][0]).toContain("/content-distribution/me/campaigns?status=all&limit=8");
  expect(mocked.mock.calls[0][1]).toMatchObject({headers:{Authorization:"Bearer test"},credentials:"omit",cache:"no-store"});
  expect(state.from).not.toHaveBeenCalled();
 });
 it("failed or foreign creator response is unavailable, never empty",async()=>{
  api({success:true,data:[{owner_id:other,title:"Foreign draft",status:"draft"}]});
  await expect(readOwnerToday(actor,"creator")).rejects.toThrow();
  api({success:false,data:[]});await expect(readOwnerToday(actor,"creator")).rejects.toThrow();
  api({},false);await expect(readOwnerToday(actor,"creator")).rejects.toThrow();
 });
 it("brand scopes both selected organization and actor, no result from another organization",async()=>{
  state.from.mockReturnValue(query("campaigns",[{id:"x",brand_id:actor,organization_id:other,title:"My brand campaign",is_active:true,redemptions:500}]));
  expect(await readOwnerToday(actor,"brand",undefined,other)).toEqual({task:{kind:"brand-campaign",title:"My brand campaign",status:"active"},partial:false});
  expect(calls).toContainEqual(["campaigns","eq","brand_id",actor]);
  expect(calls).toContainEqual(["campaigns","eq","organization_id",other]);
  await expect(readOwnerToday(actor,"brand")).rejects.toThrow();
  expect(calls).toContainEqual(["campaigns","is","organization_id",null]);
 });
 it("marketing shows exact owned draft, no funding or tracking details",async()=>{
  state.from.mockReturnValue(query("promopush_campaigns",[{created_by:actor,title:"Unlaunched",status:"draft",funding_status:"secured",pricing:{total_gems:100}}]));
  expect(await readOwnerToday(actor,"marketing")).toEqual({task:{kind:"marketing-push",title:"Unlaunched",status:"draft"},partial:false});
  expect(calls).toContainEqual(["promopush_campaigns","select","id,created_by,title,status"]);
  state.from.mockReturnValue(query("promopush_campaigns",[{created_by:other,title:"Private",status:"draft"}]));await expect(readOwnerToday(actor,"marketing")).rejects.toThrow();
 });
 it("promoter uses own assignment state, not QR keys, proof or money",async()=>{
  state.from.mockReturnValue(query("promopush_promoter_assignments",[{promoter_id:actor,status:"assigned",channel_id:"secret",flyer_url:"secret"},{promoter_id:actor,status:"active"}]));
  expect(await readOwnerToday(actor,"promoter")).toEqual({task:{kind:"promoter-assignment",status:"active"},partial:false});
  expect(calls).toContainEqual(["promopush_promoter_assignments","select","id,promoter_id,status"]);
  expect(calls).toContainEqual(["promopush_promoter_assignments","eq","promoter_id",actor]);
 });
 it("agency requires current server membership and only selected agency relationships",async()=>{
  const mocked=api({memberships:[{id:other,type:"agency"}],relationships:[
    {agency_id:actor,client_id:"foreign",client:{id:"foreign",name:"Other workspace"},status:"pending"},
    {agency_id:other,client_id:"a",client:{id:"a",name:"First client"},status:"active"},
    {agency_id:other,client_id:"b",client:{id:"b",name:"Pending client"},status:"pending"}]});
  expect(await readOwnerToday(actor,"agency",undefined,other)).toEqual({task:{kind:"agency-relationship",title:"Pending client",status:"pending"},partial:false,more:[{kind:"agency-relationship",title:"First client",status:"active"}]});
  expect(mocked.mock.calls[0][0]).toMatch(/\/agency-clients$/);
  await expect(readOwnerToday(actor,"agency",undefined,actor)).rejects.toThrow();
  await expect(readOwnerToday(actor,"agency")).rejects.toThrow();
 });
 it("discards stale API response after account change",async()=>{
  api({success:true,data:[{owner_id:actor,title:"Private",status:"draft"}]});
  state.session.mockResolvedValueOnce(auth()).mockResolvedValueOnce(auth()).mockResolvedValueOnce(auth(other));
  await expect(readOwnerToday(actor,"creator")).rejects.toThrow();
 });
});
