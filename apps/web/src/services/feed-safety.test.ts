import { afterEach,beforeEach,expect,it,vi } from "vitest";
const {session,from}=vi.hoisted(()=>({session:vi.fn(),from:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:session},from}}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://fixture.invalid/api"}));
import {getForYouFeed,FeedUnavailableError} from "./feed";
const actor="fixture-a";
const momentId="00000000-0000-4000-8000-000000000001";
const contentId="00000000-0000-4000-8000-000000000002";
const productId="00000000-0000-4000-8000-000000000003";
const auth=(id=actor)=>({data:{session:{user:{id},access_token:"test-token"}},error:null});
const meta={next_offset:0,has_more:false,rank_profile:"participant",partial_sources:[],held_sources:["pieces"]};
const response=(feed:unknown[],extra={})=>({ok:true,json:async()=>({status:"success",data:{feed,meta:{...meta,...extra}}})});
const query=()=>getForYouFeed({actorId:actor});
beforeEach(()=>{session.mockReset();session.mockResolvedValue(auth());from.mockReset();from.mockImplementation(()=>{throw Error("Direct table read forbidden")});});
afterEach(()=>vi.unstubAllGlobals());
it("an honest empty result stays empty and never falls back to raw tables",async()=>{
 const fetcher=vi.fn().mockResolvedValue(response([]));vi.stubGlobal("fetch",fetcher);
 const result=await query();expect(result.feed).toEqual([]);expect(from).not.toHaveBeenCalled();
 expect(fetcher.mock.calls[0][1]).toMatchObject({credentials:"omit",cache:"no-store",headers:{Authorization:"Bearer test-token"}});
 expect(result.meta.held_sources).toContain("pieces");
});
it("network or API failure cannot fall back to privileged raw records",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:false,status:503}));
 await expect(query()).rejects.toThrow(FeedUnavailableError);expect(from).not.toHaveBeenCalled();
});
it("discard response if account changed before read completed",async()=>{
 session.mockResolvedValueOnce(auth()).mockResolvedValueOnce(auth("fixture-b"));
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(response([])));
 await expect(query()).rejects.toThrow(FeedUnavailableError);
});
it("only public canonical items and presentation fields survive even from an unexpected response",async()=>{
 const base={type:"event",status:"scheduled",visibility:"open",is_active:true,content_origin:"stakeholder_created",title:"Fixture",starts_at:"2030-01-01T10:00:00Z", lifecycle:"upcoming",timezone:"America/Jamaica"};
 vi.stubGlobal("fetch",vi.fn().mockResolvedValue(response([
  {...base,id:momentId,check_in_code:"synthetic-secret",reward:"Unverified"},
  {...base,id:"draft",status:"draft"},
  {...base,id:"private",visibility:"private"},
  {id:contentId,type:"content",posted_at:"2020-01-01T00:00:00Z",status:"published",content_origin:"stakeholder_created",title:"Story",media_metadata:{secret:true}},
  {id:"product",listing_id:`merchant_product:${productId}`,type:"product",source_table:"merchant_products",is_active:true,visibility:"public",moment_exclusive:false,title:"Product",price:50,currency:"JMD",linked_moment_title:"synthetic-secret"},
  {id:"restricted",type:"product",source_table:"merchant_products",visibility:"moment_participants",is_active:true,moment_exclusive:true},
  {id:"piece",type:"piece"}
 ],{partial_sources:["offers"]})));
 const result=await query();expect(result.feed.map(x=>x.object_type)).toEqual(["moment","content","product"]);expect(JSON.stringify(result)).not.toMatch(/synthetic-secret|Unverified/);
 expect(result.meta.partial_sources).toEqual(["offers"]);expect(result.feed[1].primary_cta.href).toBe(`/discover/content?content=${contentId}`);expect(result.feed[2].primary_cta.href).toBe(`/shop/merchant_product%3A${productId}`);
});
