import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import {renderHook,waitFor,cleanup} from "@testing-library/react";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import type {ReactNode} from "react";
const state=vi.hoisted(()=>({owner:"member-a",session:null as any,getSession:vi.fn(),refreshSession:vi.fn(),fetch:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:state.getSession,refreshSession:state.refreshSession}}}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"/api/backend"}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:state.owner}})}));
vi.mock("@/contexts/MarketContext",()=>({useMarket:()=>({city:{id:"kingston",name:"Kingston"},country:{code:"JM"}})}));
import {peopleExperienceApi} from "./peopleExperience";
import {useMyPromoCard,useExperienceHome} from "@/hooks/usePeopleExperience";
const old={user:{id:"member-a"},access_token:"synthetic-old"};
const renewed={user:{id:"member-a"},access_token:"synthetic-new"};
function response(status:number,payload:unknown){return {status,ok:status>=200&&status<300,json:async()=>payload}}
const data={name:"Fixture",points:0,keys:0,perks:[],benefits:[],used:[],role:"member",communities:[]};
const invalid=response(401,{success:false,code:"INVALID_TOKEN"});
const successful=response(200,{success:true,data});
beforeEach(()=>{
 state.owner="member-a";state.session=old;
 state.getSession.mockReset().mockImplementation(async()=>({data:{session:state.session},error:null}));
 state.refreshSession.mockReset().mockImplementation(async()=>{state.session=renewed;return {data:{session:renewed},error:null}});
 state.fetch.mockReset().mockResolvedValue(successful);vi.stubGlobal("fetch",state.fetch);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
function wrapper({children}:{children:ReactNode}){return <QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}>{children}</QueryClientProvider>}
describe("owner-scoped actual Home and PromoCard transport",()=>{
 it("loads exact actor-scoped query key and bearer, not an owner supplied in the URL",async()=>{
  const {result}=renderHook(()=>useMyPromoCard(),{wrapper});
  await waitFor(()=>expect(result.current.isSuccess).toBe(true));
  expect(state.fetch).toHaveBeenCalledWith("/api/backend/experience/card?city=kingston&cityName=Kingston&country=JM",expect.objectContaining({headers:expect.objectContaining({Authorization:"Bearer synthetic-old"}),cache:"no-store"}));
  expect(result.current.data).toEqual(data);expect(state.refreshSession).not.toHaveBeenCalled();
 });
 it("coalesces two reads after stale token rejection and retries only once with same actor",async()=>{
  state.fetch.mockImplementation(async (_url:string,opts:any)=>opts.headers.Authorization==="Bearer synthetic-old"?invalid:successful);
  const {result}=renderHook(()=>({card:useMyPromoCard(),home:useExperienceHome()}),{wrapper});
  await waitFor(()=>expect(result.current.card.isSuccess&&result.current.home.isSuccess).toBe(true));
  expect(state.refreshSession).toHaveBeenCalledTimes(1);
  expect(state.fetch).toHaveBeenCalledTimes(4);
  expect(result.current.card.data).toEqual(data);expect(result.current.home.data).toEqual(data);
 });
 it("does not send a bearer if auth returned a stale foreign owner or missing session",async()=>{
  state.session={...old,user:{id:"member-b"}};
  await expect(peopleExperienceApi.card("member-a")).rejects.toThrow();
  state.session=null;await expect(peopleExperienceApi.home("member-a")).rejects.toThrow();
  expect(state.fetch).not.toHaveBeenCalled();expect(state.refreshSession).not.toHaveBeenCalled();
 });
 it("does not retry under a different account from a refresh",async()=>{
  state.fetch.mockResolvedValue(invalid);
  state.refreshSession.mockResolvedValue({data:{session:{...renewed,user:{id:"member-b"}}},error:null});
  await expect(peopleExperienceApi.card("member-a")).rejects.toThrow();
  expect(state.fetch).toHaveBeenCalledTimes(1);
 });
 it("fails after one unsuccessful renewed token",async()=>{
  state.fetch.mockResolvedValue(invalid);
  await expect(peopleExperienceApi.card("member-a")).rejects.toThrow();
  expect(state.fetch).toHaveBeenCalledTimes(2);expect(state.refreshSession).toHaveBeenCalledTimes(1);
 });
 it.each([response(403,{success:false}),response(500,{success:false}),response(401,{code:"MISSING_TOKEN"}),response(200,{}),response(200,{success:true,data:null}),response(200,{success:true,data:[]}),response(200,{success:true,data:{}})])("does not refresh or invent card data on non-recoverable or malformed response %#",async(r)=>{
  state.fetch.mockResolvedValue(r);
  await expect(peopleExperienceApi.card("member-a")).rejects.toThrow();
  expect(state.fetch).toHaveBeenCalledTimes(1);expect(state.refreshSession).not.toHaveBeenCalled();
 });
 it("rejects a successful in-flight response if the authenticated actor changed",async()=>{
  state.fetch.mockImplementation(async()=>{state.session={...old,user:{id:"member-b"}};return successful});
  await expect(peopleExperienceApi.home("member-a")).rejects.toThrow();
 });
 it("does not retry a state-changing action",async()=>{
  state.fetch.mockResolvedValue(invalid);
  await expect(peopleExperienceApi.aimCard("fixture-aim")).rejects.toThrow();
  expect(state.fetch).toHaveBeenCalledTimes(1);expect(state.refreshSession).not.toHaveBeenCalled();
 });
});

it("keeps previous and new actor query caches separate after explicit sign-in",async()=>{
 const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
 const Provider=({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>;
 state.fetch.mockImplementation(async (_url:string,opts:any)=>response(200,{success:true,data:{...data,name:opts.headers.Authorization==="Bearer synthetic-other"?"New actor":"Old actor"}}));
 const {result,rerender}=renderHook(()=>useMyPromoCard(),{wrapper:Provider});
 await waitFor(()=>expect(result.current.data?.name).toBe("Old actor"));
 state.owner="member-b";state.session={user:{id:"member-b"},access_token:"synthetic-other"};
 rerender();
 expect(result.current.data?.name).not.toBe("Old actor");
 await waitFor(()=>expect(result.current.data?.name).toBe("New actor"));
 expect(client.getQueryData(["experience-card","member-a",null,"kingston","JM"])).toEqual(expect.objectContaining({name:"Old actor"}));
 expect(client.getQueryData(["experience-card","member-b",null,"kingston","JM"])).toEqual(expect.objectContaining({name:"New actor"}));
});
