import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import ForCreators from "@/pages/ForCreators";
import Hosting from "@/pages/Hosting";
import ForCommunities from "@/pages/ForCommunities";
import ForAgencies from "@/pages/ForAgencies";
import ForEnterprise from "@/pages/ForEnterprise";
import ForCauses from "@/pages/ForCauses";
import Join from "@/pages/Join";
import WhatIsPromorang from "@/pages/WhatIsPromorang";
import HowItWorks from "@/pages/HowItWorks";

const account = vi.hoisted(()=>({user:null as null | {id:string},loading:false}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>account}));
const demand = vi.hoisted(() => ({ loading: false, error: false, questions: [] as Array<{poll: {question: string}}> }));
vi.mock("@/components/SEO", () => ({ default: () => null }));
vi.mock("@/contexts/MarketContext", () => ({ useMarket: () => ({ city: { id: "kingston", name: "Kingston" }, country: { slug: "jamaica" } }) }));
vi.mock("@/hooks/useDiscoveryDemand", () => ({ useDiscoveryDemand: () => ({ inbox: { questions: demand.questions }, isLoading: demand.loading, isError: demand.error }) }));
vi.mock("@/components/promorang/SignatureObjects", () => ({ PromoCardFace: () => <div>PromoCard product</div> }));
afterEach(() => { cleanup(); account.user=null; account.loading=false; demand.loading = false; demand.error = false; demand.questions = []; });
const mount = (page: JSX.Element) => render(withI18n(<MemoryRouter>{page}</MemoryRouter>));

describe("role-specific marketing journeys", () => {
  it.each([
    ["creator", ForCreators, "/dashboard?view=studio"],
    ["host", Hosting, "/propose/new?from=hosting&role=host"],
    ["host",ForCommunities,"/propose/new?from=community&role=host"],
    ["agency",ForAgencies,"/dashboard?view=studio&tab=clients&role=agency"],
  ] as const)("preserves the %s signup role and exact destination", (role, Page, next) => {
    const { container } = mount(<Page />);
    const link = container.querySelector<HTMLAnchorElement>(".marketing-story-primary")!;
    const url = new URL(link.getAttribute("href")!, "https://promorang.co");
    expect(url.pathname).toBe("/auth");
    expect(url.searchParams.get("role")).toBe(role);
    expect(url.searchParams.get("next")).toBe(next);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });
  it.each([
    [ForEnterprise, "/contact?service=enterprise"],
    [ForCauses, "/contact?service=cause"],
  ] as const)("keeps the configured operating route", (Page, href) => {
    const { container } = mount(<Page />);
    const primary = container.querySelectorAll(".marketing-story-primary");
    expect(primary).toHaveLength(1);
    primary.forEach(link => expect(link).toHaveAttribute("href", href));
  });
  it("distinguishes demand loading from a quiet market", () => {
    demand.loading = true;
    const { unmount } = mount(<ForCreators />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(document.querySelector(".marketing-story-quiet")).toBeNull();
    unmount(); demand.loading = false;
    mount(<ForCreators />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(document.querySelector(".marketing-story-quiet")).toHaveTextContent("No requests here yet.");
    expect(document.querySelector(".role-landing-location")).toHaveTextContent("Kingston");
  });
  it("uses literal secondary actions while preserving their destinations", () => {
    const {unmount} = mount(<ForCreators />);
    expect(screen.getByRole("link", {name: "Browse opportunities"})).toHaveAttribute("href", "/discover");
    unmount();
    mount(<ForAgencies />);
    expect(screen.getByRole("link", {name: "For brands"})).toHaveAttribute("href", "/for-brands");
  });
  it("allows a cause visitor to browse actual public requests before signing in",()=>{ const {container}=mount(<ForCauses/>); expect(container.querySelector(".role-landing-actions a.role-landing-secondary")).toHaveAttribute("href","/discover?tab=wants"); });
  it("shows a verified market request without inventing a vote count", () => {
    demand.questions = [{ poll: { question: "A community craft market" } }];
    mount(<ForCreators />);
    expect(screen.getByRole("heading", { name: "A community craft market" })).toBeInTheDocument();
    expect(screen.getByText("Public market request")).toBeInTheDocument();
    const signal = document.querySelector(".role-landing-signal")!;
    expect(signal.querySelector("a")).toHaveAttribute("href", expect.stringContaining("/discover"));
    expect(document.querySelector(".marketing-story-quiet")).toBeNull();
    expect(screen.getByText(/Private preferences do not count as public demand/)).toBeInTheDocument();
  });
  it("does not present a failed request or stale cache as a successful quiet or live market", () => {
    demand.error = true;
    demand.questions = [{ poll: { question: "Stale market request" } }];
    mount(<ForCreators />);
    expect(screen.getByRole("status")).toHaveTextContent("Market requests are unavailable right now.");
    expect(screen.queryByText("Stale market request")).toBeNull();
    expect(document.querySelector(".marketing-story-quiet")).toBeNull();
  });
  it("keeps loading distinct even if a cached request exists", () => {
    demand.loading = true;
    demand.questions = [{ poll: { question: "Stale market request" } }];
    mount(<ForCreators />);
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.queryByText("Stale market request")).toBeNull();
  });
  it.each([ForCreators, Hosting, ForCommunities, ForAgencies, ForEnterprise, ForCauses])("renders a role path and preserves evidence disclosures", (Page) => {
    mount(<Page />);
    expect(document.querySelectorAll(".role-landing-path li")).toHaveLength(3);
    expect(document.querySelectorAll(".role-landing-proof li").length).toBeGreaterThan(2);
    const proof=document.querySelector(".role-landing-proof details") as HTMLDetailsElement;
    expect(proof.open).toBe(false);
    proof.open=true;
    expect(proof.querySelector("li")).toBeVisible();
    expect(screen.getByRole("heading", {name: "Access and benefits with PromoCard"})).toBeInTheDocument();
    expect(document.querySelectorAll(".role-landing-primary")).toHaveLength(1);
  });
  it("localizes enterprise and cause journeys, without altering their contact CTA", () => {
    const {unmount} = render(withI18n(<MemoryRouter><ForEnterprise /></MemoryRouter>, "es-419"));
    expect(screen.getAllByRole("link", {name: "Hablemos de un piloto empresarial"})).toHaveLength(1);
    expect(screen.getByText("Cómo funciona")).toBeInTheDocument();
    unmount();
    render(withI18n(<MemoryRouter><ForCauses /></MemoryRouter>, "pt-BR"));
    expect(screen.getAllByRole("link", {name: "Converse sobre uma resposta à causa"})).toHaveLength(1);
    expect(screen.getByText("Como funciona")).toBeInTheDocument();
  });
  it("retains the localized route action in Spanish", () => {
    render(withI18n(<MemoryRouter><ForCreators /></MemoryRouter>, "es-419"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Comparte contenido y sigue las respuestas");
    expect(document.querySelector(".marketing-story-primary")).toHaveAttribute("href", expect.stringContaining("role=creator"));
  });
});

describe("specialist entry tabs", () => {
  it("supports arrow, home and end keys with a linked panel and one keyboard stop", () => {
    mount(<Join />);
    expect(document.querySelector(".join-editorial-primary")).toHaveAttribute("href","/opportunities");
    expect(document.querySelector(".join-editorial-secondary")).toHaveAttribute("href","/business/start");
    const tabs = screen.getAllByRole("tab");
    expect(tabs.filter(tab => tab.tabIndex === 0)).toHaveLength(1);
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "End" });
    expect(tabs.at(-1)).toHaveFocus();
    expect(tabs.at(-1)).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", tabs.at(-1)!.id);
    expect(screen.getByRole("link", { name: "Explore agency tools" })).toHaveAttribute("href", "/for-agencies");
    fireEvent.keyDown(tabs.at(-1)!, { key: "ArrowRight" });
    expect(tabs[0]).toHaveFocus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1]).toHaveFocus();
    fireEvent.keyDown(tabs[1], { key: "Home" });
    expect(tabs[0]).toHaveFocus();
  });
});

describe("fixed-role product illustrations",()=>{
  it.each([["creator",ForCreators,3],["host",Hosting,4]] as const)("illustrates %s without duplicating its real signup action",(role,Page,total)=>{
    const {container}=mount(<Page/>);
    const preview=container.querySelector("[data-experience-preview]")!;
    expect(preview).toHaveAttribute("data-experience-role",role);
    expect(preview.querySelectorAll(".experience-preview-steps button")).toHaveLength(total);
    expect(preview.querySelector(".experience-preview-roles")).toBeNull();
    expect(preview.querySelector("a,form,input,canvas")).toBeNull();
    expect(container.querySelectorAll(".role-landing-primary")).toHaveLength(1);
    expect(container.querySelector("details.role-landing-path")).not.toHaveAttribute("open");
    expect(container.querySelectorAll(".role-landing-path li")).toHaveLength(3);
    fireEvent.click(screen.getByRole("button",{name:"Next step"}));
    expect(screen.getByText("Step 2 of "+total)).toBeInTheDocument();
  });
  it.each([ForCommunities,ForAgencies,ForEnterprise,ForCauses])("does not imply an unevaluated role has a matching example",(Page)=>{
    const {container}=mount(<Page/>);
    expect(container.querySelector("[data-experience-preview]")).toBeNull();
    expect(container.querySelector("section.role-landing-path")).toBeInTheDocument();
  });
  it.each([ForCreators,Hosting])("suppresses acquisition during auth hydration and signed-in operation",(Page)=>{
    account.loading=true;
    const view=mount(<Page/>);
    expect(view.container.querySelector("[data-experience-preview]")).toBeNull();
    view.unmount();account.loading=false;account.user={id:"synthetic"};
    const {container}=mount(<Page/>);
    expect(container.querySelector("[data-experience-preview]")).toBeNull();
  });
  it("does not insert the role illustration into installed PWA navigation",()=>{
    const original=window.matchMedia;
    Object.defineProperty(window,"matchMedia",{configurable:true,value:(q:string)=>({matches:q==="(display-mode: standalone)"})});
    try {expect(mount(<Hosting/>).container.querySelector("[data-experience-preview]")).toBeNull();}
    finally {Object.defineProperty(window,"matchMedia",{configurable:true,value:original});}
  });
});


describe("V3 product acquisition continuity", () => {
  it.each([WhatIsPromorang,HowItWorks])("offers real product destinations and one account action",Page=>{
    const {container}=mount(<Page/>);
    const primary=container.querySelectorAll<HTMLAnchorElement>(".public-product-primary");
    expect(primary).toHaveLength(1);
    expect(primary[0].getAttribute("href")).toBe("/auth?mode=signup&role=participant&next=/card");
    for(const href of ["/discover/moments","/music","/scenes","/discover/venues","/opportunities","/solutions","/join"]){
      expect(container.querySelector(`a[href="${href}"]`)).toBeInTheDocument();
    }
    expect(container.querySelector("[data-experience-preview]")).toBeInTheDocument();
    expect(screen.getAllByText("Illustrative photo")).toHaveLength(1);
    expect(screen.getByText(/Interest is not a reservation/)).toBeVisible();
    const preview=container.querySelector("[data-experience-preview]")!;
    if(Page===WhatIsPromorang){const details=preview.closest("details")!;expect(details).not.toHaveAttribute("open");fireEvent.click(details.querySelector("summary")!);expect(details).toHaveAttribute("open");}
    else expect(preview.closest("details")).toBeNull();
  });
  it("links returning users directly to their card without a guest demonstration",()=>{
    account.user={id:"owner"};
    const {container}=mount(<WhatIsPromorang/>);
    expect(container.querySelector(".public-product-primary")).toHaveAttribute("href","/card");
    expect(container.querySelector("[data-experience-preview]")).not.toBeInTheDocument();
  });
  it("places actual market requests before the illustrative host walkthrough",()=>{
    demand.questions=[{poll:{question:"A public request"}}];
    const {container}=mount(<Hosting/>);
    const market=container.querySelector(".role-landing-market")!;
    const preview=container.querySelector("[data-experience-preview]")!;
    expect(market.compareDocumentPosition(preview)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Illustrative photo")).toBeInTheDocument();
  });
});
