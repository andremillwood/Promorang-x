import {afterEach,expect,it,vi} from "vitest";
import {renderHook,waitFor,cleanup} from "@testing-library/react";
import {useMomentEntrySources} from "./useMomentEntrySources";
const auth=vi.hoisted(()=>vi.fn());
const rpc=vi.hoisted(()=>vi.fn());
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:auth},rpc}}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://example.invalid"}));
const a="22222222-2222-4222-8222-222222222222",b="33333333-3333-4333-8333-333333333333";
const m="11111111-1111-4111-8111-111111111111";
const response=(body:any)=>({ok:true,json:async()=>body});
afterEach(()=>{cleanup();vi.unstubAllGlobals();auth.mockReset();rpc.mockReset()});
it("an actor/session mismatch does not read any protected status or offer source",async()=>{
 auth.mockResolvedValue({data:{session:{user:{id:b},access_token:"fixture"}}});
 const fetcher=vi.fn();vi.stubGlobal("fetch",fetcher);
 const {result}=renderHook(()=>useMomentEntrySources(m,a));
 await waitFor(()=>expect(result.current.sources.status.state).toBe("error"));
 expect(fetcher).not.toHaveBeenCalled();expect(rpc).not.toHaveBeenCalled();
});
it("a delayed result from the previous account cannot expose participation in the new account",async()=>{
 auth.mockResolvedValueOnce({data:{session:{user:{id:a},access_token:"a-fixture"}}}).mockResolvedValue({data:{session:{user:{id:b},access_token:"b-fixture"}}});
 rpc.mockResolvedValue({data:[],error:null});
 let release:(x:any)=>void=()=>{};
 const old=new Promise(r=>{release=r});
 const fetcher=vi.fn(async(url:string,opts:any)=>{
   if(url.includes("/moment-economy/"))return response({success:true,economics:null,moves:[]});
   if(opts.headers.Authorization==="Bearer a-fixture")return old;
   return response({success:true,joined:false,participation:null,access_quote:{object_type:"moment",object_id:m,access_type:"join",allowed:true,already_unlocked:false,final_key_cost:0}});
 });
 vi.stubGlobal("fetch",fetcher);
 const {result,rerender}=renderHook(({actor})=>useMomentEntrySources(m,actor),{initialProps:{actor:a}});
 await waitFor(()=>expect(fetcher).toHaveBeenCalled());
 rerender({actor:b});await waitFor(()=>expect(result.current.sources.status.state).toBe("ready"));
 release(response({success:true,joined:true,participation:{moment_id:m,user_id:a},access_quote:null}));
 await waitFor(()=>expect(result.current.sources.status).toMatchObject({state:"ready",data:{joined:false}}));
});
