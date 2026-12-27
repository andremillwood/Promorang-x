import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { translations, type Locale } from "@/i18n/translations";
import Marketplace from "./Marketplace";
import { isCurrentOffer, isUpcomingEvent } from "@/components/commerce/MarketBrowseSections";
import type { Offer } from "@/hooks/useOffers";

const fixture = vi.hoisted(() => ({
  shop: { data: [] as Record<string, unknown>[], isLoading: false, error: null as Error | null, refetch: vi.fn() },
  events: { data: [] as Record<string, unknown>[], isLoading: false, isError: false, refetch: vi.fn() },
  offers: { data: [] as Record<string, unknown>[], isLoading: false, isError: false, refetch: vi.fn() },
  locale: "en" as Locale,
}));
vi.mock("@/components/SEO", () => ({default: () => null}));
vi.mock("@tanstack/react-query", () => ({ useQuery: (opts: {queryKey: string[]}) => opts.queryKey[0] === "market-public-event-entry" ? fixture.events : fixture.shop }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/contexts/MarketContext", () => ({useMarket: () => ({city:{name:"Kingston"}, country:{name:"Jamaica",slug:"jamaica"}})}));
vi.mock("@/hooks/useOffers", () => ({usePublicOffers: () => fixture.offers}));
vi.mock("@/i18n/I18nContext", () => ({useI18n: () => ({
  locale: fixture.locale,
  t: (key: keyof typeof translations.en, vars: Record<string,string> = {}) => Object.entries(vars).reduce((s,[k,v]) => s.replaceAll(`{{${k}}}`,v),translations[fixture.locale][key]),
})}));
const mount = (path = "/shop") => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/shop" element={<Marketplace/>}/><Route path="/shop/category/:category" element={<Marketplace/>}/></Routes></MemoryRouter>);
const event = {id:"event-fixture",slug:"verified-event-fixture",title:"Synthetic event fixture",starts_at:"2099-01-10T12:00:00Z",venue_name:"Fixture venue",city:"Kingston",timezone:"America/Jamaica"};
const offer = {id:"offer-fixture",title:"Synthetic benefit fixture",starts_at:"2020-01-01T00:00:00Z",ends_at:"2099-01-01T00:00:00Z",status:"active",quantity_reserved:0,quantity_redeemed:0,reward_type:"coupon",fulfillment_type:"code"};
afterEach(() => { cleanup(); fixture.shop.data=[]; fixture.shop.error=null; fixture.shop.isLoading=false; fixture.events.data=[]; fixture.events.isLoading=false; fixture.events.isError=false; fixture.offers.data=[]; fixture.offers.isLoading=false; fixture.offers.isError=false; fixture.locale="en"; vi.clearAllMocks(); });

describe("Market V8 actual entry point", () => {
  it("preserves native Shop default and navigates four market sections", () => {
    mount();
    expect(screen.getByRole("heading",{level:1,name:"Market"})).toBeVisible();
    const navigation = screen.getByRole("navigation",{name:"Market sections"});
    expect(within(navigation).getByRole("link",{name:"Shop"})).toHaveAttribute("aria-current","page");
    fixture.events.data=[event];
    fireEvent.click(within(navigation).getByRole("link",{name:"Tickets"}));
    expect(screen.getByRole("heading",{name:"Upcoming events in Jamaica"})).toBeVisible();
    expect(screen.getByRole("link",{name:event.title})).toHaveAttribute("href","/moments/verified-event-fixture");
    expect(screen.getByText("Check entry details")).toBeVisible();
    expect(screen.queryByText(/buy ticket|guaranteed entry/i)).not.toBeInTheDocument();
    fixture.offers.data=[offer];
    fireEvent.click(within(navigation).getByRole("link",{name:"Offers"}));
    expect(screen.getByRole("link",{name:offer.title})).toHaveAttribute("href","/offers/offer-fixture");
    expect(screen.queryByRole("button",{name:/claim|redeem/i})).not.toBeInTheDocument();
    fireEvent.click(within(navigation).getByRole("link",{name:"Bookings"}));
    expect(screen.getByRole("heading",{name:"No service listings yet."})).toBeVisible();
    expect(screen.queryByRole("button",{name:translations.en["market.showSamples"]})).not.toBeInTheDocument();
  });
  it("separates no event inventory from failure and loading", () => {
    fixture.events.isLoading=true;
    mount("/shop?view=tickets");
    expect(screen.getByRole("status")).toHaveTextContent("Loading upcoming events");
    cleanup(); fixture.events.isLoading=false; fixture.events.isError=true;
    mount("/shop?view=tickets");
    expect(screen.getByRole("alert")).toHaveTextContent("Event information is temporarily unavailable.");
    expect(screen.queryByText("No upcoming events in this market.")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button",{name:translations.en["release.18"]}));
    expect(fixture.events.refetch).toHaveBeenCalled();
  });
  it("separates empty offers from unavailable and stale offers", () => {
    fixture.offers.data=[{...offer,status:"inactive"},{...offer,id:"expired",ends_at:"2021-01-01T00:00:00Z"}];
    mount("/shop?view=offers");
    expect(screen.getByRole("status")).toHaveTextContent(translations.en["web.noDirectOffers"]);
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    cleanup();fixture.offers.isError=true;
    mount("/shop?view=offers");
    expect(screen.getByRole("alert")).toHaveTextContent(translations.en["customer.rewards.offersFailed"]);
    expect(screen.queryByText(translations.en["web.noDirectOffers"])).not.toBeInTheDocument();
  });
  it("only displays actual service/booking catalog entries, not ordinary products or illustrative rows", () => {
    fixture.shop.data=[
      {listing_id:"ordinary",name:"Ordinary fixture",listing_kind:"product"},
      {listing_id:"real-service",name:"Haircut fixture",listing_kind:"service",merchant_user_id:"merchant-fixture",merchant_name:"Fixture merchant",price:2500,currency:"JMD"},
      {listing_id:"devon-house-passport",name:"Example fixture",listing_kind:"service"},
    ];
    mount("/shop?view=bookings");
    const item=screen.getByRole("article");
    expect(within(item).getByRole("link",{name:"Haircut fixture"})).toHaveAttribute("href","/shop/real-service");
    expect(within(item).getByText(translations.en["commerce.unavailable"])).toBeVisible();
    expect(screen.queryByText("Ordinary fixture")).not.toBeInTheDocument();
    expect(screen.queryByText("Example fixture")).not.toBeInTheDocument();
  });
  it("does not infer an event time when timezone missing", () => {
    fixture.events.data=[{...event,timezone:null}];
    mount("/shop?view=tickets");
    expect(screen.getByText("Check schedule")).toBeVisible();
    expect(screen.queryByText(/2099/)).not.toBeInTheDocument();
  });
  it.each(["es-419","pt-BR"] as const)("localizes entry navigation and empty state in %s",locale=>{
    fixture.locale=locale;mount("/shop?view=tickets");
    expect(screen.getByRole("heading",{level:1,name:translations[locale]["market.v8.title"]})).toBeVisible();
    expect(screen.getByRole("navigation",{name:translations[locale]["market.v8.navigation"]})).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(translations[locale]["market.v8.noEvents"]);
  });
  it("defensively filters expired or malformed offers and past events without creating availability claims",()=>{
    const now=Date.parse("2030-01-01T00:00:00Z");
    expect(isCurrentOffer(offer as Offer,now)).toBe(true);
    expect(isCurrentOffer({...offer,starts_at:"invalid"} as Offer,now)).toBe(false);
    expect(isCurrentOffer({...offer,ends_at:"invalid"} as Offer,now)).toBe(false);
    expect(isUpcomingEvent({...event,starts_at:"2020-01-01T00:00:00Z",country:"Jamaica",location:null,image_url:null},now)).toBe(false);
  });
});

it("shows source offer art and direct details, not a claim, and keeps no-photo offers neutral",()=>{
  fixture.offers.data=[{...offer,image_url:"/merchant/fixture-offer.png"},{...offer,id:"no-photo",title:"No photo offer"}];
  mount("/shop?view=offers");
  const a=screen.getByRole("link",{name:/Synthetic benefit fixture/});
  expect(a).toHaveClass("participation-row--artwork");
  expect(a).toHaveAttribute("href","/offers/offer-fixture");
  expect(a.querySelector("img")).toHaveAttribute("src","/merchant/fixture-offer.png");
  expect(screen.getByRole("link",{name:"No photo offer"}).closest("article")?.querySelector("img")).toBeNull();
  expect(screen.queryByRole("button",{name:/claim|redeem/i})).toBeNull();
});
it("shows actual product image with existing price and excludes sample from real artwork treatment",()=>{
  fixture.shop.data=[{listing_id:"fixture-product",name:"Fixture local coffee",listing_kind:"product",merchant_user_id:"merchant-fixture",merchant_name:"Fixture merchant",price:2500,currency:"JMD",image_url:"/merchant/product.png"}];
  mount("/shop");
  const card=screen.getByRole("link",{name:"Fixture local coffee"}).closest("article")!;
  expect(card).toHaveClass("market-product-artwork");
  expect(card.querySelector("img")).toHaveAttribute("src","/merchant/product.png");
  expect(card).toHaveTextContent(/2,500/);
});
