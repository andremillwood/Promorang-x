import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import { translations, type Locale } from "@/i18n/translations";
import { commercialRoleCopy } from "@/i18n/commercial-role-copy";
import ForMerchants from "./ForMerchants";
import ForBrands from "./ForBrands";

const state = vi.hoisted(()=>({ locale:"en" as Locale, isLoading:false, isError:false, authLoading:false, user:null as null | { id:string }, questions:[] as unknown[] }));
vi.mock("@/i18n/I18nContext",()=>({useLocalizedText:()=>((key:string)=>key),useI18n:()=>({locale:state.locale,t:(key:keyof typeof translations.en, vars:Record<string,string|number>={})=>translations[state.locale][key].replace(/\{\{(\w+)\}\}/g, (_,name)=>String(vars[name]??name))})}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:state.user,loading:state.authLoading})}));
vi.mock("@/contexts/MarketContext",()=>({useMarket:()=>({city:{id:"kingston",name:"Kingston"},country:{slug:"jamaica"}})}));
vi.mock("@/hooks/useDiscoveryDemand",()=>({useDiscoveryDemand:()=>({inbox:{questions:state.questions,city:"Kingston"},isLoading:state.isLoading,isError:state.isError})}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:vi.fn()}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
afterEach(()=>{cleanup();state.locale="en";state.isLoading=false;state.isError=false;state.authLoading=false;state.user=null;state.questions=[]});
const mount=(path="/for-merchants")=>render(<MemoryRouter initialEntries={[path]}>{path.startsWith("/for-brands")?<ForBrands/>:<ForMerchants/>}</MemoryRouter>);
describe("commercial stakeholder entry",()=>{
  it("prioritizes one goal selection and keeps all merchant tools, pilot and preview destinations",()=>{
    const {container}=mount();
    expect(screen.getByRole("link",{name:"Plan an offer"})).toHaveAttribute("href","/business/start?outcome=bring-people-in");
    expect(container.querySelectorAll(".compact-business-primary")).toHaveLength(1);
    expect(container.querySelectorAll(".compact-business-quick li a")).toHaveLength(3);
    expect(within(container.querySelector(".compact-business-quick") as HTMLElement).getByRole("link",{name:"Table bookings"})).toHaveAttribute("href","/merchant/acquisition?kind=table");
    expect(within(container.querySelector(".compact-business-quick") as HTMLElement).getByRole("link",{name:"Add product"})).toHaveAttribute("href","/dashboard/products/add");
    expect(within(container.querySelector(".compact-business-quick") as HTMLElement).getByRole("link",{name:"Coupons"})).toHaveAttribute("href","/merchant/acquisition?kind=coupon");
    expect(screen.getByRole("link",{name:"See all business goals"})).toHaveAttribute("href","/business/start");
    expect(container.querySelectorAll("#business-tools a")).toHaveLength(10);
    expect(container.querySelector('a[href="/promocard-preview.html"]')).not.toBeNull();
    expect(container.querySelector('a[href="/offers"]')).toHaveTextContent("Browse offers");
    expect(screen.getByRole("link",{name:"See what people want"})).toHaveAttribute("href","/discover?tab=wants");
    expect(screen.getByText("No requests displayed right now.")).toBeVisible();
    expect(screen.getByText("Illustrative photo")).toBeVisible();
    const fees=container.querySelector(".compact-business-fees") as HTMLDetailsElement;
    expect(fees.open).toBe(false); fees.open=true;
    expect(within(fees).getByText(/J\$500 \/ accepted lead/)).toBeVisible();
    for(const goal of ["bring-people-in","quiet-period","move-this","bring-back","launch","learn-demand"]) expect(container.querySelector(`a[href="/business/start?outcome=${goal}"]`)).not.toBeNull();
    const resources=container.querySelector(".commercial-role-resources") as HTMLDetailsElement;
    expect(resources.open).toBe(false);
    resources.open=true;
    const pilot=container.querySelector(".compact-business-pilot") as HTMLDetailsElement;
    expect(pilot.open).toBe(false);
    pilot.open=true;
    expect(within(pilot).getByText(/not actual sales/)).toBeVisible();
    fireEvent.click(within(pilot).getByRole("button",{name:"25"}));
    expect(within(pilot).getByText("J$30,000")).toBeVisible();
  });
  it("keeps distinct brand links, role terms and no merchant calculator",()=>{
    const {container}=mount("/for-brands");
    expect(container.querySelectorAll(".compact-business-primary")).toHaveLength(1);
    expect(container.querySelectorAll("#business-tools a")).toHaveLength(9);
    expect(container.querySelector('a[href="/sponsor-opportunities"]')).not.toBeNull();
    expect(container.querySelector('a[href="/what-is-promorang"]')).not.toBeNull();
    expect(container.querySelector(".compact-business-pilot")).toBeNull();
    const fees=container.querySelector(".compact-business-fees") as HTMLDetailsElement;
    expect(fees.open).toBe(false); fees.open=true;
    expect(within(fees).getByText(/15%/)).toBeVisible();
    expect(within(fees).getByText(/J\$5,000 monthly/)).toBeVisible();
    expect(screen.getByRole("link",{name:"Plan a trial"})).toHaveAttribute("href","/business/start?outcome=try-it");
    expect(within(container.querySelector(".compact-business-quick") as HTMLElement).getByRole("link",{name:"Sponsor pricing"})).toHaveAttribute("href","/business/billing?tab=sponsor");
    expect(within(container.querySelector(".compact-business-quick") as HTMLElement).getByRole("link",{name:"Request quote"})).toHaveAttribute("href","/contact?service=campaign");
    for(const goal of ["launch","try-it","move-this","learn-demand","word-of-mouth","bring-back"]) expect(container.querySelector(`a[href="/business/start?outcome=${goal}"]`)).not.toBeNull();
  });
  it.each(["/for-merchants","/for-brands"])("suppresses stale requests on %s through loading and failure",path=>{
    state.questions=[{poll:{id:"synthetic",question:"Craft market (synthetic)"}}];
    state.isLoading=true; const view=mount(path);
    expect(within(view.container.querySelector(".compact-business-demand-state") as HTMLElement).getByRole("status")).toHaveTextContent("Loading public requests");
    expect(screen.queryByText("Craft market (synthetic)")).toBeNull();
    view.unmount(); state.isLoading=false; state.isError=true; mount(path);
    expect(screen.getByRole("alert")).toHaveTextContent("Local demand is temporarily unavailable.");
    expect(screen.queryByText("Craft market (synthetic)")).toBeNull();
  });
  it("preserves public demand-response query encoding",()=>{
    state.questions=[{poll:{id:"synthetic & 1", question:"Craft market (synthetic)"}}];
    const {container}=mount();
    const link=container.querySelector('.compact-business-demand-state a')!;
    expect(link).toHaveTextContent("Respond to request");
    expect(link.getAttribute("href")).toBe("/give?from=want&demand_id=synthetic%20%26%201&want=Craft%20market%20(synthetic)&city=Kingston");
  });
  it("routes name-only venue ownership intent to review, not creation, for both guests and members",()=>{
    const view=mount("/for-merchants?claimVenue=Example%20Venue");
    const link=screen.getByRole("link",{name:"Request venue review"});
    expect(link).toHaveClass("compact-business-primary");
    expect(view.container.querySelector(".compact-business-feature img")).toBeNull();
    expect(link).toHaveAttribute("href","/contact?service=venue-claim");
    expect(screen.getByRole("link",{name:"Find published places"})).toHaveAttribute("href","/discover/venues");
    expect(view.container.querySelector('a[href*="/dashboard/venues/add?name"]')).toBeNull();
    view.unmount(); state.user={id:"synthetic"};
    mount("/for-merchants?claimVenue=Example%20Venue");
    expect(screen.getByRole("link",{name:"Request venue review"})).toHaveAttribute("href","/contact?service=venue-claim");
  });
  it("carries explicit review context only in route state, never in the destination URL",()=>{
    function Probe(){const route=useLocation();return <output data-testid="review-context">{JSON.stringify({path:route.pathname,search:route.search,state:route.state})}</output>}
    render(<MemoryRouter initialEntries={["/for-merchants?claimVenue=Example%20Venue"]}><ForMerchants/><Probe/></MemoryRouter>);
    fireEvent.click(screen.getByRole("link",{name:"Request venue review"}));
    const result=JSON.parse(screen.getByTestId("review-context").textContent!);
    expect(result).toEqual({path:"/contact",search:"?service=venue-claim",state:{venueReviewName:"Example Venue"}});
  });
  it("keeps fee deep links open",()=>{
    const {container}=mount("/for-merchants#business-tools");
    expect((container.querySelector(".compact-business-fees") as HTMLDetailsElement).open).toBe(true);
  });
  it.each(["pt-BR","es-419"] as Locale[])("localizes both stakeholder role headings in %s",locale=>{
    state.locale=locale; const view=mount();
    expect(screen.getByRole("heading",{name:commercialRoleCopy(locale).merchantTitle})).toBeVisible();
    expect(view.container.querySelector('a[href="/promocard-preview.html"]')).toBeNull();
    view.unmount(); mount("/for-brands");
    expect(screen.getByRole("heading",{name:commercialRoleCopy(locale).brandTitle})).toBeVisible();
  });
});

describe("commercial guest illustrations",()=>{
  it.each([["/for-merchants","merchant"],["/for-brands","brand"]])("shows only the selected role after actual tools and demand on %s",(path,role)=>{
    const {container}=mount(path);
    const preview=container.querySelector("[data-experience-preview]")!;
    expect(preview).toHaveAttribute("data-experience-role",role);
    expect(container.querySelector(".compact-business-demand")!.compareDocumentPosition(preview)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(preview.querySelector("a,form,input,canvas,.experience-preview-roles")).toBeNull();
    expect(container.querySelectorAll(".compact-business-primary")).toHaveLength(1);
    fireEvent.click(within(preview as HTMLElement).getByRole("button",{name:/Next step/}));
    expect(within(preview as HTMLElement).getByText("Step 2 of 3")).toBeInTheDocument();
  });
  it.each(["/for-merchants?claimVenue=Example","/for-merchants?business=Example&goal=trial"])("preserves direct merchant intent without acquisition distraction: %s",path=>{
    expect(mount(path).container.querySelector("[data-experience-preview]")).toBeNull();
  });
  it.each(["/for-merchants","/for-brands"])("does not show an acquisition panel when identity is unresolved or signed in: %s",path=>{
    state.authLoading=true;const first=mount(path);
    expect(first.container.querySelector("[data-experience-preview]")).toBeNull();
    first.unmount();state.authLoading=false;state.user={id:"synthetic"};
    expect(mount(path).container.querySelector("[data-experience-preview]")).toBeNull();
  });
});
