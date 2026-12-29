import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useContentDrops, useContentDrop, useMyContentDrops, useCreateContentDrop, useAddContentDropAsset, useUpdateContentDropStatus } from "./useContentDistribution";
const state=vi.hoisted(()=>({current:null as any,user:null as any,session:null as any,loading:false,activeOrgId:null as string|null,agencyClients:[] as Array<{id:string}>,organizations:[] as Array<{id:string}>,getSession:vi.fn(),fetch:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:state.user,session:state.session,loading:state.loading,activeOrgId:state.activeOrgId,agencyClients:state.agencyClients,organizations:state.organizations})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:state.getSession}}}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:vi.fn()})}));
const account=(id:string)=>({user:{id},access_token:"synthetic-"+id});
const switchTo=(id:string|null)=>{state.current=id?account(id):null;state.session=state.current;state.user=state.current?.user??null};
function wrapper(){
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
 return ({children}:{children:React.ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
beforeEach(()=>{
 switchTo(null);state.loading=false;state.activeOrgId=null;state.agencyClients=[];state.organizations=[];state.getSession.mockReset();state.fetch.mockReset();
 state.getSession.mockImplementation(async()=>({data:{session:state.current},error:null}));
 state.fetch.mockImplementation(async()=>({ok:true,json:async()=>({success:true,data:[{title:"fixture"}]})}));
 vi.stubGlobal("fetch",state.fetch);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
describe("account-isolated Release reads",()=>{
 it("waits for auth initialization instead of making a guest call",async()=>{
  state.loading=true;const {result,rerender}=renderHook(()=>useContentDrops(),{wrapper:wrapper()});
  expect(result.current.isLoading).toBe(true);expect(state.fetch).not.toHaveBeenCalled();
  await act(async()=>{await result.current.refetch()});
  expect(state.fetch).not.toHaveBeenCalled();state.loading=false;rerender();
  await act(async()=>{await result.current.refetch()});
  await waitFor(()=>expect(result.current.data).toEqual([{title:"fixture"}]));
  expect(state.fetch.mock.calls[0][1].headers.Authorization).toBeUndefined();
 });
 it("passes verified current token and clears another account data on change",async()=>{
  switchTo("a");const {result,rerender}=renderHook(()=>useContentDrops(),{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.data).toBeTruthy());
  expect(state.fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer synthetic-a");
  switchTo("b");rerender();expect(result.current.data).toBeUndefined();
  await waitFor(()=>expect(state.fetch.mock.calls.some(([,opts])=>opts.headers.Authorization==="Bearer synthetic-b")).toBe(true));
 });
 it("does not read with a stale mismatched session",async()=>{
  switchTo("a");state.current=account("b");const {result}=renderHook(()=>useContentDrop("fixture"),{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.isError).toBe(true));expect(state.fetch).not.toHaveBeenCalled();
 });
 it("discards response if identity changes during fetch",async()=>{
  switchTo("a");state.fetch.mockImplementationOnce(async()=>{state.current=account("b");return {ok:true,json:async()=>({data:{title:"private"}})}});
  const {result}=renderHook(()=>useContentDrop("fixture"),{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.isError).toBe(true));expect(result.current.data).toBeUndefined();
 });
 it("manual guest refetch cannot reach owner list",async()=>{
  const {result}=renderHook(()=>useMyContentDrops(),{wrapper:wrapper()});
  await act(async()=>{await result.current.refetch()});expect(state.fetch).not.toHaveBeenCalled();
 });
});

describe("personal publisher workspace safety",()=>{
 it("managed client and unresolved organization never read personal records, even with manual refetch",async()=>{
  switchTo("a");state.activeOrgId="managed";state.agencyClients=[{id:"managed"}];state.organizations=[{id:"managed"}];
  const {result,rerender}=renderHook(()=>useMyContentDrops(),{wrapper:wrapper()});
  expect(result.current.managed).toBe(true);await act(async()=>{await result.current.refetch()});expect(state.fetch).not.toHaveBeenCalled();
  state.activeOrgId="unknown";rerender();expect(result.current.managed).toBe(true);await act(async()=>{await result.current.refetch()});expect(state.fetch).not.toHaveBeenCalled();
 });
 it("switching from own to managed hides prior records immediately and prevents manual refetch",async()=>{
  switchTo("a");state.activeOrgId="own";state.organizations=[{id:"own"}];
  const {result,rerender}=renderHook(()=>useMyContentDrops(),{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.data).toBeTruthy());state.fetch.mockClear();
  state.activeOrgId="managed";state.agencyClients=[{id:"managed"}];rerender();
  expect(result.current.data).toBeUndefined();await act(async()=>{await result.current.refetch()});expect(state.fetch).not.toHaveBeenCalled();
 });
 it("public release discovery remains available in managed scope",async()=>{
  switchTo("a");state.activeOrgId="managed";state.agencyClients=[{id:"managed"}];
  const {result}=renderHook(()=>useContentDrops(),{wrapper:wrapper()});
  await waitFor(()=>expect(result.current.data).toBeTruthy());expect(state.fetch.mock.calls[0][0]).toContain("/content-distribution/campaigns?");
 });
 it("managed create, attach and activation cannot dispatch requests",async()=>{
  switchTo("a");state.activeOrgId="managed";state.agencyClients=[{id:"managed"}];
  const {result}=renderHook(()=>({create:useCreateContentDrop(),attach:useAddContentDropAsset(),status:useUpdateContentDropStatus()}),{wrapper:wrapper()});
  await act(async()=>{await expect(result.current.create.mutateAsync({title:"fixture"})).rejects.toThrow();await expect(result.current.attach.mutateAsync({campaignId:"fixture",body:{}})).rejects.toThrow();await expect(result.current.status.mutateAsync({campaignId:"fixture",status:"active",rightsConfirmed:true})).rejects.toThrow()});
  expect(state.fetch).not.toHaveBeenCalled();
 });
 it("role-free personal owner pause uses verified session token",async()=>{
  switchTo("a");const {result}=renderHook(()=>useUpdateContentDropStatus(),{wrapper:wrapper()});
  await act(async()=>{await result.current.mutateAsync({campaignId:"fixture",status:"paused"})});
  expect(state.fetch.mock.calls[0][1].headers.Authorization).toBe("Bearer synthetic-a");expect(JSON.parse(state.fetch.mock.calls[0][1].body)).toEqual({status:"paused"});
 });
 it("workspace change during preflight prevents dispatch",async()=>{
  switchTo("a");state.activeOrgId="own";state.organizations=[{id:"own"}];
  let resolve:any;state.getSession.mockImplementationOnce(()=>new Promise(r=>{resolve=r}));
  const {result,rerender}=renderHook(()=>useCreateContentDrop(),{wrapper:wrapper()});
  let attempt:Promise<any>;
  act(()=>{attempt=result.current.mutateAsync({title:"fixture"}).catch(e=>e)});
  await waitFor(()=>expect(resolve).toBeTruthy());
  state.activeOrgId="managed";state.agencyClients=[{id:"managed"}];rerender();
  await act(async()=>{resolve({data:{session:state.current},error:null});expect(await attempt!).toBeInstanceOf(Error)});
  expect(state.fetch).not.toHaveBeenCalled();
 });
});
