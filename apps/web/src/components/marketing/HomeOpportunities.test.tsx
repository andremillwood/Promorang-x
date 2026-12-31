import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, afterEach, beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import { translations } from "@/i18n/translations";
import { HomeOpportunities, type SceneHighlightSource } from "./HomeOpportunities";
import type { CanonicalMoment } from "@/services/moment-feed";
import type { HomeMission } from "./home-opportunities";
import type { Offer } from "@/hooks/useOffers";
const state = vi.hoisted(() => ({ offers: [] as Offer[], moments: [] as CanonicalMoment[], missions: [] as HomeMission[], error: false, missionEnabled:false, missionRefetch:vi.fn() }));
vi.mock("@tanstack/react-query", () => ({ useQuery: (options:{enabled:boolean}) => {state.missionEnabled=options.enabled;return { data: state.missions, isFetching: false, isError: false, refetch:state.missionRefetch }} }));
vi.mock("@/hooks/useOffers", () => ({ usePublicOffers: () => ({ data: state.offers, isLoading: false, isError: state.error }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/i18n/I18nContext", () => ({ useI18n: () => ({ locale: "en", t: (key: keyof typeof translations.en) => translations.en[key] }) }));
beforeEach(() => { state.offers = []; state.moments = []; state.missions = []; state.error = false; state.missionRefetch.mockClear(); });
afterEach(cleanup);
const show = () => render(<MemoryRouter><HomeOpportunities market="Kingston" moments={state.moments} momentsLoading={false} momentsError={false} retryMoments={vi.fn()} /></MemoryRouter>);
describe("homepage opportunities", () => {
  it("offers demand entry when inventory is empty", () => { show(); expect(screen.getByRole("heading", { name: "Make your next plan worth it." })).toBeInTheDocument(); });
  it("offers one public detail action and leaves participation to the detail route", () => {
    state.offers = [{ id: "dinner", title: "Dinner offer", status: "active", starts_at: "2020-01-01", quantity_reserved: 0, quantity_redeemed: 0, reward_type: "coupon", fulfillment_type: "code", offer_distributions: [{ channel: "direct", trigger_event: "claim", is_active: true }] }];
    show();
    expect(screen.getByRole("link", { name: /View offer/ })).toHaveAttribute("href", "/offers/dinner");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Your next offer" }));
    expect(screen.getByRole("heading", { name: "Make your next plan worth it." })).toBeInTheDocument();
  });
  it("reports unavailable data while retaining the demand option", () => { state.error = true; show(); expect(screen.getByRole("status")).toHaveTextContent("couldn’t load"); expect(screen.getByRole("button", { name: "Eat out" })).toBeInTheDocument(); });
});

const event = (id: string) => ({ id, slug: `event-${id}`, title: `Event ${id}`, category: "Music", description: "Full event description for detail browsing.", venue_name: "Kingston venue", starts_at: "2099-10-15T20:00:00Z", effective_ends_at: "2099-10-16T04:00:00Z", lifecycle: "upcoming", image_url: "/event.png" } as CanonicalMoment);
beforeAll(() => {
  vi.stubGlobal("PointerEvent", class extends MouseEvent {
    pointerId = 1;
    pointerType = "touch";
    isPrimary = true;
  });
  Element.prototype.setPointerCapture = vi.fn();
});
afterAll(() => { vi.unstubAllGlobals(); });
function swipe(target: Element, x = 100, y = 0) {
  fireEvent.pointerDown(target, { clientX: 200, clientY: 100 });
  fireEvent.pointerUp(target, { clientX: 200 - x, clientY: 100 + y });
}
describe("compact discovery navigation", () => {
  beforeEach(() => { state.moments = [event("one"), event("two")]; });
  it("shows actual identity and one event detail action", () => {
    show();
    expect(screen.getByText("Events · Music")).toBeInTheDocument();
    expect(screen.getByText("Kingston venue")).toBeInTheDocument();
    expect(document.querySelector("time")).toHaveAttribute("datetime", "2099-10-15T20:00:00.000Z");
    expect(screen.getByRole("link", { name: "View event" })).toHaveAttribute("href", "/moments/event-one");
    expect(screen.getAllByRole("link")).toHaveLength(1);
    expect(screen.queryByText(/Your account keeps/)).not.toBeInTheDocument();
  });
  it("wraps with buttons and keyboard without changing the selected category", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Next opportunity" }));
    expect(screen.getByRole("heading", { name: "Event two" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("group", { name: "Events" }), { key: "ArrowRight" });
    expect(screen.getByRole("heading", { name: "Event one" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("link", { name: "View event" }), { key: "ArrowRight" });
    expect(screen.getByRole("heading", { name: "Event one" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous opportunity" }));
    expect(screen.getByRole("heading", { name: "Event two" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Events" })).toHaveAttribute("aria-pressed", "true");
  });
  it("supports horizontal swipes but ignores vertical scrolling, short moves, canceled gestures and links", () => {
    show();
    const carousel = screen.getByRole("group", { name: "Events" });
    swipe(carousel);
    expect(screen.getByRole("heading", { name: "Event two" })).toBeInTheDocument();
    swipe(carousel, 20);
    swipe(carousel, 60, 100);
    swipe(screen.getByRole("link", { name: "View event" }));
    fireEvent.pointerDown(carousel, { clientX: 200, clientY: 100 });
    fireEvent.pointerCancel(carousel);
    fireEvent.pointerUp(carousel, { clientX: 100, clientY: 100 });
    expect(screen.getByRole("heading", { name: "Event two" })).toBeInTheDocument();
    swipe(carousel, -100);
    expect(screen.getByRole("heading", { name: "Event one" })).toBeInTheDocument();
  });
  it("preserves mission destinations and category selection while browsing", () => {
    state.missions = ["one", "two"].map(id => ({ id, moment: { id }, content: { title: `Mission ${id}`, description: "Share the experience" } }));
    show();
    fireEvent.click(screen.getByRole("button", { name: "Missions" }));
    expect(screen.getByRole("link", { name: "Explore mission" })).toHaveAttribute("href", "/missions/one");
    fireEvent.click(screen.getByRole("button", { name: "Next opportunity" }));
    expect(screen.getByRole("link", { name: "Explore mission" })).toHaveAttribute("href", "/missions/two");
    expect(screen.getByRole("button", { name: "Missions" })).toHaveAttribute("aria-pressed", "true");
  });
  it("has a sensible fallback for failed artwork", () => {
    show();
    fireEvent.error(document.querySelector(".home-discovery-media img")!);
    expect(screen.getByText("Artwork unavailable")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next opportunity" }));
    expect(document.querySelector(".home-discovery-media img")).toBeInTheDocument();
  });
});

describe("single guest hero highlight",()=>{
 const hero=(sceneSource?:SceneHighlightSource)=>render(<MemoryRouter><HomeOpportunities hero compact sceneSource={sceneSource} market="Kingston" moments={state.moments} momentsLoading={false} momentsError={false} retryMoments={vi.fn()}/></MemoryRouter>);
 it("shows a single real event, moves with accessible tabs and never rotates",()=>{
   state.moments=[event("one"),event("two")];
   hero();const events=screen.getByRole("tab",{name:"Events"});
   expect(events).toHaveAttribute("aria-selected","true");
   expect(screen.getByRole("link",{name:"View event"})).toHaveAttribute("href","/moments/event-one");
   expect(screen.queryByText("Event two")).not.toBeInTheDocument();
   expect(screen.queryByRole("button",{name:"Next opportunity"})).not.toBeInTheDocument();
   fireEvent.keyDown(events,{key:"ArrowRight"});
   expect(screen.getByRole("tab",{name:"Offers"})).toHaveFocus();
   expect(state.missionEnabled).toBe(false);expect(screen.queryByRole("tab",{name:"Missions"})).not.toBeInTheDocument();
   expect(screen.getByRole("tabpanel")).toHaveTextContent("Nothing available");
   fireEvent.keyDown(screen.getByRole("tab",{name:"Offers"}),{key:"End"});
   expect(screen.getByRole("tab",{name:"Your next offer"})).toHaveAttribute("aria-selected","true");
   expect(screen.getByRole("link")).toHaveAttribute("href","#request-offer");
 });
 it("uses one actual public active Scene, keyboard navigation and no mission source",()=>{
   state.moments=[event("one")];state.missions=[{id:"legacy-unverified",moment:{id:"one"},content:{title:"Legacy mission"}}];
   const retry=vi.fn(),scene={id:"scene-1",slug:"food-lovers",title:"Food lovers",city:"Kingston",image_url:null,visibility:"public" as const,status:"active" as const};
   hero({items:[{...scene,id:"private",visibility:"private",title:"Private group"},{...scene,id:"draft",status:"draft",title:"Draft group"},scene,{...scene,id:"other",slug:"other",title:"Second group"}],loading:false,error:false,retry});
   const tab=screen.getByRole("tab",{name:"Events"});fireEvent.keyDown(tab,{key:"ArrowRight"});fireEvent.keyDown(screen.getByRole("tab",{name:"Offers"}),{key:"ArrowRight"});
   expect(screen.getByRole("tab",{name:"Scenes"})).toHaveFocus();expect(screen.getByRole("link",{name:"Explore"})).toHaveAttribute("href","/scenes/food-lovers");
   expect(screen.getByRole("tabpanel")).toHaveTextContent("Food lovers");expect(screen.queryByText(/Private group|Draft group|Second group|Legacy mission/)).not.toBeInTheDocument();expect(state.missionEnabled).toBe(false);expect(state.missionRefetch).not.toHaveBeenCalled();
 });
 it("keeps Scene loading, empty and retry distinct and retries the original Scene source only",()=>{
   const retry=vi.fn(),scene={id:"s",slug:"stale",title:"Stale scene",city:"Kingston",image_url:null,visibility:"public" as const,status:"active" as const};
   hero({items:[scene],loading:true,error:false,retry});fireEvent.click(screen.getByRole("tab",{name:"Scenes"}));expect(screen.getByRole("status")).toBeInTheDocument();expect(screen.queryByText("Stale scene")).not.toBeInTheDocument();cleanup();
   hero({items:[scene],loading:false,error:true,retry});fireEvent.click(screen.getByRole("tab",{name:"Scenes"}));expect(screen.getByRole("status")).toHaveTextContent("couldn’t load");expect(screen.queryByText("Stale scene")).not.toBeInTheDocument();fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(retry).toHaveBeenCalledOnce();expect(state.missionRefetch).not.toHaveBeenCalled();cleanup();
   hero({items:[],loading:false,error:false,retry});fireEvent.click(screen.getByRole("tab",{name:"Scenes"}));expect(screen.getByRole("link")).toHaveAttribute("href","/scenes");expect(screen.getByRole("tabpanel")).toHaveTextContent("Nothing available");
 });
 it("uses only eligible direct offers and distinguishes error from empty",()=>{
   state.offers=[{id:"expired",title:"Expired fixture",status:"active",starts_at:"2020-01-01",ends_at:"2021-01-01",quantity_reserved:0,quantity_redeemed:0,reward_type:"coupon",fulfillment_type:"code",offer_distributions:[{channel:"direct",trigger_event:"claim",is_active:true}]},{id:"active",title:"Active fixture",status:"active",starts_at:"2020-01-01",quantity_reserved:0,quantity_redeemed:0,reward_type:"coupon",fulfillment_type:"code",offer_distributions:[{channel:"direct",trigger_event:"claim",is_active:true}]}];
   hero();fireEvent.click(screen.getByRole("tab",{name:"Offers"}));
   expect(screen.getByRole("link",{name:"View offer"})).toHaveAttribute("href","/offers/active");expect(screen.queryByText("Expired fixture")).not.toBeInTheDocument();cleanup();state.error=true;hero();fireEvent.click(screen.getByRole("tab",{name:"Offers"}));expect(screen.getByRole("status")).toHaveTextContent("couldn’t load");expect(screen.queryByText("Active fixture")).not.toBeInTheDocument();
 });
});
