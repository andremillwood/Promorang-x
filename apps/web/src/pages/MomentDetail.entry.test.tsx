import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nContext";
import MomentDetail from "./MomentDetail";

const fixture=vi.hoisted(()=>({id:"11111111-2222-4333-8444-555555555555",title:"Fixture Moment",description:"Fixture description",starts_at:"2030-01-02T22:00:00Z",ends_at:"2030-01-03T02:00:00Z",content_origin:"stakeholder_created",ownership_status:"owned",host_id:null,location:"Kingston",is_active:true}));
const user=vi.hoisted(()=>({id:"22222222-2222-4222-8222-222222222222"}));
const state=vi.hoisted(()=>({status:null as any,economy:null as any,offers:[] as any[],statusError:false,offerError:false,economyError:false,mutationError:false,joined:false}));
const rpc=vi.hoisted(()=>vi.fn());
const fetcher=vi.hoisted(()=>vi.fn());
const toast=vi.hoisted(()=>vi.fn());
const reads=vi.hoisted(()=>vi.fn());
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user,roles:[],loading:false})}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{ auth:{getSession:async()=>({data:{session:{access_token:"fixture-only",user}}})},rpc,from:(table:string)=>{
 reads(table);
 const result={data:table==="moments"?fixture:null,error:null};
 const query={select:()=>query,eq:()=>query,limit:()=>query,in:()=>query,maybeSingle:async()=>result,then:(resolve:any)=>Promise.resolve(result).then(resolve)};return query;
}}}));
vi.mock("@/integrations/supabase/operational",()=>({operationalSupabase:{}}));
vi.mock("@/lib/moment-going",()=>({fetchMomentGoingCount:async()=>0}));
vi.mock("@/hooks/useMomentJourney",()=>({useMomentJourney:()=>({data:null,isLoading:false,isError:false,refetch:vi.fn()})}));
vi.mock("@/hooks/useMomentConversation",()=>({useMomentConversation:()=>({comments:[],isLoading:false})}));
vi.mock("@/hooks/useUGC",()=>({useMomentMedia:()=>({data:[]}),useMomentReviews:()=>({data:[]})}));
vi.mock("@/hooks/usePromoShareRail",()=>({usePromoShareRail:()=>({recordAttributedAction:vi.fn()})}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://fixture.invalid"}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/components/media/BrandImage",()=>({BrandImage:()=>null}));
vi.mock("@/pages/Growth",()=>({MomentActions:({fallback}:any)=>fallback}));
vi.mock("@/components/moments/PublicMomentDetail",()=>({PublicMomentDetail:()=>null}));
vi.mock("@/components/moments/ImportedMomentClaim",()=>({ImportedMomentClaim:()=>null}));
vi.mock("@/components/moments/MomentNow",()=>({MomentNow:()=> <div>Context unavailable</div>}));
vi.mock("@/components/SaveButton",()=>({SaveButton:()=>null}));
vi.mock("@/components/ShareButton",()=>({ShareButton:()=>null}));
vi.mock("@/components/promoshare/PromoShareAction",()=>({PromoShareAction:()=>null}));
vi.mock("@/components/HostProfileCard",()=>({HostProfileCard:()=>null}));
vi.mock("@/components/ReactionBar",()=>({ReactionBar:()=>null}));
vi.mock("@/components/CommentSection",()=>({CommentSection:()=>null}));
vi.mock("@/components/PromorangMap",()=>({PromorangMap:()=>null}));
vi.mock("@/components/SocialShareOGCard",()=>({SocialShareOGCard:()=>null}));
vi.mock("@/components/stripe/StripeCheckout",()=>({default:()=>null}));
vi.mock("@/components/moments/MomentLineupShowcase",()=>({MomentLineupShowcase:()=>null}));
vi.mock("@/components/moments/MomentAccess",()=>({MomentAccess:()=>null}));
vi.mock("@/components/moments/PoweredParticipation",()=>({PoweredParticipation:()=>null}));
vi.mock("@/components/moments/SquadJoinCard",()=>({SquadJoinCard:()=>null}));
vi.mock("@/components/participant/MediaUploadDialog",()=>({MediaUploadDialog:()=>null}));
vi.mock("@/components/participant/ReviewDialog",()=>({ReviewDialog:()=>null}));
vi.mock("@/components/sentiment/MomentReviewsList",()=>({MomentReviewsList:()=>null}));
vi.mock("@/components/QRCodeDisplay",()=>({QRCodeDisplay:()=>null}));

const quote=()=>({object_type:"moment",object_id:fixture.id,access_type:"join",allowed:true,already_unlocked:false,final_key_cost:0});
const offer={id:"33333333-3333-4333-8333-333333333333",title:"Fixture offer",kind:"paid",price_jmd:1500,unavailable:false,ends:"2035-01-01T00:00:00Z"};
const mutation=()=>fetcher.mock.calls.filter(([url,opts])=>String(url).endsWith("/join")&&opts?.method==="POST");
const resp=(body:any,ok=true)=>({ok,status:ok?200:503,json:async()=>body});
beforeEach(()=>{
 localStorage.setItem("promorang:locale","en");localStorage.setItem("promorang:locale_explicit","1");
 Object.assign(state,{status:quote(),economy:null,offers:[],statusError:false,offerError:false,economyError:false,mutationError:false,joined:false});
 rpc.mockReset();rpc.mockImplementation(async()=>state.offerError?{data:null,error:{message:"fixture"}}:{data:state.offers,error:null});
 fetcher.mockReset();fetcher.mockImplementation(async(url:string,opts:any)=>{
   if(url.endsWith("/status"))return resp({success:!state.statusError,joined:state.joined,participation:state.joined?{moment_id:fixture.id,user_id:user.id}:null,access_quote:state.status},!state.statusError);
   if(url.includes("/moment-economy/"))return resp({success:!state.economyError,economics:state.economy,moves:[]},!state.economyError);
   if(url.endsWith("/join")&&opts?.method==="POST"){
     if(state.mutationError)throw Error("fixture transport interrupted");
     state.joined=true;return resp({success:true,participation:{moment_id:fixture.id,user_id:user.id}});
   }
   return resp({success:true,requirements:[]});
 });
 vi.stubGlobal("fetch",fetcher);
 vi.stubGlobal("IntersectionObserver",class {constructor(cb:any){this.cb=cb;} cb:any;observe(){this.cb([{isIntersecting:false,boundingClientRect:{bottom:-1}}]);}disconnect(){}});
});
afterEach(()=>{cleanup();localStorage.clear();vi.unstubAllGlobals();});
function mount(){
 return render(<I18nProvider><MemoryRouter initialEntries={["/moments/"+fixture.id]}><Routes><Route path="/moments/:id" element={<MomentDetail/>}/><Route path="/participate/:id" element={<div>Canonical offer entry</div>}/></Routes></MemoryRouter></I18nProvider>);
}
it("both actual entry controls fail closed and retry source reads rather than RSVP",async()=>{
 state.statusError=true;mount();const buttons=await screen.findAllByRole("button",{name:"Retry entry check"});
 expect(buttons).toHaveLength(2);fireEvent.click(buttons[1]);await waitFor(()=>expect(fetcher.mock.calls.filter(([url])=>String(url).endsWith("/status")).length).toBeGreaterThan(1));expect(mutation()).toHaveLength(0);
 state.statusError=false;fireEvent.click((await screen.findAllByRole("button",{name:"Retry entry check"}))[0]);
 expect(await screen.findAllByRole("button",{name:"Request RSVP"})).toHaveLength(2);expect(mutation()).toHaveLength(0);
});
it("both controls use a single existing zero-fee RSVP, not a checkout",async()=>{
 mount();await waitFor(()=>expect(screen.getAllByRole("button",{name:"Request RSVP"})).toHaveLength(2));const buttons=screen.getAllByRole("button",{name:"Request RSVP"});
 fireEvent.click(buttons[0]);fireEvent.click(buttons[1]);
 await waitFor(()=>expect(mutation()).toHaveLength(1));
 const body=JSON.parse(mutation()[0][1].body);expect(body.entry_amount_jmd).toBeNull();expect(body.entry_payment_reference).toBeNull();
 await waitFor(()=>expect(screen.queryByRole("button",{name:"Request RSVP"})).toBeNull());
});
it("configured paid option wins even with held legacy economy and sticky uses same route",async()=>{
 state.economy={moment_id:fixture.id,money_source:"entry",entry_fee_jmd:1500,reward_pool_jmd:0,total_funded_jmd:0,funding_status:"pending",payout_status:"pending"};
 state.offers=[offer];mount();
 const link=await screen.findByRole("link",{name:/Fixture offer/});expect(link.getAttribute("href")).toBe("/participate/"+offer.id+"?channel=moment");
 fireEvent.click(await screen.findByRole("button",{name:"View option"}));expect(await screen.findByText("Canonical offer entry")).toBeTruthy();expect(mutation()).toHaveLength(0);
});
it("held and closed offers cannot trigger a fallback or payment",async()=>{
 state.economy={moment_id:fixture.id,money_source:"entry",entry_fee_jmd:1500,reward_pool_jmd:0,total_funded_jmd:0,funding_status:"pending",payout_status:"pending"};
 mount();expect((await screen.findAllByRole("button",{name:"Ticket purchase unavailable"})).every(x=>(x as HTMLButtonElement).disabled)).toBe(true);
 cleanup();state.offers=[{...offer,unavailable:true}];mount();expect(await screen.findByRole("link",{name:/Closed Fixture offer/})).toBeTruthy();expect(screen.queryByRole("button",{name:"Request RSVP"})).toBeNull();fireEvent.click(await screen.findByRole("button",{name:"Review closed options"}));expect(await screen.findByText("Canonical offer entry")).toBeTruthy();expect(mutation()).toHaveLength(0);
});
it("ambiguous Key-related mutation prevents repeating from either entry control",async()=>{
 state.status={...quote(),final_key_cost:3};state.mutationError=true;mount();await waitFor(()=>expect(screen.getAllByRole("button",{name:"Request RSVP · 3 Keys"})).toHaveLength(2));const buttons=screen.getAllByRole("button",{name:"Request RSVP · 3 Keys"});fireEvent.click(buttons[1]);
 await waitFor(()=>expect(screen.getAllByRole("button",{name:"Refresh status"})).toHaveLength(2));const recover=screen.getAllByRole("button",{name:"Refresh status"});fireEvent.click(recover[0]);await waitFor(()=>expect(fetcher.mock.calls.filter(([url])=>String(url).endsWith("/status")).length).toBeGreaterThan(2));expect(mutation()).toHaveLength(1);
});
