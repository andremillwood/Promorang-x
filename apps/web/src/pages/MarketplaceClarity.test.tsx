import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translations, type Locale } from "@/i18n/translations";
import Marketplace from "./Marketplace";

const fixture = vi.hoisted(() => ({
  result: { data: [] as Array<Record<string, unknown>>, isLoading: false, error: null as Error | null, refetch: vi.fn() },
  locale: "en" as Locale,
  seo: vi.fn(),
}));
vi.mock("@/components/SEO", () => ({ default: (props: unknown) => { fixture.seo(props); return null; } }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => fixture.result }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/i18n/I18nContext", () => ({ useI18n: () => ({
  locale: fixture.locale,
  t: (key: keyof typeof translations.en) => translations[fixture.locale][key],
}) }));
const mount = (path = "/shop") => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/shop" element={<Marketplace/>}/><Route path="/shop/category/:category" element={<Marketplace/>}/></Routes></MemoryRouter>);

afterEach(() => {
  cleanup();
  fixture.result.data = []; fixture.result.error = null;
  fixture.result.isLoading = false; fixture.result.refetch.mockClear();
  fixture.locale = "en"; fixture.seo.mockClear();
});

describe("shop task clarity and trust", () => {
  it("preserves discovery SEO and noindex for arbitrary category filters", () => {
    mount("/shop/category/coffee");
    expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({title:"Shop local products, services and experiences",noindex:true}));
    cleanup(); fixture.seo.mockClear();
    mount("/shop/category/services");
    expect(fixture.seo).toHaveBeenCalledWith(expect.objectContaining({title:"Book local services",noindex:false}));
  });
  it("shows one empty state, not also a search failure, and examples cannot lead to checkout", () => {
    mount();
    expect(screen.getByRole("heading", {name:"No live listings yet."})).toBeVisible();
    expect(screen.queryByText(translations.en["market.noResults"])).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {name:translations.en["market.showSamples"]}));
    expect(screen.getByText(translations.en["market.sampleNotice"])).toBeVisible();
    const items = screen.getAllByRole("article");
    expect(items).toHaveLength(4);
    items.forEach(item => {
      expect(within(item).getByText(translations.en["market.sample"])).toBeVisible();
      expect(within(item).getByText("Example price")).toBeVisible();
      expect(within(item).queryByRole("link")).not.toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole("button", {name:translations.en["market.hideSamples"]}));
    expect(screen.getByRole("heading", {name:"No live listings yet."})).toBeVisible();
  });
  it("does not represent an unavailable backend as missing inventory", () => {
    fixture.result.error = new Error("network");
    mount();
    expect(screen.getByRole("alert")).toHaveTextContent("The shop is temporarily unavailable.");
    expect(screen.queryByRole("heading", {name:"No live listings yet."})).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:translations.en["release.18"]}));
    expect(fixture.result.refetch).toHaveBeenCalledTimes(1);
  });
  it("reserves a labelled loading region without an empty-inventory assertion", () => {
    fixture.result.isLoading = true;
    mount();
    expect(screen.getByRole("status",{name:"Loading listings"})).toBeVisible();
    expect(screen.queryByRole("heading", {name:"No live listings yet."})).not.toBeInTheDocument();
  });
  it("uses one native detail link; related category and storefront links remain distinct", () => {
    fixture.result.data = [{listing_id:"real-product", name:"Coffee Beans", category:"Coffee", listing_kind:"product", price:2500, currency:"JMD", merchant_name:"Coffee House", merchant_user_id:"merchant-42", is_redeemable_with_points:true}];
    mount();
    const card = screen.getByRole("article");
    const title = within(card).getByRole("link",{name:"Coffee Beans"});
    expect(title).toHaveAttribute("href","/shop/real-product");
    expect(within(card).getAllByRole("link").filter(link=>link.getAttribute("href")==="/shop/real-product")).toHaveLength(1);
    expect(within(card).getByRole("link",{name:"Coffee"})).toHaveAttribute("href","/shop/category/coffee");
    expect(within(card).getByRole("link",{name:/Coffee House/})).toHaveAttribute("href","/storefront/merchant-42");
    expect(within(card).getByText(/2,500/)).toBeVisible();
    fireEvent.change(screen.getByRole("searchbox"), {target:{value:"No match"}});
    expect(screen.getByRole("heading", {name:translations.en["market.noResults"]})).toBeVisible();
    expect(screen.queryByRole("heading", {name:"No live listings yet."})).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button",{name:"Clear search"})[0]);
    expect(screen.getByRole("article")).toBeVisible();
  });
  it.each(["es-419","pt-BR"] as const)("localizes the empty state and search in %s", locale=>{
    fixture.locale=locale; mount();
    expect(screen.getByRole("searchbox")).toHaveAccessibleName(locale==="es-419"?"Buscar productos, servicios o comercios":"Buscar produtos, serviços ou estabelecimentos");
    expect(screen.getByRole("heading",{name:locale==="es-419"?"Aún no hay publicaciones activas.":"Ainda não há anúncios ativos."})).toBeVisible();
  });
});
