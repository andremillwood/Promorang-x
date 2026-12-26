import { renderHook, waitFor, cleanup } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { useModerationOverview } from "./useAdmin";
import type { ReactNode } from "react";

const fixture=vi.hoisted(()=>({id:"actor-a",token:"token-a"}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:fixture.id},session:{access_token:fixture.token}})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:vi.fn()})}));
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
it("never shows another actor's cached moderation overview on account switch",async()=>{
  const response=(count:number)=>new Response(JSON.stringify({success:true,summary:{pending_proofs:count},moments:[],content:[]}),{status:200});
  let finishB:(r:Response)=>void=()=>{};
  const fetcher=vi.fn(async (_:unknown,init:RequestInit)=> {
    if((init.headers as Record<string,string>).Authorization==="Bearer token-a")return response(7);
    return new Promise<Response>(resolve=>{finishB=resolve});
  });
  vi.stubGlobal("fetch",fetcher);
  const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
  const wrapper=({children}:{children:ReactNode})=><QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const view=renderHook(()=>useModerationOverview(),{wrapper});
  await waitFor(()=>expect(view.result.current.data?.summary.pending_proofs).toBe(7));
  fixture.id="actor-b";fixture.token="token-b";view.rerender();
  expect(view.result.current.data).toBeUndefined();
  await waitFor(()=>expect(fetcher).toHaveBeenCalledTimes(2));
  finishB(response(0));
  await waitFor(()=>expect(view.result.current.data?.summary.pending_proofs).toBe(0));
});
