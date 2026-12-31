import {render,screen,fireEvent,cleanup,within} from "@testing-library/react";
import {MemoryRouter,Routes,Route} from "react-router-dom";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import PromoPushLanding from "./PromoPushLanding";
import BusinessStart from "./BusinessStart";
import Knowledge from "./Knowledge";
import {getKnowledgeArticles} from "../i18n/knowledge-content";
import {translations} from "../i18n/translations";
const fixture=vi.hoisted(()=>({locale:"en", seo:vi.fn()}));
vi.mock("@/i18n/I18nContext",()=>({
  useI18n:()=>({locale:fixture.locale,t:(key:string,vars?:Record<string,string|number>)=>{
    const dict=translations[fixture.locale as keyof typeof translations] as Record<string,string>;
    return (dict[key]||key).replace(/\{\{(\w+)\}\}/g,(_m,k)=>String(vars?.[k]??""));
  },formatNumber:(n:number)=>String(n)}),
  useLocalizedText:()=>((key:string)=>key),
}));
vi.mock("@/components/SEO",()=>({default:(props:unknown)=>{fixture.seo(props);return null}}));
vi.mock("@/components/business/BusinessOutcomeNavigator",()=>({default:()=> <section aria-label="Existing navigator"/>}));
vi.mock("@/components/business/CommercialRoutes",()=>({CommercialRoutes:()=> <section aria-label="Existing tools"/>}));
vi.mock("@/lib/useCommercialCopy",()=>({useCommercialCopy:()=>((x:string)=>x)}));
afterEach(cleanup);beforeEach(()=>{fixture.locale="en";vi.clearAllMocks()});
function show(path:string) {render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/promopush/info" element={<PromoPushLanding/>}/><Route path="/business/start" element={<BusinessStart/>}/><Route path="/guides" element={<Knowledge/>}/><Route path="/guides/:slug" element={<Knowledge/>}/><Route path="/academy" element={<Knowledge/>}/><Route path="/playbooks" element={<Knowledge/>}/></Routes></MemoryRouter>);}
it("public PromoPush explains native and physical routes without launch/funding",()=>{show("/promopush/info");
 expect(screen.getByRole("heading",{level:1,name:"Reach people where they are."})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Plan a campaign"})).toHaveAttribute("href","/business/start");
 expect(screen.getByRole("heading",{name:"In stores and plazas"})).toBeInTheDocument();
 expect(screen.getByRole("heading",{name:"Organic and paid promotion are different."})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Open campaign workspace"})).toHaveAttribute("href","/promopush");
 expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({title:"PromoPush — local campaigns and trade marketing"}));
});
it("business deep-link still exposes existing navigator and contextual links",()=>{show("/business/start?outcome=launch");
 expect(screen.getByRole("heading",{level:1,name:"Build your business brief."})).toBeInTheDocument();
 expect(screen.getByRole("region",{name:"Existing navigator"})).toBeInTheDocument();
 expect(screen.getByText("Planning only. No purchase, funding or launch.")).toBeVisible();
 expect(screen.queryByRole("region",{name:"Existing tools"})).not.toBeInTheDocument();
 expect(screen.getByRole("link",{name:"How PromoPush works"})).toHaveAttribute("href","/promopush/info");
});
it("public guide list includes existing IDs, filters and no auth gate",()=>{show("/guides");
 expect(screen.getByRole("heading",{level:1,name:"Make PROMORANG work for you."})).toBeInTheDocument();
 expect(screen.getByRole("heading",{name:"Good places to start"})).toBeInTheDocument();
 expect(screen.getAllByRole("link",{name:/Share and track referrals/})[0]).toHaveAttribute("href","/guides/earn-through-referrals");
 const search=screen.getByRole("searchbox");
 fireEvent.change(search,{target:{value:"xyz-unfindable"}});
 expect(screen.getByRole("button",{name:/clear/i})).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:/clear/i}));
 expect(search).toHaveValue("");
});
it.each([["/academy","Learn by role","Learn by role | PROMORANG Guides"],["/playbooks","Commercial playbooks","Commercial playbooks | PROMORANG Guides"]])("distinct metadata %s",(path,heading,title)=>{show(path);expect(screen.getByRole("heading",{level:1,name:heading})).toBeInTheDocument();expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({title,noindex:false}));});
it("renders actual guide steps and preserves the exact CTA route",()=>{show("/guides/earn-through-referrals");
 expect(screen.getByRole("heading",{level:1,name:"Share and track referrals"})).toBeInTheDocument();
 expect(screen.getByText(/A click or scan is an observation/)).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Explore PromoPush"})).toHaveAttribute("href","/promopush/info");
 expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({title:"Share and track referrals | PROMORANG Guides",noindex:false}));
});
it("unknown guide fails honestly and noindexes",()=>{show("/guides/not-a-guide");expect(screen.getByRole("link",{name:/browse/i})).toHaveAttribute("href","/guides");expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({noindex:true}));});
it.each([["es-419","Llega a las personas donde están."],["pt-BR","Alcance as pessoas onde elas estão."]])("localizes PromoPush %s",(locale,heading)=>{fixture.locale=locale;show("/promopush/info");expect(screen.getByRole("heading",{level:1,name:heading})).toBeInTheDocument();});
it.each(["en","es-419","pt-BR"] as const)("localized existing guide has three translated steps and stable route %s",locale=>{const a=getKnowledgeArticles(locale).find(a=>a.id==="run-a-weekly-participation-playbook");expect(a?.steps).toHaveLength(3);expect(a?.href).toBe("/for-communities");});
