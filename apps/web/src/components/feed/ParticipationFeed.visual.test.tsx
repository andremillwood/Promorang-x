import React from "react";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { cleanup,fireEvent,render,screen,within } from "@testing-library/react";
import { MemoryRouter,useLocation } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nContext";
import { ParticipationFeed } from "./ParticipationFeed";
const data=vi.hoisted(()=>({error:false,loading:false,empty:false,offersError:false,offersEmpty:false,offerUnknownOnly:false,organicError:false,organicEmpty:false,organicLoading:false,visualContent:false,track:vi.fn(),retry:vi.fn()}));
const query=(items:any)=>({data:data.empty?undefined:items,isLoading:data.loading,isError:data.error,isFetching:false,refetch:data.retry});
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:"synthetic-actor"}})}));
vi.mock("@/contexts/MarketContext",()=>({useMarket:()=>({city:{id:"kingston",name:"Kingston & St. Andrew",countryCode:"JM"},country:{slug:"jamaica",code:"JM"}})}));

vi.mock("@/hooks/useCanonicalMomentFeed",()=>({useCanonicalMomentFeed:()=>query({moments:[{id:"m1",slug:"sample-moment",title:"Fixture Moment",category:"music",location:"Kingston",starts_at:"2099-01-02T20:00:00Z",effective_ends_at:"2099-01-03T00:00:00Z",lifecycle:"upcoming"},{id:"expired",title:"Expired fixture",location:"Kingston",starts_at:"2020-01-02T20:00:00Z",effective_ends_at:"2020-01-03T00:00:00Z",lifecycle:"upcoming"},{id:"remote",title:"Remote fixture",location:"Miami",starts_at:"2099-01-02T20:00:00Z",effective_ends_at:"2099-01-03T00:00:00Z",lifecycle:"upcoming"}]})}));
vi.mock("@/hooks/useContentDistribution",()=>({useContentDrops:()=>query([{id:"d1",title:"Fixture Content",description:"Synthetic content",status:"active",content_distribution_assets:data.visualContent?[{status:"active",media_url:"https://cdn.example.invalid/drop.png"}]:[],starts_at:"2020-01-02T20:00:00Z",ends_at:"2099-01-03T00:00:00Z"},{id:"future",title:"Future drop",status:"active",starts_at:"2099-01-02T20:00:00Z"}])}));
vi.mock("@/hooks/useOffers",()=>({usePublicOffers:()=>({...query(data.offersEmpty?[]:data.offerUnknownOnly?[{id:"unknown",title:"Unknown offer",status:"active",starts_at:"2020-01-01",quantity_total:null}]:[{id:"o1",title:"Fixture Benefit",image_url:"/merchant/fixture-offer.png",status:"active",starts_at:"2020-01-01",ends_at:"2099-01-01",quantity_total:123,quantity_reserved:0,quantity_redeemed:0,offer_distributions:[{channel:"direct",is_active:true,allocation_limit:null,allocation_count:0}]},{id:"o2",title:"Exhausted fixture",status:"active",starts_at:"2020-01-01",quantity_total:2,quantity_reserved:1,quantity_redeemed:1,offer_distributions:[{channel:"direct",is_active:true,allocation_limit:null,allocation_count:0}]},{id:"inactive",title:"Inactive distribution fixture",status:"active",starts_at:"2020-01-01",quantity_total:null,offer_distributions:[{channel:"direct",is_active:false}]},{id:"allocated",title:"Distribution full fixture",status:"active",starts_at:"2020-01-01",quantity_total:null,offer_distributions:[{channel:"direct",is_active:true,allocation_limit:2,allocation_count:2}]},{id:"unknown",title:"Unverified distribution fixture",status:"active",starts_at:"2020-01-01",quantity_total:null}]),isError:data.error||data.offersError})}));
vi.mock("@/hooks/usePublicContentDirectory",()=>({usePublicContentDirectory:()=>({...query(data.organicEmpty?[]:[
  {id:"00000000-0000-4000-8000-000000000001",title:"Fixture organic story",description:"Synthetic public story",posted_at:"2020-01-01T00:00:00Z",platform:"Instagram",media_url:data.visualContent?"https://cdn.example.invalid/story.jpg":"https://cdn.promorang.com/legacy.mp4"},
  {id:"00000000-0000-4000-8000-000000000002",title:"Fixture remote story",posted_at:"2020-01-01T00:00:00Z",city:"Miami",country:"United States",country_slug:"united-states"},
  {id:"00000000-0000-4000-8000-000000000003",title:"Fixture future story",posted_at:"2099-01-01T00:00:00Z"}
]),isError:data.error||data.organicError,isLoading:data.loading||data.organicLoading})}));
vi.mock("@/hooks/useListingDiscoveryPolls",()=>({useListingDiscoveryPolls:()=>query([{id:"w1",question:"Fixture Want",totalVotes:undefined,detailUrl:"/discover/fixture-want",options:[{text:"Option A"},{text:"Option B"}]}])}));
vi.mock("@/hooks/useScenes",()=>({useScenes:()=>query([{id:"s1",slug:"fixture-scene",title:"Fixture Scene",city:"Kingston",country:"Jamaica",status:"active",visibility:"public"}])}));
vi.mock("@tanstack/react-query",()=>({useQuery:()=>query([])}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:data.track}));
vi.mock("@/components/media/BrandImage",()=>({BrandImage:()=>null}));
vi.mock("@/components/participant/ParticipantShare",()=>({ParticipantShare:({title}:{title:string})=><button aria-label={"Share "+title}>Share</button>}));
vi.mock("@/components/discovery/FindOrAskEntry",()=>({FindOrAskEntry:()=>null}));
vi.mock("@/components/SaveButton",()=>({SaveButton:()=>null}));
function RouteProbe(){return <output data-testid="route">{useLocation().pathname+useLocation().search}</output>}
function view(locale="en",unifiedHome=false,path="/today"){localStorage.setItem("promorang:locale",locale);localStorage.setItem("promorang:locale_explicit","1");return render(<I18nProvider><MemoryRouter initialEntries={[path]}><ParticipationFeed searchAbove unifiedHome={unifiedHome}/><RouteProbe/></MemoryRouter></I18nProvider>)}
beforeEach(()=>{data.error=false;data.loading=false;data.empty=false;data.offersError=false;data.offersEmpty=false;data.offerUnknownOnly=false;data.organicError=false;data.organicEmpty=false;data.organicLoading=false;data.visualContent=false;data.track.mockClear();data.retry.mockClear()});
afterEach(()=>{cleanup();localStorage.clear()});
it("preserves actual mapped destinations and open tracking, with share separate and no unverified count, time or private code",()=>{
  view();
  const moment=screen.getByRole("link",{name:/Fixture Moment/});
  expect(moment).toHaveAttribute("href","/moments/sample-moment");
  expect(moment.textContent).not.toMatch(/\d+:\d{2}/);
  expect(within(moment).queryByRole("button")).toBeNull();
  expect(screen.getByRole("button",{name:"Share Fixture Moment"})).toBeTruthy();
  expect(screen.getByRole("link",{name:/Fixture Content/})).toHaveAttribute("href","/content-drops/d1");
  expect(screen.getByRole("link",{name:/Fixture Benefit/})).toHaveAttribute("href","/offers/o1");
  expect(screen.queryByText("Exhausted fixture")).toBeNull();
  expect(screen.queryByText("Inactive distribution fixture")).toBeNull();
  expect(screen.queryByText("Distribution full fixture")).toBeNull();
  expect(screen.queryByText("Unverified distribution fixture")).toBeNull();
  expect(screen.queryByText("Future drop")).toBeNull();
  expect(screen.queryByText("Expired fixture")).toBeNull();
  expect(screen.queryByText("Remote fixture")).toBeNull();
  expect(screen.queryByText("PRIVATE-FIXTURE")).toBeNull();
  expect(screen.queryByText("123 left")).toBeNull();
  expect(screen.queryByText("0 recorded responses")).toBeNull();
  expect(screen.getByText("Option A")).toBeTruthy();
  fireEvent.click(moment);
  expect(screen.getByTestId("route").textContent).toBe("/moments/sample-moment");
  expect(data.track).toHaveBeenCalledWith(expect.objectContaining({eventName:"participant_feed_card_open",entityId:"m1"}));
});
it("shows only unavailable state when reads fail without results, not verified empty",()=>{
  data.error=true;data.empty=true;view();
  expect(within(screen.getByRole("region",{name:/See what’s moving/})).getByRole("status").textContent).toContain("couldn’t refresh");
  expect(screen.queryByText("Nothing confirmed right now")).toBeNull();
});
it("distinguishes genuine successful empty and pending data",()=>{
  data.empty=true;const {rerender}=view();
  expect(screen.getByText("Nothing confirmed right now")).toBeTruthy();
  cleanup();data.loading=true;view();
  expect(screen.getByRole("status",{name:/Loading/})).toBeTruthy();
  expect(screen.queryByText("Nothing confirmed right now")).toBeNull();
});
it.each(["es-419","pt-BR"])("uses installed locale %s without hardcoded feed badges",(locale)=>{
  view(locale);
  expect(screen.getByRole("link",{name:/Fixture Content/}).textContent).not.toContain("Content drop");
  expect(screen.getByRole("link",{name:/Fixture Benefit/}).textContent).not.toContain("Available now");
  expect(screen.queryByText("Verified moves count")).toBeNull();
});

it("unifies actual inventory and persists a source filter; empty is not unavailable",()=>{
  view("en",true);
  const region=screen.getByRole("region",{name:"For you"});
  const filters=within(screen.getByRole("group",{name:"Explore by type"})).getAllByRole("button");
  expect(filters.slice(0,4).map(button=>button.textContent)).toEqual(["All","Moments","Content","Drops"]);
  expect(document.querySelector(".participation-feed-filter-more")?.getAttribute("aria-label")).toMatch(/More categories|Previous categories/);
  const linked=Array.from(region.querySelectorAll("a[data-kind]"));
  expect(linked.map(x=>x.getAttribute("data-kind"))).toEqual(expect.arrayContaining(["moment","offer","drop","scene","want","content"]));
  expect(linked[0].getAttribute("data-kind")).not.toEqual(linked[1].getAttribute("data-kind"));
  fireEvent.click(screen.getByRole("button",{name:"Offers"}));
  expect(screen.getByTestId("route")).toHaveTextContent("/today?feed=offer");
  expect(screen.getByRole("link",{name:/Fixture Benefit/})).toBeTruthy();
  expect(screen.queryByRole("link",{name:/Fixture Moment/})).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Content"}));
  const organic=screen.getByRole("link",{name:/Fixture organic story/});
  expect(organic).toHaveAttribute("href","/discover/content?content=00000000-0000-4000-8000-000000000001");
  expect(within(organic).getByText("Location not recorded")).toBeTruthy();
  expect(within(organic).getByText("Preview unavailable")).toBeTruthy();
  expect(within(organic).queryByRole("img")).toBeNull();
  expect(screen.queryByText("Fixture remote story")).toBeNull();
  expect(screen.queryByText("Fixture future story")).toBeNull();
  fireEvent.click(organic);expect(screen.getByTestId("route")).toHaveTextContent("/discover/content?content=00000000-0000-4000-8000-000000000001");
  expect(screen.queryByText("Nothing confirmed in this category right now.")).toBeNull();
});
it("does not promote cached failed offers and retains other successful sources",()=>{
  data.offersError=true;view("en",true);
  expect(screen.getByRole("link",{name:/Fixture Moment/})).toBeTruthy();
  expect(screen.queryByRole("link",{name:/Fixture Benefit/})).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(data.retry).toHaveBeenCalled();
});
it("successful empty category is honest and independent",()=>{
  data.offersEmpty=true;view("en",true,"/today?feed=offer");
  expect(screen.getByText("Nothing confirmed in this category right now.")).toBeTruthy();
  expect(screen.queryByText("Some items could not be refreshed.")).toBeNull();
});

it("missing distribution evidence yields unknown, never a confirmed empty or actionable offer",()=>{
  data.offerUnknownOnly=true;view("en",true,"/today?feed=offer");
  expect(screen.getByText("Some offer availability could not be confirmed.")).toBeTruthy();
  expect(screen.queryByText("Nothing confirmed in this category right now.")).toBeNull();
  expect(screen.queryByRole("link",{name:/Unknown offer/})).toBeNull();
});

it("organic source errors withhold stale organic results, not a successful empty",()=>{
  data.organicError=true;view("en",true,"/today?feed=content");
  expect(screen.getByText("Public content could not be loaded.",{exact:false})).toBeTruthy();
  expect(screen.queryByText("Fixture organic story")).toBeNull();
  expect(screen.queryByText("Nothing confirmed in this category right now.")).toBeNull();
});
it("organic source empty/loading are independent of other feed inventory",()=>{
  data.organicEmpty=true;view("en",true,"/today?feed=content");
  expect(screen.getByText("Nothing confirmed in this category right now.")).toBeTruthy();
  cleanup();data.organicLoading=true;view("en",true,"/today?feed=content");
  expect(screen.getByRole("status",{name:/Loading/})).toBeTruthy();
  expect(screen.queryByText("Nothing confirmed in this category right now.")).toBeNull();
});

it.each([false,true])("uses the shared artwork card for a Moment in Discover and Today (unified=%s)",(unified)=>{
  view("en",unified);
  const moment=screen.getByRole("link",{name:/Fixture Moment/});
  expect(moment).toHaveClass("participation-row--artwork");
  expect(moment).toHaveTextContent("View details");
  expect(moment.querySelector("button")).toBeNull();
  expect(screen.getByRole("link",{name:/Fixture Want/})).not.toHaveClass("participation-row--artwork");
  expect(moment.closest(".participation-feed-artwork-cell")).toBeTruthy();
  expect(moment.textContent).not.toMatch(/Be the first to join|spots left|Reward available|Join path/);
});

it("uses provided artwork for eligible direct offers without inventing claim or price",()=>{
  view("en",true,"/today?feed=offer");
  const link=screen.getByRole("link",{name:/Fixture Benefit/});
  expect(link).toHaveClass("participation-row--artwork");
  expect(link.querySelector("img")).toHaveAttribute("src","/merchant/fixture-offer.png");
  expect(link).toHaveTextContent("View offer");
  expect(link.textContent).not.toMatch(/123 left|Claim now|Guaranteed/);
});

it("uses artwork for eligible visual Content and Drops without inventing rewards",()=>{
  data.visualContent=true;view("en",true);
  const organic=screen.getByRole("link",{name:/Fixture organic story/});
  const drop=screen.getByRole("link",{name:/Fixture Content/});
  expect(organic).toHaveClass("participation-row--artwork");
  expect(organic.querySelector("img")).toHaveAttribute("src","https://cdn.example.invalid/story.jpg");
  expect(drop).toHaveClass("participation-row--artwork");
  expect(drop).toHaveAttribute("href","/content-drops/d1");
  expect(organic.textContent).not.toMatch(/Reward available|Guaranteed/);
});
