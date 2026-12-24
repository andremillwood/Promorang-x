import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { translations, type Locale } from "@/i18n/translations";
import ForMerchants from "./ForMerchants";

const state = vi.hoisted(()=>({ locale:"en" as Locale, isLoading:false }));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:state.locale,t:(key:keyof typeof translations.en, vars:Record<string,string|number>={})=>translations[state.locale][key].replace(/\{\{(\w+)\}\}/g, (_,name)=>String(vars[name]??name))})}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:null})}));
vi.mock("@/contexts/MarketContext",()=>({useMarket:()=>({city:{id:"kingston",name:"Kingston"},country:{slug:"jamaica"}})}));
vi.mock("@/hooks/useDiscoveryDemand",()=>({useDiscoveryDemand:()=>({inbox:{questions:[],city:"Kingston"},isLoading:state.isLoading})}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:vi.fn()}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/components/promorang/SignatureObjects",()=>({NightTrail:()=>null,PromoCardFace:()=>null}));
vi.mock("@/components/promorang/ParticipationEconomy",()=>({ParticipationEconomy:()=>null}));
vi.mock("@/components/promorang/DemandSignalObject",()=>({DemandSignalObject:()=>null}));
afterEach(()=>{cleanup();state.locale="en";state.isLoading=false});
const mount=(path="/for-merchants")=>render(<MemoryRouter initialEntries={[path]}><ForMerchants/></MemoryRouter>);
describe("merchant entry",()=>{
  it("prioritizes goal selection, a legible tools link and preserves context links",()=>{
    const {container}=mount();
    const hero=container.querySelector(".marketing-legacy-hero")!;
    const links=within(hero as HTMLElement).getAllByRole("link");
    expect(links.map(a=>a.getAttribute("href"))).toEqual(["/business/start","#business-tools"]);
    expect(links[0]).toHaveClass("clarity-primary");
    expect(links[1]).toHaveClass("clarity-secondary");
    expect(screen.getByRole("link",{name:/PromoCard Studio/})).toHaveAttribute("href","/promocard-preview.html");
    expect(screen.getByRole("link",{name:"See what people want"})).toHaveAttribute("href","/discover?tab=wants");
    expect(screen.getByText("No requests displayed right now.")).toBeVisible();
    expect(screen.getByText(/J\$500 \/ accepted lead/)).toBeVisible();
  });
  it("does not hide the specific venue claim route",()=>{
    mount("/for-merchants?claimVenue=Example%20Venue");
    const link=screen.getByRole("link",{name:translations.en["commercial.claim.this.place.97"]});
    expect(link.getAttribute("href")).toContain("name=Example%20Venue");
  });
  it("preserves English-only preview link gating",()=>{
    state.locale="pt-BR";mount();
    expect(screen.queryByRole("link",{name:/Estúdio PromoCard/})).not.toBeInTheDocument();
    expect(screen.getByRole("heading",{name:"Atraia mais visitas e clientes recorrentes."})).toBeVisible();
  });
});
