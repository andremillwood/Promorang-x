import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { translations } from "@/i18n/translations";
import type { Discovery } from "@promorang/shared";
import type { CanonicalMoment } from "@/services/moment-feed";
import PublicMarketHome, { publicHomeMomentDate } from "./PublicMarketHome";

const account = vi.hoisted(()=>({user:null as null | {id:string},loading:false}));
const inventory = vi.hoisted(() => ({ moments: [] as CanonicalMoment[], places: [] as Discovery[], loading: false, placesError: false, scenes: [] as { id: string; slug: string; title: string; description: string; visibility?:string; status?:string; city?:string }[], error: false }));

vi.mock("@tanstack/react-query", () => ({ useQuery: () => ({ data: [], isFetching: false, isError: false }) }));
vi.mock("@/hooks/useOffers", () => ({ usePublicOffers: () => ({ data: [], isLoading: false, isError: false }) }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: account.user,loading:account.loading }) }));
vi.mock("@/contexts/MarketContext", () => ({ useMarket: () => ({ city: { id: "kingston", name: "Kingston & St. Andrew" }, country: { slug: "jamaica" } }) }));
vi.mock("@/hooks/useCanonicalMomentFeed", () => ({ useCanonicalMomentFeed: () => ({ data: { moments: inventory.moments }, isLoading: inventory.loading, isError: inventory.error, refetch: vi.fn() }) }));
vi.mock("@/hooks/useDiscoveries", () => ({ useDiscoveries: () => ({ data: inventory.places, isLoading: false, isError: inventory.placesError, refetch: vi.fn() }) }));
vi.mock("@/hooks/useScenes", () => ({ useScenes: () => ({ data: inventory.scenes, isLoading: false }) }));
vi.mock("@/hooks/useDiscoveryDemand", () => ({ useDiscoveryDemand: () => ({ inbox: { questions: [] }, isLoading: false }) }));
vi.mock("@/components/discovery/FindOrAskEntry", () => ({ FindOrAskEntry: () => <input aria-label="Find or ask" /> }));
vi.mock("@/components/participant/ParticipantShare", () => ({ ParticipantShare: ({ title }: { title: string }) => <button type="button" aria-label={`Share ${title}`}>Share</button> }));
vi.mock("@/i18n/I18nContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/i18n/I18nContext")>();
  return { ...actual, useLocalizedText: () => (key: string, vars?: Record<string, string | number>) => actual.translate(key, vars, "en"), useI18n: () => ({ locale: "en", t: (key: keyof typeof translations.en, vars: Record<string, string> = {}) => translations.en[key].replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] || name) }) };
});

beforeEach(() => { account.user=null;account.loading=false; inventory.scenes = []; inventory.moments = []; inventory.places = []; inventory.loading = false; inventory.placesError = false; inventory.error = false; });
beforeAll(() => vi.stubGlobal("ResizeObserver", class { observe() {} disconnect() {} }));
afterAll(() => vi.unstubAllGlobals());

describe("public entrance", () => {
  it("surfaces Kingston listings under the composite city label and excludes other cities", () => {
    inventory.moments = [
      { id: "local", title: "Kingston live music", location: "Dulce Lounge, Kingston", lifecycle: "upcoming", starts_at: "2099-10-15T20:00:00Z", effective_ends_at: "2099-10-16T04:00:00Z" },
      { id: "away", title: "Miami music", location: "Miami", lifecycle: "upcoming", starts_at: "2099-10-15T20:00:00Z", effective_ends_at: "2099-10-16T04:00:00Z" },
    ] as CanonicalMoment[];
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    expect(document.querySelector(".home-opportunities")).toHaveTextContent("Kingston live music");
    expect(screen.queryByText("Miami music")).not.toBeInTheDocument();
  });
  it("provides a distinct next step for each stakeholder after the public inventory", () => {
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    for (const href of ["/scenes", "/for-merchants", "/for-creators", "/for-brands", "/hosting", "/for-communities", "/for-agencies"]) {
      expect(document.querySelector(`.public-home-first a[href="${href}"]`)).toBeInTheDocument();
    }
    const paths = screen.getByRole("heading", { name: "Good things happen when people show up." });
    const request = screen.getByRole("heading", { name: "Make your next plan worth it." });
    expect(request.compareDocumentPosition(paths) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("preserves source precision and offers a guest direct detail link with a separate share action", () => {
    const moment = { id: "imported", title: "Local festival", location: "Kingston", lifecycle: "upcoming", starts_at: "2099-10-15T20:00:00Z", effective_ends_at: "2099-10-16T04:00:00Z", content_origin: "imported", schedule_precision: "date", timezone: "America/Jamaica" } as CanonicalMoment;
    expect(publicHomeMomentDate(moment, "en")).not.toMatch(/\d+:\d+/);
    expect(publicHomeMomentDate({ ...moment, schedule_precision: "exact" }, "en")).toMatch(/3:00/);
    inventory.moments = [moment];
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    const event = document.querySelector("#moments a[href='/moments/imported']");
    expect(event).toBeInTheDocument();
    expect(event).toHaveClass("participation-row--artwork");
    expect(event).toHaveTextContent("View details");
    expect(event?.querySelector("button")).toBeNull();
    expect(document.querySelector("#moments button[aria-label='Share Local festival']")).toBeInTheDocument();
  });
  it("does not present a failed request as an empty market", () => {
    inventory.error = true;
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    expect(screen.getByText("We couldn’t load listings for this area.")).toBeInTheDocument();
    expect(screen.queryByText("Find your next thing in Kingston & St. Andrew.")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Try again" }).length).toBeGreaterThan(0);
  });
  it("keeps the sparse inventory state when only shared-interest groups exist", () => {
    inventory.scenes = [{ id: "group-1", slug: "food-lovers", title: "Food lovers", description: "Local food interests" }];
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    const sparse = screen.getByText("Find your next thing in Kingston & St. Andrew.");
    const group = screen.getByRole("heading", { name: "Food lovers" });
    expect(sparse.compareDocumentPosition(group) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: /Food lovers/ })).toHaveAttribute("href", "/scenes/food-lovers");
  });
  it("puts real upcoming Moment artwork and details before any failed sibling inventory notice", () => {
    inventory.placesError = true;
    inventory.moments = [{ id: "event", title: "Sample local event", location: "Kingston", venue_name: "Sample venue", lifecycle: "upcoming", starts_at: "2099-10-15T20:00:00Z", effective_ends_at: "2099-10-16T04:00:00Z", timezone: "America/Jamaica", schedule_precision: "exact" }] as CanonicalMoment[];
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    const moment = document.querySelector("#moments a[href='/moments/event']")!;
    const notice = screen.getByText("We couldn’t load listings for this area.");
    expect(moment.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Upcoming Events" })).toBeInTheDocument();
    expect(moment).toHaveTextContent("Sample venue");
    expect(moment).toHaveTextContent("Oct 15");
    expect(moment.querySelector('[data-image-source="illustrative"]')).toBeInTheDocument();
    expect(moment.querySelector('[data-image-label="illustrative"]')).toBeInTheDocument();
    expect(moment.querySelector("button")).toBeNull();
    expect(screen.queryByText("Find your next thing in Kingston & St. Andrew.")).not.toBeInTheDocument();
  });
  it("prioritizes a real place if the Moment feed has no eligible records", () => {
    inventory.places = [{ id: 123, slug: "sample-place", title: "Sample place", category: "food", city: "Kingston", country: "Jamaica", cover_image: "https://example.com/photo.jpg", verification_status: "approved" }] as Discovery[];
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    expect(document.querySelector("#moments")).toBeNull();
    const place = document.querySelector("#discoveries a[href='/discoveries/sample-place']")!;
    expect(place).toHaveTextContent("Sample place");
    expect(place.querySelector('img[data-image-source="uploaded"]')).toBeInTheDocument();
    expect(screen.queryByText("Find your next thing in Kingston & St. Andrew.")).not.toBeInTheDocument();
    expect(place.compareDocumentPosition(document.querySelector(".acquisition-request-section")!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("does not substitute a false empty market while inventory is loading", () => {
    inventory.loading = true;
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    expect(screen.queryByText("Find your next thing in Kingston & St. Andrew.")).not.toBeInTheDocument();
    expect(document.querySelector(".public-home-notice[role='status']")).toBeInTheDocument();
    expect(document.querySelector("#moments")).toBeNull();
  });
  it("offers a persuasive guest entry and preserves the truthful sparse state", () => {
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Make more of life.");
    expect(screen.queryByText("Go out. Discover more.")).not.toBeInTheDocument();
    expect(document.querySelector(".public-home-market")).toBeNull();
    expect(document.querySelector(".public-home-primary")).toBeNull();
    expect(document.querySelectorAll(".public-home-categories a")).toHaveLength(4);
    expect(screen.getByText("Find your next thing in Kingston & St. Andrew.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /start.*scene/i })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Make your next plan worth it." })).toBeInTheDocument();
    // AppLayout owns public navigation; this page must not add a second bar.
    expect(screen.queryByRole("navigation", { name: "Primary navigation" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Get your PromoCard" })).toHaveLength(2);
    expect(screen.getAllByRole("link", { name: "Get your PromoCard" }).every(a=>a.getAttribute("href")==="/auth?mode=signup&role=participant&next=/card")).toBe(true);
    expect(screen.getByText(/physical card availability is not implied/)).toBeInTheDocument();
  });
});

it("uses one hero highlight on desktop and retains complete local inventory", () => {
  const original = window.matchMedia;
  Object.defineProperty(window,"matchMedia",{ configurable:true,value:(query:string)=>({matches:query==="(min-width: 1024px)",media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()}) });
  inventory.moments = [{id:"desktop",title:"Desktop Moment",location:"Kingston",lifecycle:"upcoming",starts_at:"2099-10-15T20:00:00Z",effective_ends_at:"2099-10-16T04:00:00Z"}] as CanonicalMoment[];
  try {
    render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
    expect(screen.getByRole("heading",{level:1})).toHaveAccessibleName("Make more of life.");
    expect(document.querySelector("#moments")).toHaveTextContent("Desktop Moment");
    expect(document.querySelector(".acquisition-hero-photo img")).toBeInTheDocument();
    expect(screen.getByText("Discover what’s happening in Kingston & St. Andrew.")).toBeInTheDocument();
    expect(document.querySelector(".acquisition-hero .home-opportunities")).toHaveTextContent("Desktop Moment");
    expect(document.querySelectorAll(".home-opportunities")).toHaveLength(1);
    expect(document.querySelector(".home-opportunity-controls")).toBeNull();
    expect(document.querySelector(".acquisition-highlight-tabs button[aria-selected=true]")).toHaveTextContent("Events");
  } finally { Object.defineProperty(window,"matchMedia",{configurable:true,value:original}); }
});

it("opens a voluntarily activated, labeled interactive preview without stacking it on the acquisition page",()=>{
 render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
 expect(document.querySelector("[data-experience-preview]")).toBeNull();
 const trigger=screen.getByRole("button",{name:"See how PROMORANG works"});
 fireEvent.click(trigger);const modal=screen.getByRole("dialog");
 expect(modal.querySelector("[data-experience-preview]")).toBeInTheDocument();
 expect(screen.getByText(/Example only/)).toBeInTheDocument();
 expect(modal.querySelector('a[href="/how-it-works"]')).toBeInTheDocument();
 fireEvent.keyDown(modal,{key:"Escape"});expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
it("keeps the installed PWA focused on use, not acquisition education",()=>{
  const original=window.matchMedia;
  Object.defineProperty(window,"matchMedia",{configurable:true,value:(query:string)=>({matches:query==="(display-mode: standalone)",media:query,addEventListener:vi.fn(),removeEventListener:vi.fn()})});
  try {render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);expect(document.querySelector("[data-experience-preview]")).toBeNull();expect(document.querySelector(".acquisition-hero")).toBeNull();expect(document.querySelector("#ask")).toBeInTheDocument();}
  finally {Object.defineProperty(window,"matchMedia",{configurable:true,value:original});}
});
it("does not insert acquisition education into the signed-in experience",()=>{
  account.user={id:"test-account"};
  render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
  expect(document.querySelector("[data-experience-preview]")).toBeNull();
  expect(document.querySelector(".acquisition-hero")).toBeNull();
  expect(document.querySelector("#ask")).toBeInTheDocument();
});

it("does not flash acquisition while identity hydrates",()=>{
  account.loading=true;
  const {container}=render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
  expect(container.querySelector("[data-experience-preview]")).toBeNull();
  expect(container.querySelector(".acquisition-hero")).toBeNull();
});


it("introduces the tangible card and editorial value loop before local inventory and preserves distinct action paths",()=>{
  inventory.moments = [{id:"verified",title:"Verified local fixture",location:"Kingston",lifecycle:"upcoming",starts_at:"2099-10-15T20:00:00Z",effective_ends_at:"2099-10-16T04:00:00Z"}] as CanonicalMoment[];
  render(<MemoryRouter><PublicMarketHome /></MemoryRouter>);
  const sequence=[".acquisition-hero",".acquisition-card-feature",".acquisition-benefits","#feed-start","#moments",".acquisition-request-section",".acquisition-partners",".acquisition-close"];
  for(let i=1;i<sequence.length;i++){
    const earlier=document.querySelector(sequence[i-1])!;
    const later=document.querySelector(sequence[i])!;
    expect(earlier.compareDocumentPosition(later)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
  expect(screen.getByText(/Promotion \+ boomerang/)).toHaveTextContent("Participation does not automatically earn a reward.");
  expect(document.querySelector(".acquisition-return-sequence")).toHaveTextContent("DiscoverParticipateKeep what matters");
  expect(document.querySelector(".acquisition-return-loop")).toBeNull();
  expect(screen.getAllByRole("link",{name:"Explore what’s happening"}).every(link=>link.getAttribute("href")==="/discover")).toBe(true);
  expect(document.querySelector("#moments a[href='/moments/verified']")).toBeInTheDocument();
  expect(screen.getByRole("heading",{level:1})).toBeInTheDocument();
});

it("keeps acquisition copy complete in supported locales without display-text fallback",async()=>{
  const {publicAcquisitionCopy}=await import("@/i18n/public-acquisition-copy");
  const shape=(v:unknown):unknown=>typeof v==="string"?Boolean(v.trim()):Array.isArray(v)?v.map(shape):Object.fromEntries(Object.entries(v as Record<string,unknown>).map(([k,x])=>[k,shape(x)]));
  const expected=shape(publicAcquisitionCopy.en);
  for(const locale of ["es-419","pt-BR"] as const){
    expect(shape(publicAcquisitionCopy[locale])).toEqual(expected);
    expect(publicAcquisitionCopy[locale].headline).not.toBe(publicAcquisitionCopy.en.headline);
    expect(publicAcquisitionCopy[locale].localCopy).toContain("{market}");
  }
});


it("uses the existing public market Scene source in the browser hero without replacing the local directory",()=>{
 inventory.scenes=[{id:"local-scene",slug:"food-group",title:"Food group fixture",description:"A shared interest",visibility:"public",status:"active",city:"Kingston"}];
 render(<MemoryRouter><PublicMarketHome/></MemoryRouter>);
 expect(document.querySelector("#scenes a[href='/scenes/food-group']")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("tab",{name:"Scenes"}));
 expect(document.querySelector(".acquisition-highlight-panel a[href='/scenes/food-group']")).toBeInTheDocument();
 expect(screen.queryByRole("tab",{name:"Missions"})).not.toBeInTheDocument();
 expect(document.querySelectorAll(".home-opportunities")).toHaveLength(1);
});
