import {beforeEach,afterEach,describe,it,expect,vi} from "vitest";
const state=vi.hoisted(()=>({session:vi.fn(),from:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:state.session},from:state.from}}));
import {readOwnerToday,readHostedMomentRecords,formatOwnerSchedule} from "./operator-today";
const actor="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222";
const auth=(id=actor)=>({data:{session:{user:{id},access_token:"test"}},error:null});
const calls:any[]=[];
function query(table:string,data:any[],error:any=null){
 const q:any={table};
 for(const name of ["select","eq","or","in","lte","gt","order","limit","abortSignal"]){q[name]=vi.fn((...args:any[])=>{calls.push([table,name,...args]);return q;});}
 q.then=(yes:any,no:any)=>Promise.resolve({data,error}).then(yes,no);
 return q;
}
beforeEach(()=>{state.session.mockReset();state.session.mockResolvedValue(auth());state.from.mockReset();calls.length=0;});
afterEach(()=>vi.restoreAllMocks());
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
