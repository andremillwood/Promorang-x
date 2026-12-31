import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { translations, type Locale } from "@/i18n/translations";
import { saveAndWinHoldCopy } from "@/i18n/save-and-win-hold-copy";
import SaveAndWin from "./SaveAndWin";
const state=vi.hoisted(()=>({locale:"en" as Locale,read:vi.fn()}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:state.locale,t:(key:keyof typeof translations.en)=>translations[state.locale][key]})}));
vi.mock("@/lib/nodes/noLossLotteryService",()=>({NoLossLotteryService:{getActivePrizePools:state.read}}));
vi.mock("@/components/SEO",()=>({default:({description,noindex}:{description:string;noindex:boolean})=><div data-noindex={String(noindex)} data-description={description}/>}));
afterEach(()=>{cleanup();state.locale="en";state.read.mockClear();});
describe("Public Save & Win containment",()=>{
  it.each(["/nodes","/save-and-win"])("renders a read-only truthful hold for %s and never queries unverified pools",path=>{
    const {container}=render(<MemoryRouter initialEntries={[path]}><SaveAndWin/></MemoryRouter>);
    expect(screen.getByRole("status")).toHaveTextContent("Availability not verified");
    expect(screen.getByText(saveAndWinHoldCopy.en.boundary)).toBeVisible();
    expect(screen.getByRole("link",{name:"Review Wallet records"})).toHaveAttribute("href","/wallet");
    expect(screen.getByRole("link",{name:"Review PromoShare records"})).toHaveAttribute("href","/promoshare");
    expect(container.querySelector("[data-noindex=true]")).toHaveAttribute("data-description",saveAndWinHoldCopy.en.description);
    expect(container.querySelectorAll("button,form,input,article")).toHaveLength(0);
    expect(container.textContent).not.toMatch(/Keep the principal|\$0|1250|35000|Published pot|Active Save & Win pools/);
    expect(state.read).not.toHaveBeenCalled();
  });
  it.each(["es-419","pt-BR"] as Locale[])("localizes the hold and record routes in %s",locale=>{
    state.locale=locale;
    const c=saveAndWinHoldCopy[locale];
    render(<MemoryRouter><SaveAndWin/></MemoryRouter>);
    expect(screen.getByRole("status")).toHaveTextContent(c.status);
    expect(screen.getByText(c.description)).toBeVisible();
    expect(screen.getByRole("link",{name:c.wallet})).toHaveAttribute("href","/wallet");
    expect(state.read).not.toHaveBeenCalled();
  });
});
