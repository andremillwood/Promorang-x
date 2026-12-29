import React from "react";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { act,cleanup,renderHook,waitFor } from "@testing-library/react";
import { QueryClient,QueryClientProvider } from "@tanstack/react-query";
import { recordMusicAction,useMusicLibrary } from "./library";
const state=vi.hoisted(()=>({session:null as any,user:null as any,current:null as any,loading:false,read:vi.fn(),rpc:vi.fn(),create:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({session:state.session,user:state.user,loading:state.loading})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:state.read}}}));
vi.mock("@supabase/supabase-js",()=>({createClient:state.create}));
const sessionFor=(id:string)=>({user:{id},access_token:"synthetic-"+id});
const swap=(id:string|null)=>{state.current=state.session=id?sessionFor(id):null;state.user=state.session?.user??null};
const fixture={week:"2030-01-01",songs:[],lists:[]};
function wrapper(){const client=new QueryClient({defaultOptions:{queries:{retry:false}}});return ({children}:{children:React.ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>}
beforeEach(()=>{
 vi.stubEnv("VITE_SUPABASE_URL","https://example.invalid");vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY","synthetic-public");
 swap(null);state.loading=false;state.create.mockReset();state.rpc.mockReset();state.read.mockReset();
 state.read.mockImplementation(async()=>({data:{session:state.current},error:null}));
 state.create.mockImplementation((_url,_key,options)=>({rpc:async(...args:any[])=>state.rpc(await options.accessToken(),...args)}));
 state.rpc.mockResolvedValue({data:fixture,error:null});
});
afterEach(()=>{cleanup();vi.unstubAllEnvs()});
it("pending auth makes no guest request; resolves as isolated current identity",async()=>{
 state.loading=true;const {result,rerender}=renderHook(()=>useMusicLibrary(),{wrapper:wrapper()});
 await act(async()=>{await result.current.query.refetch()});expect(state.rpc).not.toHaveBeenCalled();
 swap("a");state.loading=false;rerender();
 await waitFor(()=>expect(result.current.query.data).toEqual(fixture));
 expect(state.rpc).toHaveBeenCalledWith("synthetic-a","music_library");
});
it("a session transition never exposes the preceding account's response",async()=>{
 swap("a");const {result,rerender}=renderHook(()=>useMusicLibrary(),{wrapper:wrapper()});
 await waitFor(()=>expect(result.current.query.data).toEqual(fixture));
 swap("b");rerender();expect(result.current.query.data).toBeUndefined();
 await waitFor(()=>expect(state.rpc).toHaveBeenCalledWith("synthetic-b","music_library"));
});
it("guest uses isolated null token, no ambient session",async()=>{
 const {result}=renderHook(()=>useMusicLibrary(),{wrapper:wrapper()});
 await waitFor(()=>expect(result.current.query.data).toEqual(fixture));
 expect(state.rpc).toHaveBeenCalledWith(null,"music_library");
});
it("mutation captures original token and rejects completion after actor changes",async()=>{
 swap("a");state.rpc.mockImplementation(async()=>{state.current=sessionFor("b");return {data:"fixture-id",error:null}});
 await expect(recordMusicAction("a",{action:"vote",target:"fixture",name:null,tracks:null})).rejects.toThrow();
 expect(state.rpc).toHaveBeenCalledWith("synthetic-a","music_action",{action:"vote",target:"fixture",name:null,tracks:null});
});
it("mutation cannot start with mismatched actor",async()=>{
 swap("b");await expect(recordMusicAction("a",{action:"vote",target:"fixture",name:null,tracks:null})).rejects.toThrow();
 expect(state.rpc).not.toHaveBeenCalled();
});
