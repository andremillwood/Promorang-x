import {renderHook,waitFor,act,cleanup} from "@testing-library/react";
import {QueryClient,QueryClientProvider,onlineManager} from "@tanstack/react-query";
import {afterEach,beforeEach,it,expect,vi} from "vitest";
import type {ReactNode} from "react";
const state=vi.hoisted(()=>({actor:"11111111-1111-4111-8111-111111111111",role:"host",org:null as string|null,owned:[] as any[],clients:[] as any[],read:vi.fn(),hosted:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:state.actor},session:{user:{id:state.actor},access_token:"test"},activeRole:state.role,loading:false,activeOrgId:state.org,organizations:state.owned,agencyClients:state.clients})}));
vi.mock("@/services/operator-today",()=>({readOwnerToday:state.read,readHostedMomentRecords:state.hosted}));
import {useOwnerToday} from "./useOwnerToday";
import {useHostedMoments} from "./useMoments";
let client:QueryClient;
const wrapper=({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>;
beforeEach(()=>{state.actor="11111111-1111-4111-8111-111111111111";state.role="host";state.org=null;state.owned=[];state.clients=[];state.read.mockReset();state.hosted.mockReset();onlineManager.setOnline(true);client=new QueryClient({defaultOptions:{queries:{retry:false}}});Object.defineProperty(navigator,"onLine",{configurable:true,value:true});});
afterEach(()=>{cleanup();client.clear();});
it("account change discards previous task without allowing old response to overwrite new actor",async()=>{
 let resolve:(v:unknown)=>void=()=>{};
 state.read.mockImplementationOnce(()=>new Promise(r=>{resolve=r;})).mockResolvedValueOnce({task:{kind:"host-draft",title:"New actor record"},partial:false});
 const {result,rerender}=renderHook(()=>useOwnerToday("host"),{wrapper});
 await waitFor(()=>expect(state.read).toHaveBeenCalledTimes(1));
 state.actor="22222222-2222-4222-8222-222222222222";rerender();await waitFor(()=>expect(result.current.data?.task).toMatchObject({title:"New actor record"}));
 await act(async()=>resolve({task:{kind:"host-draft",title:"Old actor record"},partial:false}));
 expect(result.current.data?.task).toMatchObject({title:"New actor record"});
});
it("managed or unresolved org and mismatched role never request personal data",async()=>{
 state.org="managed";state.clients=[{id:"managed"}];
 const {result,rerender}=renderHook(()=>useOwnerToday("host"),{wrapper});expect(result.current.managed).toBe(true);expect(state.read).not.toHaveBeenCalled();
 state.clients=[];rerender();expect(result.current.managed).toBe(true);
 state.org=null;state.role="merchant";rerender();expect(result.current.eligible).toBe(false);expect(state.read).not.toHaveBeenCalled();
});
it("offline hides loaded snapshot, reconnected owner refetch may succeed",async()=>{
 state.read.mockResolvedValue({task:{kind:"host-draft",title:"Owner record"},partial:false});
 const {result}=renderHook(()=>useOwnerToday("host"),{wrapper});await waitFor(()=>expect(result.current.data?.task).toBeTruthy());
 Object.defineProperty(navigator,"onLine",{configurable:true,value:false});act(()=>window.dispatchEvent(new Event("offline")));expect(result.current.data).toBeUndefined();
});

it("host studio never fetches personal data for managed context, including manual refetch",async()=>{
 state.hosted.mockResolvedValue([{id:"fixture"}]);
 const {result,rerender}=renderHook(()=>useHostedMoments(),{wrapper});
 await waitFor(()=>expect(result.current.data).toEqual([{id:"fixture"}]));
 state.org="client";state.clients=[{id:"client"}];rerender();
 expect(result.current.data).toBeUndefined();
 await act(async()=>{await result.current.refetch();});
 expect(state.hosted).toHaveBeenCalledTimes(1);
});
it("disabled owner retry cannot initiate personal or offline request",async()=>{
 state.org="client";state.clients=[{id:"client"}];
 const {result}=renderHook(()=>useOwnerToday("host"),{wrapper});
 act(()=>result.current.retry());
 expect(state.read).not.toHaveBeenCalled();
});

it("agency requires an exact selected owned agency before reading and hides previous results after switch",async()=>{
 state.role="agency";state.read.mockResolvedValue({task:{kind:"agency-relationship",title:"Client A",status:"pending"},partial:false});
 const {result,rerender}=renderHook(()=>useOwnerToday("agency"),{wrapper});
 expect(result.current.agencyUnselected).toBe(true);expect(state.read).not.toHaveBeenCalled();
 state.org="agency-test";state.owned=[{id:"agency-test",type:"agency"}];rerender();
 await waitFor(()=>expect(result.current.data?.task).toMatchObject({title:"Client A"}));
 expect(state.read.mock.calls[0][3]).toBe("agency-test");
 state.org="different";rerender();expect(result.current.data).toBeUndefined();expect(state.read).toHaveBeenCalledTimes(1);
});
