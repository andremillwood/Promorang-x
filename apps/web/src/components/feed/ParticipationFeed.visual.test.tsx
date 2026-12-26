import React from "react";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { cleanup,fireEvent,render,screen,within } from "@testing-library/react";
import { MemoryRouter,useLocation } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nContext";
import { ParticipationFeed } from "./ParticipationFeed";
const data=vi.hoisted(()=>({error:false,loading:false,empty:false,track:vi.fn()}));
const query=(items:any)=>({data:data.empty?undefined:items,isLoading:data.loading,isError:data.error});
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:"synthetic-actor"}})}));
vi.mock("@/contexts/MarketContext",()=>({useMarket:()=>({city:{id:"all-jamaica",name:"Kingston"}})}));
vi.mock("@/lib/city-hubs",()=>({matchesCityHub:()=>true}));
vi.mock("@/hooks/useCanonicalMomentFeed",()=>({useCanonicalMomentFeed:()=>query({moments:[{id:"m1",slug:"sample-moment",title:"Fixture Moment",category:"music",location:"Kingston",starts_at:"2030-01-02T20:00:00Z",lifecycle:"upcoming"}]})}));
vi.mock("@/hooks/useContentDistribution",()=>({useContentDrops:()=>query([{id:"d1",title:"Fixture Content",description:"Synthetic content",starts_at:"2030-01-02T20:00:00Z"}])}));
vi.mock("@/hooks/usePeopleExperience",()=>({useNearbyBenefits:()=>query([{id:"o1",title:"Fixture Benefit",availableQuantity:123,href:"/discover?tab=perks"},{id:"o2",title:"Fixture Claimed",redemption:{code:"PRIVATE-FIXTURE"}}])}));
vi.mock("@/hooks/useListingDiscoveryPolls",()=>({useListingDiscoveryPolls:()=>query([{id:"w1",question:"Fixture Want",totalVotes:undefined,detailUrl:"/discover/fixture-want",options:[{text:"Option A"},{text:"Option B"}]}])}));
vi.mock("@/hooks/useScenes",()=>({useScenes:()=>query([{id:"s1",slug:"fixture-scene",title:"Fixture Scene",city:"Kingston"}])}));
vi.mock("@tanstack/react-query",()=>({useQuery:()=>query([])}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:data.track}));
vi.mock("@/components/media/BrandImage",()=>({BrandImage:()=>null}));
vi.mock("@/components/participant/ParticipantShare",()=>({ParticipantShare:({title}:{title:string})=><button aria-label={"Share "+title}>Share</button>}));
vi.mock("@/components/discovery/FindOrAskEntry",()=>({FindOrAskEntry:()=>null}));
vi.mock("@/components/perks/LivePerkCard",()=>({livePerkHref:(p:any)=>p.redemption?.code?"/card":p.href}));
function RouteProbe(){return <output data-testid="route">{useLocation().pathname+useLocation().search}</output>}
function view(locale="en"){localStorage.setItem("promorang:locale",locale);localStorage.setItem("promorang:locale_explicit","1");return render(<I18nProvider><MemoryRouter initialEntries={["/today"]}><ParticipationFeed searchAbove/><RouteProbe/></MemoryRouter></I18nProvider>)}
beforeEach(()=>{data.error=false;data.loading=false;data.empty=false;data.track.mockClear()});
afterEach(()=>{cleanup();localStorage.clear()});
it("preserves actual mapped destinations and open tracking, with share separate and no unverified count, time or private code",()=>{
  view();
  const moment=screen.getByRole("link",{name:/Fixture Moment/});
  expect(moment).toHaveAttribute("href","/moments/sample-moment");
  expect(moment.textContent).not.toMatch(/\d+:\d{2}/);
  expect(within(moment).queryByRole("button")).toBeNull();
  expect(screen.getByRole("button",{name:"Share Fixture Moment"})).toBeTruthy();
  expect(screen.getByRole("link",{name:/Fixture Content/})).toHaveAttribute("href","/content-drops/d1");
  expect(screen.getByRole("link",{name:/Fixture Claimed/})).toHaveAttribute("href","/card");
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
