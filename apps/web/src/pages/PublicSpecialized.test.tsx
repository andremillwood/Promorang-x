import { render,screen,cleanup,fireEvent,within } from "@testing-library/react";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import { beforeEach,afterEach,expect,it,vi } from "vitest";
import ForDevelopers from "./ForDevelopers";
import PromoPushLanding from "./PromoPushLanding";
import Knowledge from "./Knowledge";
import { translations } from "../i18n/translations";
import { developerLandingCopy } from "../i18n/developer-landing-copy";
const fixture=vi.hoisted(()=>({locale:"en" as keyof typeof developerLandingCopy,seo:vi.fn()}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({
 locale:fixture.locale,
 t:(key:string,vars?:Record<string,string|number>)=>((translations[fixture.locale] as Record<string,string>)[key]||key).replace(/\{\{(\w+)\}\}/g,(_m,k)=>String(vars?.[k]??"")),
 formatNumber:(n:number)=>String(n),
})}));
vi.mock("@/components/SEO",()=>({default:(props:unknown)=>{fixture.seo(props);return null}}));
beforeEach(()=>{fixture.locale="en";vi.clearAllMocks()});afterEach(cleanup);
function show(path:string){return render(<MemoryRouter initialEntries={[path]}><Routes>
 <Route path="/for-developers" element={<ForDevelopers/>}/><Route path="/developers" element={<ForDevelopers/>}/>
 <Route path="/promopush/info" element={<PromoPushLanding/>}/><Route path="/guides" element={<Knowledge/>}/>
 <Route path="/guides/:slug" element={<Knowledge/>}/><Route path="/academy" element={<Knowledge/>}/><Route path="/playbooks" element={<Knowledge/>}/>
 </Routes></MemoryRouter>)}
it.each(["en","es-419","pt-BR"] as const)("developer routes preserve actual account-scoped console and no unverified availability in %s",locale=>{
 fixture.locale=locale;show("/for-developers");const copy=developerLandingCopy[locale];
 expect(screen.getByRole("heading",{level:1,name:copy.title})).toBeInTheDocument();
 expect(screen.getAllByRole("link",{name:copy.console}).every(a=>a.getAttribute("href")==="/developers/keys")).toBe(true);
 expect(screen.getByText(copy.availability)).toBeInTheDocument();
 expect(screen.getByText("npm run build --workspace packages/sdk")).toBeInTheDocument();
 expect(screen.getByText("npm run build --workspace packages/mcp-server")).toBeInTheDocument();
 expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({title:copy.seoTitle}));
});
it("developer alias remains functional",()=>{show("/developers");expect(screen.getByRole("heading",{level:1,name:developerLandingCopy.en.title})).toBeInTheDocument()});
it("PromoPush illustration is not a live campaign and planning links remain separate",()=>{show("/promopush/info");
 expect(screen.getByText("Illustrative photo")).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Plan a campaign"})).toHaveAttribute("href","/business/start");
 expect(screen.getByRole("link",{name:"Open campaign workspace"})).toHaveAttribute("href","/promopush");
 expect(screen.getByText(/Nothing is activated from this information page/)).toBeInTheDocument();
});
it("knowledge search precedes optional suggestions and retains role filtering",()=>{show("/guides");
 const search=screen.getByRole("searchbox"); const suggested=screen.getByRole("heading",{name:"Good places to start"});
 expect(search.compareDocumentPosition(suggested)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(screen.getByRole("link",{name:"All guides"})).toHaveAttribute("aria-current","page");
 fireEvent.change(search,{target:{value:"referrals"}});
 expect(screen.getByRole("link",{name:/Share and track referrals/})).toHaveAttribute("href","/guides/earn-through-referrals");
 expect(screen.queryByRole("heading",{name:"Good places to start"})).not.toBeInTheDocument();
});
it("academy and playbooks tabs disclose selected current route",()=>{show("/academy");
 expect(screen.getByRole("link",{name:"Academy"})).toHaveAttribute("aria-current","page");
 fireEvent.click(screen.getByRole("link",{name:"Playbooks"}));
 expect(screen.getByRole("link",{name:"Playbooks"})).toHaveAttribute("aria-current","page");
 expect(screen.getByRole("heading",{level:1,name:"Commercial playbooks"})).toBeInTheDocument();
});
