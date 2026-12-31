import { render,screen,cleanup,fireEvent,within,waitFor } from "@testing-library/react";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import { beforeEach,afterEach,expect,it,vi } from "vitest";
import Help from "./Help";
import PromoPushCareers from "./PromoPushCareers";
import { translations, type Locale } from "../i18n/translations";
import { serviceCopy } from "../i18n/public-service-copy";
import { publicHelpContent } from "../i18n/public-help-content";

const fixture=vi.hoisted(()=>({locale:"en" as Locale,submit:vi.fn(),seo:vi.fn()}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:fixture.locale,
 t:(key:string)=>(translations[fixture.locale] as Record<string,string>)[key]||key,
 formatNumber:(n:number)=>String(n),
})}));
vi.mock("@/components/SEO",()=>({default:(props:unknown)=>{fixture.seo(props);return null}}));
vi.mock("@/hooks/usePromoPush",()=>({useSubmitPromoPushApplication:()=>({isPending:false,mutateAsync:fixture.submit})}));
vi.mock("@/components/welcome/InstalledWelcome",async(importOriginal)=>{
 const actual=await importOriginal<typeof import("@/components/welcome/InstalledWelcome")>();
 return {...actual, InstalledWelcome:({onClose}:{onClose:()=>void})=><button onClick={onClose}>Close welcome fixture</button>};
});
beforeEach(()=>{fixture.locale="en";vi.clearAllMocks()});afterEach(cleanup);
function show(path:string){return render(<MemoryRouter initialEntries={[path]}><Routes>
 <Route path="/help" element={<Help/>}/><Route path="/careers/:role" element={<PromoPushCareers/>}/>
 </Routes></MemoryRouter>);}

it("retains Help guide destinations, FAQ toggle, empty recovery and replay",()=>{
 show("/help");
 expect(screen.getByRole("heading",{level:1,name:"How can we help?"})).toBeInTheDocument();
 const search=screen.getByRole("searchbox");
 fireEvent.change(search,{target:{value:"attendance"}});
 const faq=screen.getByRole("button",{name:"Is an RSVP attendance?"});
 fireEvent.click(faq);expect(faq).toHaveAttribute("aria-expanded","true");
 expect(screen.getByText(/RSVP means someone intends/)).toBeInTheDocument();
 fireEvent.change(search,{target:{value:"fixture-no-match"}});
 expect(screen.getByRole("status")).toHaveTextContent("No answers match this search.");
 fireEvent.click(screen.getByRole("button",{name:"Clear filters"}));
 expect(search).toHaveValue("");
 const details=screen.getByText("What a Moment means").closest("details")!;
 expect(details).not.toHaveAttribute("open");
 fireEvent.click(details.querySelector("summary")!);
 expect(within(details).getByText("Browse Moments").closest("a")).toHaveAttribute("href","/discover/moments");
 expect(screen.getByRole("link",{name:"Practical guides by role"})).toHaveAttribute("href","/guides");
 const replay=screen.getByRole("link",{name:"App introduction"});
 expect(replay).toHaveAttribute("href","/help?intro=1");
 fireEvent.click(replay);
 expect(screen.getByRole("button",{name:"Close welcome fixture"})).toBeInTheDocument();
 expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({noindex:true}));
 fireEvent.click(screen.getByRole("button",{name:"Close welcome fixture"}));
 expect(screen.getByRole("searchbox")).toBeInTheDocument();
});
it.each(["es-419","pt-BR"] as const)("localizes current Help guides and all FAQs in %s",locale=>{
 fixture.locale=locale;show("/help");
 const content=publicHelpContent[locale]!;
 expect(Object.keys(content.guides)).toHaveLength(7);
 expect(content.faqs).toHaveLength(12);
 for(const [title] of Object.values(content.guides))expect(screen.getByText(title)).toBeInTheDocument();
 for(const [question] of content.faqs)expect(screen.getByRole("button",{name:question})).toBeInTheDocument();
 const search=screen.getByRole("searchbox");
 fireEvent.change(search,{target:{value:content.faqs[2][0].normalize("NFD").replace(/[\u0300-\u036f]/g,"")}});
 expect(screen.getByRole("button",{name:content.faqs[2][0]})).toBeInTheDocument();
});
it.each([["promoters","promoter"],["creators","creator"],["marketing","marketing"]] as const)("submits exact existing %s application payload, not a campaign or assignment",async(role,applicant_role)=>{
 show("/careers/"+role);
 const form=screen.getByRole("form");
 fireEvent.change(within(form).getByLabelText("Name"),{target:{value:"Synthetic Name"}});
 fireEvent.change(within(form).getByLabelText("Location"),{target:{value:"Fixture Town"}});
 fireEvent.change(within(form).getByLabelText("Phone"),{target:{value:"5550100"}});
 fireEvent.change(within(form).getByLabelText("Email"),{target:{value:"fixture@example.invalid"}});
 expect(fixture.submit).not.toHaveBeenCalled();
 fixture.submit.mockRejectedValueOnce(new Error("fixture error"));
 fireEvent.submit(form);
 expect(await screen.findByRole("alert")).toHaveTextContent(serviceCopy.en.failure);
 expect(within(form).getByLabelText("Name")).toHaveValue("Synthetic Name");
 fixture.submit.mockResolvedValueOnce({application:{id:"synthetic"}});
 fireEvent.submit(form);
 await waitFor(()=>expect(screen.getByRole("status")).toHaveTextContent(serviceCopy.en.received));
 expect(fixture.submit).toHaveBeenLastCalledWith({applicant_role,name:"Synthetic Name",location:"Fixture Town",phone:"5550100",email:"fixture@example.invalid",availability:"",area_coverage:""});
 expect(within(form).getByRole("button",{name:"Submit Application"})).toBeDisabled();
 expect(screen.getByText(serviceCopy.en.assignment)).toBeInTheDocument();
});
it("switches role explicitly and does not show a previous role's submission",()=>{
 show("/careers/promoters");
 fireEvent.click(screen.getByRole("link",{name:"Creators: Creator / Clipper"}));
 expect(screen.getByRole("heading",{level:1,name:"Creator / Clipper"})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Creators: Creator / Clipper"})).toHaveAttribute("aria-current","page");
 expect(fixture.submit).not.toHaveBeenCalled();
});
