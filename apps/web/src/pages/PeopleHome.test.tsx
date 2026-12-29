import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { translations } from "@/i18n/translations";
import PeopleHome, { memberMomentDate } from "./PeopleHome";
import type { CanonicalMoment } from "@/services/moment-feed";
import { participantReceipt } from "@/components/people/MemberJourneyGuide";
import type { ActivationReceipt } from "@/lib/stakeholder-activation";

const state = vi.hoisted(() => ({
  activeRole: "participant",
  city: { id: "kingston", name: "Kingston & St. Andrew" },
  error: false,
  homeError:false,
  homeLoading:false,
  fetching: false,
  retry: vi.fn(),
  moments: [] as Array<Record<string, unknown>>,
  progress: null as ActivationReceipt | null,
  progressError: false,
  progressLoading: false,
  progressRetry: vi.fn(),
  progressQueries: [] as string[],
  card: {perks:[],benefits:[],used:[]} as {perks:any[];benefits:any[];used:any[]},
  cardError: false,
  cardLoading: false,
  cardRetry: vi.fn(),
  locale: "en" as "en"|"es-419"|"pt-BR",

}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "synthetic-member-fixture", email: "alex@example.invalid" }, profile: { full_name: "Alex Morgan" }, activeRole: state.activeRole, roles: [state.activeRole] }) }));
vi.mock("@/contexts/MarketContext", () => ({ useMarket: () => ({ city: state.city }) }));
vi.mock("@/hooks/usePeopleExperience", () => ({ useMyPromoCard: () => ({data:state.card,isLoading:state.cardLoading,isError:state.cardError,isFetching:false,refetch:state.cardRetry}), useExperienceHome: () => ({ data: state.homeError || state.homeLoading ? undefined : { communities: [], card: {} }, isLoading: state.homeLoading, isError: state.homeError }) }));
vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {...actual,useQuery:({ queryKey }: {queryKey:string[]})=>{
    if (queryKey[0].startsWith("movement-feed")) return {data:[],isLoading:false,isError:false};
    state.progressQueries.push(queryKey[0]);
    return {data:state.progress,isError:state.progressError,isLoading:state.progressLoading,isFetching:false,refetch:state.progressRetry};
  }};
});
vi.mock("@/lib/stakeholder-activation",()=>({loadActivation:vi.fn()}));
vi.mock("@/hooks/useCanonicalMomentFeed", () => ({ useCanonicalMomentFeed: () => ({ data: { moments: state.moments }, isLoading: false, isError: state.error, isFetching: state.fetching, refetch: state.retry }) }));
vi.mock("@/hooks/useContentDistribution", () => ({ useContentDrops: () => ({ data: [] }) }));
vi.mock("@/components/discovery/FindOrAskDemandRail", () => ({ FindOrAskDemandRail: () => null }));
vi.mock("@/components/SaveButton", () => ({ SaveButton: () => null }));
vi.mock("@/hooks/usePublicContentDirectory",()=>({usePublicContentDirectory:()=>({data:[],isLoading:false,isError:false})}));
vi.mock("@/hooks/useOffers", () => ({ usePublicOffers: () => ({data:[],isLoading:false,isError:false}) }));
vi.mock("@/hooks/useListingDiscoveryPolls", () => ({ useListingDiscoveryPolls: () => ({data:[],isLoading:false,isError:false}) }));
vi.mock("@/hooks/useScenes", () => ({ useScenes: () => ({data:[],isLoading:false,isError:false}) }));
vi.mock("@/lib/marketing-attribution", () => ({ trackGrowthEvent: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase:{} }));
vi.mock("@/components/discovery/FindOrAskEntry", () => ({ FindOrAskEntry: () => <input aria-label="Find or ask" /> }));
vi.mock("@/i18n/I18nContext", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/i18n/I18nContext")>();
  const t = (key: keyof typeof translations.en, vars: Record<string, string> = {}) => (translations[state.locale][key] || key).replace(/\{\{(\w+)\}\}/g, (_, name) => vars[name] || name);
  return { ...actual, useI18n: () => ({ t, locale: state.locale }), translate: t, useLocalizedText: () => (key: string, vars?: Record<string, string | number>) => actual.translate(key, vars, state.locale) };
});
vi.mock("@/components/promorang/SignatureObjects", () => ({ PromoCardFace: () => null, TicketPass: () => null, PaperReceipt: () => null }));
vi.mock("@/components/people/ExperienceShell", () => ({
  ExperienceShell: ({ hero, children }: { hero?: React.ReactNode; children: React.ReactNode }) => <main>{hero}{children}</main>,
  QuietEmpty: ({ title, copy, action }: { title: string; copy: string; action?: React.ReactNode }) => <div><h3>{title}</h3><p>{copy}</p>{action}</div>,
  WorldInvitationCard: () => null,
}));

beforeEach(() => {
  state.activeRole = "participant";
  state.error = false;
  state.homeError=false;state.homeLoading=false;
  state.fetching = false;
  state.retry.mockClear();
  state.progress=null;state.progressError=false;state.progressLoading=false;state.progressRetry.mockClear();state.progressQueries.length=0;
  state.card={perks:[],benefits:[],used:[]};state.cardError=false;state.cardLoading=false;state.cardRetry.mockClear();
  state.locale="en";

  state.city = { id: "kingston", name: "Kingston & St. Andrew" };
  state.moments = [
    { id: "kingston-music", title: "Kingston music", location: "Dulce Lounge, Kingston", starts_at: "2099-10-16T23:00:00Z", effective_ends_at: "2099-10-17T03:00:00Z", lifecycle: "upcoming" },
    { id: "miami-music", title: "Miami music", location: "Miami", starts_at: "2099-10-16T23:00:00Z", effective_ends_at: "2099-10-17T03:00:00Z", lifecycle: "upcoming" },
    { id: "ended", title: "Ended event", location: "Kingston", starts_at: "2026-10-14T23:00:00Z", effective_ends_at: "2026-10-15T03:00:00Z", lifecycle: "recently_ended" },
  ];
});

describe("participant dashboard", () => {
  it("shows Kingston listings under the composite city label and excludes remote or ended events", () => {
    render(<MemoryRouter><PeopleHome /></MemoryRouter>);
    const calendar = document.querySelector('[aria-labelledby="movement-feed-title"]') as HTMLElement;
    expect(within(calendar).getByRole("link", { name: /Kingston music/ })).toHaveAttribute("href", "/moments/kingston-music");
    expect(within(calendar).queryByText("Miami music")).not.toBeInTheDocument();
    expect(within(calendar).queryByText("Ended event")).not.toBeInTheDocument();
    expect(calendar.querySelector(".participation-row--artwork img")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level:1 })).toHaveTextContent("Alex");
  });
  it("keeps independent local feed inventory visible when the private home read is unavailable or pending",()=> {
    state.homeError=true;
    const {rerender}=render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(screen.getByRole("link",{name:/Kingston music/})).toBeInTheDocument();
    state.homeError=false;state.homeLoading=true;
    rerender(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(screen.getByRole("link",{name:/Kingston music/})).toBeInTheDocument();
  });
  it("uses the selected market when the visitor changes cities", () => {
    state.city = { id: "miami", name: "Miami" };
    render(<MemoryRouter><PeopleHome /></MemoryRouter>);
    expect(screen.getByRole("link", { name: /Miami music/ })).toBeInTheDocument();
    expect(screen.queryByText("Kingston music")).not.toBeInTheDocument();
  });
  it("lets the user retry a calendar failure and disables retry during the request", () => {
    state.error = true;
    const { rerender } = render(<MemoryRouter><PeopleHome /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(state.retry).toHaveBeenCalledOnce();
    state.fetching = true;
    rerender(<MemoryRouter><PeopleHome /></MemoryRouter>);
    expect(screen.getByRole("button", { name: /trying/i })).toBeDisabled();
  });
});

const started = "2026-10-01T12:00:00Z", first = "2026-10-02T12:00:00Z", repeat = "2026-10-03T12:00:00Z";
const receipt = (extra:Partial<ActivationReceipt> = {}):ActivationReceipt => ({
  role:"participant",objective:"discover",source:"direct",started_at:started,setup:false,first_at:null,repeat_at:null,...extra
});
const guide = () => document.querySelector(".member-journey") as HTMLElement;
describe("one verified next action on member Today",()=>{
  it("prioritizes actual ready access over a local event and never prints private code",()=>{
    state.card.benefits=[{id:"issued-1",title:"Fixture meal perk",fulfillmentState:"claimed",fulfillmentType:"code",redemptionCode:"PRIVATE-FIXTURE"}];
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByText("Fixture meal perk")).toBeInTheDocument();
    expect(within(guide()).getByText("Ready on your PromoCard")).toBeInTheDocument();
    expect(within(guide()).getByRole("link",{name:"Review your access"})).toHaveAttribute("href","/card#use-this");
    expect(within(guide()).queryByText("PRIVATE-FIXTURE")).toBeNull();
    expect(within(guide()).getAllByRole("link")).toHaveLength(1);
    const calendar = document.querySelector(".participation-feed--unified")!;
    expect(calendar.compareDocumentPosition(guide()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("labels a pending issuance as saved, not ready",()=>{
    state.card.perks=[{id:"pending-1",title:"Fixture item",fulfillmentState:"fulfillment_pending",fulfillmentType:"shipping"}];
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByText("Saved on your PromoCard")).toBeInTheDocument();
    expect(within(guide()).queryByText("Ready on your PromoCard")).toBeNull();
  });
  it("renders only recorded first/repeat receipt dates; does not promote setup into completion",()=>{
    state.progress=receipt({setup:true,first_at:first,repeat_at:repeat});
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(guide().querySelector("details")).not.toHaveAttribute("open");
    fireEvent.click(within(guide()).getByText("Your activation progress"));
    expect(guide().querySelector("details")).toHaveAttribute("open");
    expect(within(guide()).getByText("First recorded result")).toBeInTheDocument();
    expect(within(guide()).getByText("Another recorded result")).toBeInTheDocument();
    expect(guide().querySelector("time[datetime='"+first+"']")).toBeTruthy();
    expect(guide().querySelector("time[datetime='"+repeat+"']")).toBeTruthy();
    expect(within(guide()).queryByText("Setup complete")).toBeNull();
  });
  it("does not occupy the feed with a successful empty goal or a duplicate current event",()=>{
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(guide()).toBeNull();
    expect(screen.queryByText("No tracked goal is recorded yet.")).not.toBeInTheDocument();
    expect(screen.getByRole("link", {name:/Kingston music/})).toHaveAttribute("href","/moments/kingston-music");
  });
  it("opens an existing contribution path when there is no eligible Moment",()=>{
    state.moments=[];
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByRole("link",{name:"Ask or post"})).toHaveAttribute("href","/demand?ask=1");
    expect(within(guide()).getByText("What would you like to do?")).toBeInTheDocument();
    expect(guide().querySelector("details")).toBeNull();
  });
  it.each([["es-419","Pregunta o publica"],["pt-BR","Pergunte ou publique"]] as const)("provides the same localized contribution route in %s", (locale,label)=>{
    state.locale=locale;state.moments=[];
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByRole("link",{name:label})).toHaveAttribute("href","/demand?ask=1");
  });
  it("excludes expired and completed records from the photo rail",()=>{
    state.moments.push({id:"expired",title:"Expired inventory",location:"Kingston",starts_at:"2026-10-14T23:00:00Z",effective_ends_at:"2026-10-15T03:00:00Z",lifecycle:"upcoming"});
    state.moments.push({id:"completed",title:"Completed record",location:"Kingston",starts_at:"2099-10-14T23:00:00Z",effective_ends_at:"2099-10-15T03:00:00Z",lifecycle:"completed"});
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(screen.queryByText("Expired inventory")).not.toBeInTheDocument();
    expect(screen.queryByText("Completed record")).not.toBeInTheDocument();
  });
  it("a recorded access goal without holdings leads to browse offers, not a claim",()=>{
    state.progress=receipt({objective:"access",setup:true});
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByRole("link")).toHaveAttribute("href","/discover?tab=perks");
    expect(within(guide()).getAllByText("Not yet recorded")).toHaveLength(2);
  });
  it("failed progress or Card reads provide honest retries; cached receipt/code never becomes current readiness",()=>{
    state.progress=receipt({first_at:first});
    state.progressError=true;
    state.card.perks=[{id:"stale",title:"Stale fixture",fulfillmentState:"claimed",fulfillmentType:"code",redemptionCode:"STALE-PRIVATE"}];
    state.cardError=true;
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByText("Your recorded progress could not be loaded.")).toBeInTheDocument();
    expect(within(guide()).getByText("Your PromoCard access could not be checked.")).toBeInTheDocument();
    expect(within(guide()).queryByText("Stale fixture")).toBeNull();
    expect(guide().querySelector("time")).toBeNull();
    within(guide()).getAllByRole("button",{name:"Try again"}).forEach(button=>fireEvent.click(button));
    expect(state.cardRetry).toHaveBeenCalledOnce();
    expect(state.progressRetry).toHaveBeenCalledOnce();
  });
  it("preview does not initiate a private receipt lookup or show live holdings",()=>{
    state.progress=receipt({first_at:first});
    state.card.perks=[{id:"live",title:"Private fixture",fulfillmentState:"claimed",fulfillmentType:"code",redemptionCode:"PRIVATE"}];
    render(<MemoryRouter initialEntries={["/app-preview"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByText("Personal progress is not shown here.")).toBeInTheDocument();
    expect(state.progressQueries).not.toContain("participant-activation-receipt");
    expect(within(guide()).queryByText("Private fixture")).toBeNull();
  });
  it.each([["es-419","Tu próximo paso"],["pt-BR","Seu próximo passo"]] as const)("localized next step in %s", (locale,label)=>{
    state.locale=locale;
    state.card.benefits=[{id:"localized-perk",title:"Fixture access",fulfillmentState:"claimed",fulfillmentType:"code"}];
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(within(guide()).getByText(label)).toBeInTheDocument();
  });
  it("rejects malformed participant receipt dates or unrecognized objective and ignores other roles",()=>{
    const now=Date.parse("2026-10-04T12:00:00Z");
    expect(participantReceipt([receipt({role:"merchant"})],now)).toBeNull();
    expect(participantReceipt([receipt({objective:"access",first_at:first,repeat_at:repeat})],now)?.first_at).toBe(first);
    expect(()=>participantReceipt([receipt({first_at:null,repeat_at:repeat})],now)).toThrow();
    expect(()=>participantReceipt([receipt({first_at:"bad"})],now)).toThrow();
    expect(()=>participantReceipt([receipt({objective:"unsupported"})],now)).toThrow();
  });
});

it("preserves imported source label, honest precision and separate share controls in the member row", () => {
  state.moments = [{id:"local-import",title:"Local imported fixture",location:"Kingston",starts_at:"2099-01-02T20:00:00Z",effective_ends_at:"2099-01-03T00:00:00Z",timezone:"America/Jamaica",schedule_precision:"date",lifecycle:"upcoming",content_origin:"imported",reward:"Unverified fixture reward"}];
  render(<MemoryRouter initialEntries={["/today"]}><PeopleHome /></MemoryRouter>);
  const calendar=document.querySelector('[aria-labelledby="movement-feed-title"]') as HTMLElement;
  const link=within(calendar).getByRole("link",{name:/Local imported fixture/});
  expect(link).toHaveAttribute("href","/moments/local-import");
  expect(link.textContent).toContain("External listing");
  expect(link.textContent).not.toMatch(/\d+:\d{2}/);
  expect(link.textContent).not.toContain("Unverified fixture reward");
  expect(within(link).queryByRole("button")).toBeNull();
  expect(within(calendar).getByRole("button",{name:/share/i})).toBeTruthy();
});
it("never invents time precision for date-only imported, unknown-zone or malformed schedule",()=>{
  const item = {starts_at:"2030-01-02T20:00:00Z",timezone:"America/Jamaica",content_origin:"imported",schedule_precision:"date"} as CanonicalMoment;
  expect(memberMomentDate(item,"en")).not.toMatch(/\d+:\d{2}/);
  expect(memberMomentDate({...item,schedule_precision:"exact"},"en")).toMatch(/3:00 PM/);
  expect(memberMomentDate({...item,schedule_precision:"exact",timezone:null},"en")).not.toMatch(/\d+:\d{2}/);
  expect(memberMomentDate({...item,timezone:"invalid-zone"},"en")).toBe("");
  expect(memberMomentDate({...item,starts_at:"invalid"},"en")).toBe("");
});
describe("operator Today uses an actionable role-specific workspace",()=>{
  it.each([
    ["creator","Creator","Browse opportunities","/earn"],
    ["host","Host","Create Moment","/create/moment"],
    ["merchant","Merchant","Open inventory","/stock"],
    ["brand","Brand","Open campaign planner","/create/campaign"],
    ["agency","Agency","Open client workspace","/dashboard?view=studio&tab=clients"],
    ["promoter","Promoter","Browse opportunities","/earn"],
    ["marketing","Marketing","Open campaign planner","/create/campaign"],
    ["admin","Admin","Open admin","/admin?tab=command"],
  ])("shows the actual %s workspace with one primary task", (role, title, label, href)=>{
    state.activeRole=role;render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(screen.getByRole("heading",{level:1,name:title})).toBeVisible();
    expect(screen.getByRole("link",{name:label})).toHaveAttribute("href",href);
    expect(document.querySelectorAll(".operator-today-primary")).toHaveLength(1);
    expect(screen.queryByText(/you get paid after/i)).toBeNull();
    expect(screen.queryByText(/turn a release into a real move/i)).toBeNull();
    expect(document.querySelector(".member-movement")).toBeNull();
  });
  it("keeps tools available when operator data fails",()=>{
    state.activeRole="merchant";state.homeError=true;
    render(<MemoryRouter initialEntries={["/today"]}><PeopleHome/></MemoryRouter>);
    expect(screen.getByRole("link",{name:"Open inventory"})).toBeVisible();
    expect(screen.getByText("Workspace activity is unavailable. You can still open the tools.",{exact:false})).toBeVisible();
  });
  it("ignores role query on live routes and honors explicit participant view",()=>{
    state.activeRole="creator";const view=render(<MemoryRouter initialEntries={["/today?role=brand"]}><PeopleHome/></MemoryRouter>);
    expect(screen.getByRole("heading",{level:1,name:"Creator"})).toBeVisible();
    view.unmount();render(<MemoryRouter initialEntries={["/dashboard?view=people"]}><PeopleHome/></MemoryRouter>);
    expect(document.querySelector(".member-movement")).not.toBeNull();
  });
});
