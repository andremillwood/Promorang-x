import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/I18nContext";
import { saveLocalePreference } from "@/i18n/geo-locale";
import { translations, type Locale } from "@/i18n/translations";
import ExploreRewards from "./ExploreRewards";

const { recordAsk, track, offers, responses, demand } = vi.hoisted(() => ({
  recordAsk: vi.fn(), track: vi.fn(),
  offers: { data: [] as Record<string, unknown>[], isLoading: false, isError: false },
  responses: { data: [] as Record<string, unknown>[], isLoading: false, isError: false },
  demand: { questions: [] as Record<string, unknown>[] },
}));
vi.mock("@/contexts/MarketContext", () => ({ useMarket: () => ({ city: { id: "kingston", name: "Kingston" }, country: { slug: "jamaica" } }) }));
vi.mock("@/hooks/useDiscoveryDemand", () => ({ useDiscoveryDemand: () => ({ inbox: demand, recordAsk, isLoading: false }) }));
vi.mock("@/hooks/useOffers", () => ({ usePublicOffers: () => offers }));
vi.mock("@tanstack/react-query", () => ({ useQuery: () => responses }));
vi.mock("@/components/SEO", () => ({ default: ({ title, description }: { title: string, description: string }) => <div data-testid="seo" data-description={description}>{title}</div> }));
vi.mock("@/components/promorang/DemandSignalObject", () => ({ DemandSignalObject: () => null }));
vi.mock("@/components/market/WatchMarketObjectButton", () => ({ WatchMarketObjectButton: ({ subtitle }: { subtitle?: string }) => <p>{subtitle}</p> }));
vi.mock("@/components/marketing/MarketingPhysics", () => ({ CurrentArc: () => null }));
vi.mock("@/components/promorang/SignatureObjects", () => ({ PromoCardFace: () => null }));
vi.mock("@/lib/marketing-attribution", () => ({ trackGrowthEvent: track }));

function show(locale: Locale) {
  saveLocalePreference(locale);
  return render(<I18nProvider><MemoryRouter><ExploreRewards /></MemoryRouter></I18nProvider>);
}
beforeEach(() => {
  window.localStorage.clear(); window.history.replaceState({}, "", "/");
  recordAsk.mockReset(); track.mockReset();
  Object.assign(offers, { data: [], isLoading: false, isError: false });
  Object.assign(responses, { data: [], isLoading: false, isError: false });
  demand.questions = [];
});
afterEach(cleanup);

describe.each(["en","es-419","pt-BR"] as const)("discovery rewards in %s", (locale) => {
  const copy = translations[locale];
  it("localizes the actual page and keeps the original user query unchanged in the recorded signal", async () => {
    recordAsk.mockResolvedValue(true);
    show(locale);
    expect(screen.getByTestId("seo")).toHaveTextContent(copy["customer.rewards.seoTitle"]);
    expect(screen.getByTestId("seo")).toHaveAttribute("data-description", copy["customer.rewards.seoDescription"]);
    expect(screen.getByRole("heading",{name:copy["customer.rewards.hero"]})).toBeInTheDocument();
    expect(screen.getByText(copy["customer.rewards.votesNotice"])).toBeInTheDocument();
    const query = "Café original";
    fireEvent.change(screen.getByPlaceholderText(copy["customer.rewards.placeholder"]), { target: { value: query } });
    fireEvent.click(screen.getByRole("button", { name: copy["customer.rewards.keepLooking"] }));
    expect(await screen.findByText(copy["customer.rewards.recorded"].replace("{{query}}", query))).toBeInTheDocument();
    expect(recordAsk).toHaveBeenCalledWith(query);
    expect(track).toHaveBeenCalledWith(expect.objectContaining({eventName:"market_ask_recorded",entityId:"café original"}));
  });
  it("preserves the typed merchant offer and localizes enum/quantity display without changing inventory", () => {
    offers.data = [{id:"offer-123",status:"active",reward_type:"coupon",fulfillment_type:"merchant_validation",title:"Merchant original offer",description:"Original terms",quantity_total:1250,quantity_reserved:20,quantity_redeemed:30}];
    show(locale);
    expect(screen.getByText("Merchant original offer")).toBeInTheDocument();
    expect(screen.getByText("Original terms")).toBeInTheDocument();
    expect(screen.getByText(copy["customer.rewards.reward.coupon"])).toBeInTheDocument();
    expect(screen.getByText(new RegExp(copy["customer.rewards.fulfillment.merchant_validation"]))).toBeInTheDocument();
    const available=copy["customer.rewards.availableQuantity"].replace("{{count}}",new Intl.NumberFormat(locale).format(1200));
    expect(screen.getByText((_content,node)=>Boolean(node?.tagName==="DIV"&&node.textContent?.startsWith(available)))).toBeInTheDocument();
    expect(offers.data[0]).toMatchObject({quantity_total:1250,quantity_reserved:20,quantity_redeemed:30,fulfillment_type:"merchant_validation"});
  });
  it("does not report a failed ask as saved and shows unavailable offers instead of an empty success", async () => {
    recordAsk.mockResolvedValue(false);
    offers.isError=true; responses.isError=true;
    show(locale);
    fireEvent.change(screen.getByPlaceholderText(copy["customer.rewards.placeholder"]),{target:{value:"Test intent"}});
    fireEvent.click(screen.getByRole("button",{name:copy["customer.rewards.keepLooking"]}));
    expect(await screen.findByText(copy["customer.rewards.recordFailed"].replace("{{query}}","Test intent"))).toBeInTheDocument();
    expect(screen.getByText(copy["customer.rewards.offersFailed"])).toBeInTheDocument();
    expect(screen.getByText(copy["customer.rewards.momentsFailed"])).toBeInTheDocument();
    expect(track).not.toHaveBeenCalled();
  });
});
