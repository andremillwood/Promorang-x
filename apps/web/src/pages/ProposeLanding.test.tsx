import { render,screen,cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { vi,afterEach,describe,it,expect } from "vitest";
import ProposeLanding from "./ProposeLanding";
const state=vi.hoisted(()=>({locale:"en",brief:null as null|{insight:string}}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:state.locale})}));
vi.mock("@/lib/commercial-intent",()=>({readSponsorBrief:()=>state.brief}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
afterEach(()=>{cleanup();state.locale="en";state.brief=null});
const mount=(path:string)=>render(<MemoryRouter initialEntries={[path]}><ProposeLanding/></MemoryRouter>);
describe("truthful public proposal entry",()=>{
 it("preserves host draft route and avoids claims of funded or risk-free proposals",()=>{
  mount("/propose");
  expect(screen.getByRole("heading",{level:1})).toHaveTextContent("Bring your idea to life.");
  expect(screen.getAllByRole("link",{name:"Start a proposal"}).every(link=>link.getAttribute("href")==="/propose/new?from=host&role=host")).toBe(true);
  expect(screen.getByText(/A proposal is not approval/)).toBeVisible();
  expect(screen.getByText(/hypothetical planning examples/)).toBeVisible();
  expect(screen.queryByText(/Zero Financial Risk|escrowed instantly|Lifespan Spring Water/)).toBeNull();
 });
 it("keeps diagnostic host continuity",()=>{
  mount("/propose?from=moment");
  expect(screen.getByRole("heading",{level:1})).toHaveTextContent("Take your Moment idea forward.");
  expect(screen.getAllByRole("link",{name:"Start a proposal"})[0]).toHaveAttribute("href","/propose/new?from=moment&role=host");
 });
 it("keeps brand draft and prior brief without representing result as confirmed",()=>{
  state.brief={insight:"Fixture planning note"};
  mount("/propose?from=sponsor");
  expect(screen.getByText("Fixture planning note")).toBeVisible();
  expect(screen.getAllByRole("link",{name:"Draft an activation"})[0]).toHaveAttribute("href","/create/campaign?from=sponsor");
  expect(screen.getByText(/A draft is not a funded campaign/)).toBeVisible();
  expect(screen.getByRole("link",{name:"Browse published Moments"})).toHaveAttribute("href","/discover/moments?audience=brand");
 });
 it.each([["es-419","Dale vida a tu idea."],["pt-BR","Dê vida à sua ideia."]])("localizes host intent in %s",(locale,title)=>{
  state.locale=locale;mount("/propose");expect(screen.getByRole("heading",{level:1})).toHaveTextContent(title);
 });
 it("does not allow caller context to inject role or additional query parameters",()=>{
  mount("/propose?from=host%26role%3Dbrand");expect(screen.getAllByRole("link",{name:"Start a proposal"})[0]).toHaveAttribute("href","/propose/new?from=host%26role%3Dbrand&role=host");
 });
});
