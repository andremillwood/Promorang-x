import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMomentConversation } from "./useMomentConversation";
const s=vi.hoisted(()=>({db:vi.fn(),read:{data:[] as any,error:null as any},insert:{data:null as any,error:null as any},delete:{data:null as any,error:null as any},writes:[] as any[],filters:[] as any[]}));
vi.mock("@/integrations/supabase/operational",()=>({operationalSupabase:{from:s.db,channel:()=>({on(){return this},subscribe(){return this}}),removeChannel:()=>{}}}));
const mid="00000000-0000-4000-8000-000000000001",uid="00000000-0000-4000-8000-000000000002",cid="00000000-0000-4000-8000-000000000003";
function setup(actor?:string,moment:string|null=mid){
 s.db.mockImplementation((table:string)=>{let mode="read";const chain:any={select(){return chain},eq(k:string,v:string){s.filters.push([mode,k,v]);return chain},order(){return chain},insert(v:any){mode="insert";s.writes.push(v);return chain},delete(){mode="delete";return chain},single:async()=>s.insert,maybeSingle:async()=>s.delete,then:(resolve:any,reject:any)=>Promise.resolve(s.read).then(resolve,reject)};return chain});
 const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});return renderHook(()=>useMomentConversation(moment,actor),{wrapper:({children}:any)=><QueryClientProvider client={client}>{children}</QueryClientProvider>});
}
afterEach(()=>{s.db.mockReset();s.read={data:[],error:null};s.insert={data:null,error:null};s.delete={data:null,error:null};s.writes=[];s.filters=[]});
describe("existing Moment Wall source receipts",()=>{
 it("server read failure is unavailable not a verified empty conversation",async()=>{s.read={data:null,error:Error("fixture")};const r=setup(uid);await waitFor(()=>expect(r.result.current.isUnavailable).toBe(true));expect(r.result.current.error).toBeTruthy();expect(r.result.current.comments).toEqual([])});
 it("successful [] is available and real empty",async()=>{const r=setup(uid);await waitFor(()=>expect(r.result.current.isLoading).toBe(false));expect(r.result.current.isUnavailable).toBe(false);expect(r.result.current.comments).toEqual([])});
 it("invalid fixture and signed-out mutation never write",async()=>{const r=setup(undefined,"not-a-real-moment");expect(r.result.current.isUnavailable).toBe(true);await act(async()=>{await expect(r.result.current.addComment("text")).rejects.toThrow()});expect(s.writes).toEqual([])});
 it("insert receipt must match owner and Moment",async()=>{const r=setup(uid);await waitFor(()=>expect(r.result.current.isLoading).toBe(false));await act(async()=>{await expect(r.result.current.addComment("fixture")).rejects.toThrow()});s.insert={data:{id:cid,moment_id:mid,user_id:"wrong"},error:null};await act(async()=>{await expect(r.result.current.addComment("fixture")).rejects.toThrow()});s.insert={data:{id:cid,moment_id:mid,user_id:uid},error:null};await act(async()=>{await expect(r.result.current.addComment(" fixture ")).resolves.toBeUndefined()});expect(s.writes.at(-1)).toEqual({moment_id:mid,user_id:uid,parent_id:null,content:"fixture"})});
 it("delete requires returned ID and existing actor and Moment filter",async()=>{const r=setup(uid);await waitFor(()=>expect(r.result.current.isLoading).toBe(false));await act(async()=>{await expect(r.result.current.deleteComment(cid)).rejects.toThrow()});s.delete={data:{id:cid},error:null};await act(async()=>{await expect(r.result.current.deleteComment(cid)).resolves.toBeUndefined()});expect(s.filters).toContainEqual(["delete","user_id",uid]);expect(s.filters).toContainEqual(["delete","moment_id",mid])});
});
