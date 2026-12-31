import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { translations } from "@/i18n/translations";
import { publicConversionCopy } from "@/i18n/public-conversion-copy";
import About from "@/pages/AboutPromorang";
import Pricing from "@/pages/Pricing";
import Contact from "@/pages/Contact";
import BusinessStart from "@/pages/BusinessStart";
const state=vi.hoisted(()=>({locale:"en" as "en"|"es-419"|"pt-BR",track:vi.fn(),meta:vi.fn()}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:state.locale,t:(key:keyof typeof translations.en)=>translations[state.locale][key]||key})}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/components/MetaPixel",()=>({trackMetaEvent:state.meta}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:state.track}));
vi.mock("@/components/business/BusinessOutcomeNavigator",()=>({default:()=><button type="button">Existing brief choice</button>}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();window.history.replaceState({},"","/");});
beforeEach(()=>{state.locale="en";state.meta.mockReset();state.track.mockReset();});
const mount=(child:React.ReactNode,path="/")=>render(<MemoryRouter initialEntries={[path]}>{child}</MemoryRouter>);
describe("public V3 conversion",()=>{
 it("offers actual destinations with an illustrative disclosure and real company information",()=>{
   mount(<About/>);
   for(const href of ["/discover","/for-creators","/for-merchants","/hosting","/what-is-promorang","/contact","/business/start","/pricing","/how-it-works","/solutions"])expect(document.querySelector(`a[href="${href}"]`)).toBeInTheDocument();
   expect(screen.getByText("Illustrative photo")).toBeInTheDocument();
   expect(screen.getByText("Andre Millwood")).toBeInTheDocument();
   expect(screen.getByText("How results are understood").tagName).toBe("SUMMARY");
 });
 it("keeps actual ticket, booking, sponsorship and reporting fee terms and destinations",()=>{
   mount(<Pricing/>);
   expect(screen.getByRole("link",{name:"See fees and tools"})).toHaveAttribute("href","#business-tools");
   expect(screen.getByText(/3% of card sales/)).toHaveTextContent(/optional 5%.*100 complimentary passes.*J\$1,000/);
   expect(screen.getByRole("link",{name:/J\$500 \/ accepted lead/})).toHaveAttribute("href","/business/billing");
   expect(screen.getByRole("link",{name:/15%/})).toHaveAttribute("href","/business/billing?tab=sponsor");
   expect(screen.getByRole("link",{name:/J\$5,000/})).toHaveAttribute("href","/business/billing");
   expect(screen.getByText(publicConversionCopy.en.poolText)).toBeInTheDocument();
 });
 it("keeps the actual brief before the optional tools and skips tools during a resume",()=>{
   let view=mount(<BusinessStart/>,"/business/start");
   const choice=screen.getByRole("button",{name:"Existing brief choice"});
   const skip=screen.getByText("Skip the brief and go directly to business tools");
   expect(choice.compareDocumentPosition(skip)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
   view.unmount();mount(<BusinessStart/>,"/business/start?resume=1");
   expect(screen.queryByText("Skip the brief and go directly to business tools")).not.toBeInTheDocument();
 });
 it.each(["es-419","pt-BR"] as const)("localizes the main conversion paths in %s",locale=>{
   state.locale=locale;const c=publicConversionCopy[locale];
   const view=mount(<Pricing/>);
   expect(screen.getByRole("link",{name:c.fees})).toBeInTheDocument();
   expect(screen.getByText(c.poolText)).toBeInTheDocument();
   view.unmount();mount(<Contact/>);
   expect(screen.getByRole("region",{name:c.messageTitle})).toBeInTheDocument();
   expect(screen.getByRole("option",{name:c.partnership})).toHaveValue("partnership");
 });
 it("preserves prefilled commercial query, exact contact payload, and failure recovery without false success",async()=>{
   window.history.replaceState({},"","/contact?service=campaign");
   const fakeFetch=vi.fn().mockResolvedValueOnce({ok:false,json:async()=>({error:"Review retry"})}).mockResolvedValueOnce({ok:true,json:async()=>({success:true})});
   vi.stubGlobal("fetch",fakeFetch);
   mount(<Contact/>);
   expect(screen.getByLabelText("Topic")).toHaveValue("partnership");
   const subject=screen.getByLabelText("Subject") as HTMLInputElement;
   expect(subject.value).not.toBe("");
   for(const [label,value] of [["First Name","Fixture"],["Last Name","Person"],["Email Address","fixture@example.invalid"],["Message","Synthetic review only"]]){
      fireEvent.change(screen.getByLabelText(label),{target:{value}});
   }
   fireEvent.click(screen.getByRole("button",{name:"Send Message"}));
   expect(await screen.findByRole("alert")).toHaveTextContent("Review retry");
   expect(state.meta).not.toHaveBeenCalled();
   expect(screen.getByLabelText("Message")).toHaveValue("Synthetic review only");
   fireEvent.click(screen.getByRole("button",{name:"Send Message"}));
   expect(await screen.findByRole("status")).toHaveTextContent("Message Sent!");
   expect(fakeFetch).toHaveBeenCalledTimes(2);
   const [url,options]=fakeFetch.mock.calls[1];
   expect(url).toMatch(/\/api\/email\/contact$/);
   expect(options.method).toBe("POST");
   expect(JSON.parse(options.body)).toEqual({first_name:"Fixture",last_name:"Person",email:"fixture@example.invalid",topic:"partnership",subject:subject.value,message:"Synthetic review only"});
   expect(state.meta).toHaveBeenCalledTimes(1);
 });
});
