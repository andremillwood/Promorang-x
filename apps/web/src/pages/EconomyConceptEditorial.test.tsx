import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { translations, type Locale } from "@/i18n/translations";
import { economyConceptRoutes, economyEditorialCopy, economyConceptExamples, economyOverviewStory } from "@/i18n/economy-editorial-copy";
import EconomyConcept from "./EconomyConcept";
const state = vi.hoisted(()=>({locale:"en" as Locale}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:state.locale,t:(key:keyof typeof translations.en)=>translations[state.locale][key]})}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
afterEach(()=>{cleanup();state.locale="en";});
const mount=(path:string)=>render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/economy" element={<EconomyConcept/>}/><Route path="/economy/:concept" element={<EconomyConcept/>}/></Routes></MemoryRouter>);
describe("Editorial public economy concepts",()=>{
  it.each(Object.entries(economyConceptRoutes))("keeps %s primary and secondary destinations, concept navigation and truth boundary",(slug,[,primary,secondary])=>{
    const data=economyEditorialCopy.en.concepts[slug as keyof typeof economyConceptRoutes];
    const {container}=mount(slug==="overview"?"/economy":`/economy/${slug}`);
    expect(screen.getByRole("heading",{level:1,name:data.headline})).toBeVisible();
    expect(screen.getByRole("link",{name:data.primary})).toHaveAttribute("href",primary);
    expect(container.querySelector(".economy-editorial-actions .economy-editorial-link")).toHaveAttribute("href",secondary);
    expect(screen.getByText(data.boundary)).toBeVisible();
    expect(container.querySelectorAll(".economy-editorial-menu a")).toHaveLength(13);
    expect(container.querySelectorAll(".economy-editorial-menu [aria-current=page]")).toHaveLength(1);
    expect(container.querySelectorAll(slug==="overview"?".economy-landing-states li":".economy-editorial-flow ol li")).toHaveLength(3);
    expect(container.querySelector("#one-night")).toBeInTheDocument();
    expect(container.querySelector("#how-value-moves")).toBeInTheDocument();
    expect(container.querySelector("#three-ledgers")).toBeInTheDocument();
  });
  it.each(["en","es-419","pt-BR"] as Locale[])("shows the visual overview journey and distinct conditional instrument examples for %s",locale=>{
    state.locale=locale;
    const {container}=mount("/economy");
    const s=economyOverviewStory[locale];
    expect(screen.getAllByText(s.example).length).toBeGreaterThan(0);
    expect(screen.getByText(s.returnCopy)).toBeVisible();
    expect(container.querySelectorAll(".economy-landing-instrument")).toHaveLength(4);
    for(const [index,item] of ["points","keys","gems","pieces"].entries()){
      expect(screen.getByText(s.visual[index])).toBeVisible();
      expect(screen.getByText(s.limits[index])).toBeVisible();
      expect(container.querySelector(".economy-landing-instrument--"+item+" a")).toHaveAttribute("href","/economy/"+item);
    }
    expect(container.querySelectorAll(".economy-landing-hero form,.economy-landing-journey form,.economy-landing-instruments form,input")).toHaveLength(0);
    expect(container.querySelector(".economy-landing-card a")).toHaveAttribute("href","/economy/promocard");
    for(const item of Object.keys(economyConceptRoutes).filter(i=>i!=="overview")){
      expect(container.querySelector('a[href="/economy/'+item+'"]')).toBeInTheDocument();
    }
  });
  it("keeps a merchant-specific context, switches perspective without account activity",()=>{
    mount("/economy/promocard?role=merchant");
    const merchant=screen.getByRole("button",{name:"Host or merchant"});
    expect(merchant).toHaveAttribute("aria-pressed","true");
    expect(screen.getByRole("link",{name:"Explore your tools"})).toHaveAttribute("href","/for-merchants");
    fireEvent.click(screen.getByRole("button",{name:"Brand or partner"}));
    expect(merchant).toHaveAttribute("aria-pressed","false");
    expect(screen.getByRole("link",{name:"Explore your tools"})).toHaveAttribute("href","/for-brands");
    expect(screen.getByText(/Physical card availability is not implied/)).toBeVisible();
    expect(screen.getByText(/Founding-member card design preview/)).toBeVisible();
  });
  it.each(["/economy/promoshare-gems","/economy/not-a-real-concept"])("keeps legacy alias and unknown route fallback %s",path=>{
    mount(path);
    expect(screen.getByRole("heading",{level:1})).toHaveTextContent(path.endsWith("promoshare-gems")?economyEditorialCopy.en.concepts.gems.headline:economyEditorialCopy.en.concepts.overview.headline);
  });
  it.each(["es-419","pt-BR"] as Locale[])("localizes all instrument evidence copy in %s",locale=>{
    state.locale=locale;
    for(const key of Object.keys(economyConceptRoutes) as Array<keyof typeof economyConceptRoutes>){
      const view=mount(`/economy/${key}`);
      const c=economyEditorialCopy[locale].concepts[key];
      expect(screen.getByRole("heading",{level:1})).toHaveTextContent(c.headline);
      expect(screen.getByText(c.boundary)).toBeVisible();
      expect(screen.getByRole("link",{name:c.primary})).toHaveAttribute("href",economyConceptRoutes[key][1]);
      view.unmount();
    }
  });
  it.each(["en","es-419","pt-BR"] as Locale[])("shows a concrete conditional illustration, never a simulated account, in %s",locale=>{
    state.locale=locale;
    for(const [key,example] of Object.entries(economyConceptExamples[locale])){
      const {container,unmount}=mount(`/economy/${key}`);
      const visual=container.querySelector(".economy-editorial-symbol");
      expect(visual).toHaveAttribute("aria-label",economyEditorialCopy[locale].example);
      expect(screen.getByText(example)).toBeVisible();
      expect(visual?.querySelectorAll("button,form,input,canvas,iframe,a")).toHaveLength(0);
      unmount();
    }
    const {container}=mount("/economy/promocard");
    expect(screen.getByText(economyEditorialCopy[locale].concepts.promocard.steps[0])).toBeVisible();
    expect(container.querySelector(".economy-editorial-primary")).toHaveAttribute("href",economyConceptRoutes.promocard[1]);
  });
  it("does not simulate economic mutations, cash payout, or live prize issuance",()=>{
    const expected=["points","keys","master-key","pieces","gems","promoshare","save-and-win"] as const;
    for(const key of expected){
      const view=mount(`/economy/${key}`);
      expect(view.container.querySelectorAll("form,input,[role=alert]")).toHaveLength(0);
      expect(screen.getAllByRole("button")).toHaveLength(3); // perspective switch only
      expect(view.container.textContent).not.toMatch(/Turn 500 Points|Complete a Proof|Merchant records VALID|Friday 8pm perk draw/);
      view.unmount();
    }
  });
});
