import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { translations } from "@/i18n/translations";
import { isSampleCommerceListing } from "@/lib/commerce-provenance";
import { KINGSTON_EXPERIENCE_LISTINGS } from "./Marketplace";
import CommerceDetail from "./CommerceDetail";

const fake = vi.hoisted(() => ({
  data: null as Record<string, unknown> | null,
  error: null as Record<string, unknown> | null,
  purchase: vi.fn(),
  toggleSave: vi.fn(),
  session: vi.fn().mockResolvedValue({data:{session:null}}),
  lookup: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({select: () => {
      const query = {
        eq: (column: string, value: string | boolean) => {
          fake.lookup(column, value);
          return query;
        },
        maybeSingle: async () => ({data:fake.data,error:fake.error}),
      };
      return query;
    }}),
    auth: {getSession:fake.session},
  },
}));
vi.mock("@/hooks/useCommerceActions", () => ({
  useCommerceActions: () => ({purchase:fake.purchase,toggleSave:fake.toggleSave,busy:null}),
}));
vi.mock("@/i18n/I18nContext", () => ({
  useI18n: () => ({locale:"en", t:(key:keyof typeof translations.en, vars:Record<string,string|number>={}) => translations.en[key].replace(/\{\{(\w+)\}\}/g,(_,n)=>String(vars[n]??n)),formatNumber: (n:number)=>String(n)}),
}));
vi.mock("@/components/commerce/StoreBenefits", () => ({StoreBenefits:()=>null}));
vi.mock("@/components/commerce/CommerceShareLink", () => ({CommerceShareLink:()=>null}));

const mount = (path: string) => render(
  <QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false}}})}>
    <HelmetProvider><MemoryRouter initialEntries={[path]}><Routes><Route path="/shop/:listingId" element={<CommerceDetail/>}/></Routes></MemoryRouter></HelmetProvider>
  </QueryClientProvider>,
);
let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(()=>{
  fake.data=null;fake.error=null;vi.clearAllMocks();
  fetchMock=vi.fn().mockResolvedValue({ok:true,json:async()=>({methods:[],disclaimer:""})});
  vi.stubGlobal("fetch",fetchMock);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
describe("direct illustrative commerce routes",()=>{
  it.each(KINGSTON_EXPERIENCE_LISTINGS.flatMap(sample=>[sample.listing_id!,sample.source_id!]))("shows preview only for %s and never starts payment lookup",async(id)=>{
    mount("/shop/"+encodeURIComponent(id));
    expect(await screen.findByText(translations.en["commerce.sampleCopy"])).toBeVisible();
    expect(screen.getByText("Example price")).toBeVisible();
    await waitFor(()=>expect(document.querySelector('meta[name="robots"]')).toHaveAttribute("content","noindex, follow"));
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link").map(link=>link.getAttribute("href"))).toEqual(["/shop"]);
    expect(fake.purchase).not.toHaveBeenCalled();
    expect(fake.toggleSave).not.toHaveBeenCalled();
    expect(fake.session).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("classifies a copied legacy ID as sample without text-marker dependence",async()=>{
    fake.data={listing_id:"other",source_id:"devon-house-passport",name:"Coffee",price:18.5,currency:"USD",merchant_user_id:"synthetic-merchant"};
    expect(isSampleCommerceListing(fake.data)).toBe(true);
    mount("/shop/other");
    expect(await screen.findByText(translations.en["commerce.sampleCopy"])).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("shows no sample fallback when directory lookup failed",async()=>{
    fake.error={code:"500",message:"database offline"};
    mount("/shop/devon-house-tasting-passport");
    expect(await screen.findByRole("heading",{name:translations.en["commerce.unavailable"]})).toBeVisible();
    expect(screen.queryByText(translations.en["commerce.sampleCopy"])).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("retains ordinary verified listing controls and unchanged listed price",async()=>{
    fake.data={listing_id:"real-coffee",source_id:"real-product",name:"Coffee beans",price:18.5,currency:"USD",merchant_name:"Coffee House",merchant_user_id:"synthetic-merchant",source_table:"merchant_products",visibility:"public",is_active:true,inventory_quantity:2,is_unlimited:false};
    expect(isSampleCommerceListing(fake.data)).toBe(false);
    mount("/shop/real-coffee");
    expect(await screen.findByRole("heading",{name:"Coffee beans"})).toBeVisible();
    expect(screen.getByText("$18.50")).toBeVisible();
    expect(fake.lookup).toHaveBeenCalledWith("visibility","public");
    expect(fake.lookup).toHaveBeenCalledWith("is_active",true);
    expect(screen.getByRole("button",{name:translations.en["commerce.reserve"]})).toBeEnabled();
    expect(screen.getByRole("button",{name:translations.en["commerce.card"]})).toBeEnabled();
    expect(screen.queryByText(translations.en["commerce.sampleCopy"])).not.toBeInTheDocument();
    await waitFor(()=>expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(String(fetchMock.mock.calls[0][0])).toContain("/merchant-payment-options/real-product");
    expect(fake.purchase).not.toHaveBeenCalled();
  });
});

describe("premium product detail",()=>{
  it("puts authoritative product price and merchant first, with one visually primary action and opaque image control",async()=>{
    fake.data={listing_id:"real-coffee",source_id:"real-product",name:"Coffee beans",description:"Roasted locally",price:18.5,currency:"USD",merchant_name:"Coffee House",merchant_user_id:"synthetic-merchant",source_table:"merchant_products",visibility:"public",is_active:true,inventory_quantity:2,is_unlimited:false,image_url:"/fixture/light.jpg"};
    const {container}=mount("/shop/real-coffee");
    await screen.findByRole("heading",{name:"Coffee beans"});
    expect(container.querySelectorAll(".commerce-primary")).toHaveLength(1);
    expect(screen.getByRole("button",{name:translations.en["release.44"]})).toHaveClass("commerce-primary");
    expect(screen.getByRole("button",{name:translations.en["commerce.save"]})).toHaveClass("commerce-photo-control");
    expect(screen.getByRole("img",{name:"Coffee beans"})).toBeVisible();
    fireEvent.error(screen.getByRole("img",{name:"Coffee beans"}));
    expect(container.querySelector(".commerce-photo-placeholder")).toBeInTheDocument();
    expect(screen.getByRole("button",{name:translations.en["commerce.save"]})).toBeVisible();
    expect(fake.purchase).not.toHaveBeenCalled();
  });
  it("does not attach a currency to a missing-price provenance",async()=>{
    fake.data={listing_id:"legacy",source_id:"legacy",name:"Coffee beans",price:18.5,currency:null,source_table:"products",visibility:"public",is_active:true};
    mount("/shop/legacy");
    expect(await screen.findByText(translations.en["commerce.askMerchant"])).toBeVisible();
    expect(screen.queryByText("$18.50")).not.toBeInTheDocument();
    expect(screen.queryByRole("button",{name:translations.en["commerce.card"]})).not.toBeInTheDocument();
  });
});
