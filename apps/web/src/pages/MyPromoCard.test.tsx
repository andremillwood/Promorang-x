import { saveLocalePreference } from "@/i18n/geo-locale";
import { I18nProvider } from "@/i18n/I18nContext";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import MyPromoCard from "./MyPromoCard";

const { query, aimState } = vi.hoisted(() => ({
  query: {
    data: undefined as Record<string, unknown> | undefined,
    isLoading: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  },
  aimState: { current: null as { id: string; label: string; cardLine: string; watchingLine: string } | null },
}));
vi.mock("@/hooks/usePeopleExperience", () => ({
  useMyPromoCard: () => query,
  useExperienceHome: () => ({ data: undefined, isLoading: false, isError: false, isFetching: false, refetch: vi.fn() }),
  useNearbyBenefits: () => ({ data: [], isLoading: false, isError: false }),
}));
vi.mock("@/hooks/usePromoCardAim", () => ({
  useApplyPromoCardAim: () => ({ aim: aimState.current, chooseAim: vi.fn() }),
}));
vi.mock("qrcode.react", () => ({
  QRCodeSVG: () => null,
}));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "test-member" }, profile: {}, activeRole: "participant" }),
}));
vi.mock("@/components/SEO", () => ({ default: () => null }));
let root: Root;
let container: HTMLDivElement;
const button = (label: string) => {
  const result = Array.from((document.querySelector('[role="dialog"]') || document).querySelectorAll("button")).find(
    (item) =>
      item.getAttribute("aria-label") === label || item.textContent === label,
  );
  if (!result) throw new Error(`Button not found: ${label}`);
  return result;
};
async function selectView(index: number) {
  const tabs = container.querySelectorAll<HTMLElement>('[role="tab"]');
  await act(async () => { tabs[index].dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); });
  expect(tabs[index]).toHaveAttribute("aria-selected", "true");
  expect(container.querySelectorAll('[role="tabpanel"]:not([hidden])')).toHaveLength(1);
}

async function checkFace(...messages: string[]) {
  expect(document.querySelector(".pr-card-back")).toBeNull();
  await act(async () => { container.querySelector<HTMLButtonElement>(".card-present-trigger")!.click(); });
  const dialog = document.querySelector('[role="dialog"]');
  for (const message of messages) expect(dialog).toHaveTextContent(message);
  await act(async () => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); });
  expect(document.querySelector(".pr-card-back")).toBeNull();
}

const click = async (label: string) => {
  await act(async () => {
    button(label).click();
  });
};
const renderCard = async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={queryClient}><I18nProvider><MemoryRouter initialEntries={["/app-preview/card"]}>
        <MyPromoCard />
      </MemoryRouter></I18nProvider></QueryClientProvider>,
    );
  });
};

beforeEach(() => {
  window.localStorage.clear();
  saveLocalePreference("en");
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  Object.assign(query, {
    data: undefined,
    isLoading: false,
    isError: false,
    isFetching: false,
  });
  vi.clearAllMocks();
  aimState.current = null;
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => {
    root.unmount();
  });
  container.remove();
  vi.unstubAllGlobals();
});

describe("PromoCard journey", () => {
  it("takes an unclaimed next benefit to its real unlock page without exposing a credential", async () => {
    query.data = {
      points: 0, keys: 0, perks: [], nearby: [],
      nextBenefit: { id: "next-offer", title: "Partner store credit", dropSlug: "partner-credit", href: "/offers/next-offer" },
    };
    await renderCard();
    expect(container).toHaveTextContent("Your next unlock.");
    expect(container).toHaveTextContent("Partner store credit is available to explore");
    const unlock = Array.from(container.querySelectorAll("a")).find((link) => link.textContent?.includes("See how to unlock"));
    expect(unlock).toHaveAttribute("href", "/drop/partner-credit");
    expect(container.querySelector('button[aria-label="Show code for Partner store credit"]')).toBeNull();
  });

  it("does not present loading as an empty card or zero balance", async () => {
    query.isLoading = true;
    await renderCard();
    expect(document.querySelector('[role="status"]')).toHaveTextContent(
      "Getting your card ready",
    );
    expect(container).not.toHaveTextContent("0 pts");
    expect(container).not.toHaveTextContent("Find your first perk");
  });

  it("offers recovery when loading fails", async () => {
    query.isError = true;
    await renderCard();
    await click("Try again");
    expect(query.refetch).toHaveBeenCalledOnce();
    expect(container.querySelector('a[href="/my-requests"]')).toBeInTheDocument();
    expect(container).not.toHaveTextContent("0 pts");
  });

  it("opens a claimed perk, copies its code and restores focus after Escape", async () => {
    query.data = {
      points: 120,
      keys: 2,
      perks: [
        {
          id: "one",
          title: "Coffee on us",
          detail: "Valid at the counter",
          fulfillmentState: "claimed",
          redemptionCode: "COFFEE-TEST",
        },
      ],
    };
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    await renderCard();
    expect(document.querySelector('[role="dialog"]')).not.toBeInTheDocument();
    await checkFace("COFFEE-TEST");
    await click("Show code for Coffee on us");
    expect(document.querySelector('[role="dialog"]')).toHaveTextContent(
      "COFFEE-TEST",
    );
    await click("Copy code");
    expect(button("Copied")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith("COFFEE-TEST");
    await act(async () => {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
      );
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(document.querySelector('[role="dialog"]')).not.toBeInTheDocument();
    // Radix restores focus on the tick after the dialog unmounts.
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, 10)); });
    expect(button("Show code for Coffee on us")).toHaveFocus();
  });

  it("keeps expired perks out of the redeemable list", async () => {
    query.data = {
      perks: [
        {
          id: "old",
          title: "Past offer",
          expiresAt: "2000-01-01",
          redemptionCode: "EXPIRED",
        },
      ],
    };
    await renderCard();
    await selectView(2);
    expect(container).toHaveTextContent("1 expired perk retained in history.");
    await selectView(0);
    expect(
      document.querySelector('button[aria-label="Show code for Past offer"]'),
    ).not.toBeInTheDocument();
    expect(
      document.querySelector('a[href*="/discover"]'),
    ).toBeInTheDocument();
  });

  it("keeps the code readable when clipboard access fails", async () => {
    query.data = {
      perks: [
        { id: "one", title: "Coffee on us", fulfillmentState: "claimed", redemptionCode: "COFFEE-TEST" },
      ],
    };
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) },
    });
    await renderCard();
    await click("Show code for Coffee on us");
    await click("Copy code");
    expect(document.querySelector('[role="dialog"] [role="status"]')).toHaveTextContent(
      "Couldn’t copy",
    );
    expect(document.querySelector('[role="dialog"]')).toHaveTextContent(
      "COFFEE-TEST",
    );
  });

  it("preserves preview navigation and uses membership language", async () => {
    query.data = { points: 120, keys: 2 };
    await renderCard();
    expect(
      Array.from(container.querySelectorAll("a")).find(
        (link) => link.textContent === "Back",
      ),
    ).toHaveAttribute("href", "/app-preview");
    await checkFace("This is your PromoCard");
    await selectView(2);
    expect(container).toHaveTextContent("Aim Discover");
    expect(
      Array.from(container.querySelectorAll("button")).some((item) => item.textContent === "Tonight"),
    ).toBe(true);
    expect(container).not.toHaveTextContent("Available to spend");
    expect(container).not.toHaveTextContent("PR · 0842");
    expect(container).not.toHaveTextContent("$24");
  });

  it("shows the aimed scene when interest unlocked the card", async () => {
    aimState.current = {
      id: "kingston-after-dark",
      label: "Kingston After Dark",
      cardLine: "Your card is set for Kingston After Dark.",
      watchingLine: "Watching nightlife, late food, and after-hours tables.",
    };
    query.data = { points: 0, keys: 0, perks: [], nearby: [] };
    await renderCard();
    expect(container).toHaveTextContent("Your card is set for Kingston After Dark");
    await checkFace("No live benefit is on this card");
    expect(container).toHaveTextContent("Open for you");
    expect(container).not.toHaveTextContent("Available to spend");
    expect(container).not.toHaveTextContent("From Discover");
    expect(container).not.toHaveTextContent("A merchant supplied it");
    expect(container).not.toHaveTextContent("Aim this card");
    await selectView(2);
    expect(container).toHaveTextContent("Browse Kingston After Dark perks");
    expect(container).toHaveTextContent("Ask for Kingston After Dark");
    expect(container).toHaveTextContent("Start a poll");
    expect(container).toHaveTextContent("Host a moment");
    expect(
      Array.from(container.querySelectorAll("button")).some((item) => item.textContent === "Food"),
    ).toBe(true);
    expect(
      Array.from(container.querySelectorAll("a")).some((link) => {
        const href = link.getAttribute("href") || "";
        return href.includes("lens=go_out") && href.includes("aim=kingston-after-dark");
      }),
    ).toBe(true);
  });

  it("presents a claimed aimed perk as owned", async () => {
    aimState.current = {
      id: "food",
      label: "Food",
      cardLine: "Your card is set for food.",
      watchingLine: "Watching tastings, tables, and food benefits.",
    };
    query.data = {
      points: 0,
      keys: 0,
      useThis: {
        id: "one",
        title: "25% Off Jerk Platter",
        fromDiscover: true,
        fulfillmentState: "claimed",
        redemptionCode: "PR-FOOD01",
        redemption: { recorded: false, code: "PR-FOOD01" },
        issuer: { name: "Food" },
      },
      perks: [
        {
          id: "one",
          title: "25% Off Jerk Platter",
          fromDiscover: true,
          fulfillmentState: "claimed",
          redemptionCode: "PR-FOOD01",
          redemption: { recorded: false, code: "PR-FOOD01" },
          issuer: { name: "Food" },
        },
      ],
    };
    await renderCard();
    expect(container).toHaveTextContent("Open for you");
    expect(container).toHaveTextContent("This access is already on your card");
    expect(container).toHaveTextContent("Show this");
    expect(container).toHaveTextContent("Your Food");
    await checkFace("PR-FOOD01", "Show the merchant this code");
    expect(container).not.toHaveTextContent("From Discover");
    expect(container).not.toHaveTextContent("Use what’s on the card");
  });

  it("shows the merchant put-in when the card is opened as a merchant", async () => {
    query.data = { perks: [], givenName: "Ada" };
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await act(async () => {
      root.render(
        <QueryClientProvider client={queryClient}><I18nProvider><MemoryRouter initialEntries={["/card?role=merchant"]}>
          <MyPromoCard />
        </MemoryRouter></I18nProvider></QueryClientProvider>,
      );
    });
    await checkFace("This is your PromoCard");
    expect(container).toHaveTextContent("What to put in");
    expect(container).toHaveTextContent("Put up");
    expect(container).toHaveTextContent("Supply one real benefit");
  });
});

it.each([["es-419","Mostrar código de Coffee on us","Muestra este código para canjear","1 beneficio vencido guardado en el historial."],["pt-BR","Mostrar código de Coffee on us","Mostre este código para resgatar","1 benefício expirado mantido no histórico."]] as const)("localizes code accessibility and expired history in %s",async(locale,showLabel,redeemLabel,history)=>{saveLocalePreference(locale);query.data={perks:[{id:"one",title:"Coffee on us",fulfillmentState:"claimed",redemptionCode:"SYNTHETIC-COFFEE"},{id:"expired",title:"Expired offer",expiresAt:"2000-01-01",redemptionCode:"EXPIRED-PRIVATE"}]};await renderCard();await selectView(2);expect(container).toHaveTextContent(history);await selectView(0);await click(showLabel);expect(document.querySelector('[role="dialog"]')).toHaveTextContent(redeemLabel);expect(document.querySelector('[role="dialog"]')).toHaveTextContent("SYNTHETIC-COFFEE");expect(document.querySelector('[role="dialog"]')).not.toHaveTextContent("EXPIRED-PRIVATE");});

describe("V8 distinct participation instruments", () => {
  it("never promotes an ambiguous card wallet response to a reconciled balance", async () => {
    query.data = { givenName: "Ada", points: 123456, keys: 876543, gems: 987654, perks: [], used: [] };
    await renderCard();
    await selectView(2);
    const ledger = container.querySelector(".card-v8-economy-grid");
    expect(ledger).toHaveTextContent("PromoPoints");
    expect(ledger).toHaveTextContent("PromoKeys");
    expect(ledger).toHaveTextContent("PromoGems");
    expect(ledger).toHaveTextContent("Pieces");
    expect(ledger).toHaveTextContent("Reconciliation needed");
    expect(ledger).toHaveTextContent("Holdings not verified");
    expect(container).not.toHaveTextContent(/123,?456|876,?543|987,?654/);
    expect(container).not.toHaveTextContent("Available to spend");
    expect(container.querySelectorAll(".card-v8-economy-unit")).toHaveLength(4);
    await selectView(0);
    expect(container.querySelector('a[href="/my-requests"]')).toBeInTheDocument();
    expect(container).toHaveTextContent("Draw eligibility is separate from event admission");
    expect(container.querySelector('a[href="/promoshare"]')).toBeNull();
    expect(container).toHaveTextContent("No recent access records returned");
  });

  it("distinguishes stale access from an authoritative zero or empty history", async () => {
    query.data = { points: 0, keys: 0, gems: 0, perks: [], used: [] };
    query.isError = true;
    await renderCard();
    await selectView(2);
    expect(container.querySelector(".card-v8-economy-grid")).toHaveTextContent("Unavailable");
    await selectView(0);
    expect(container).toHaveTextContent("Access history is unavailable");
    expect(container).not.toHaveTextContent("No recent access records returned");
    expect(container).toHaveTextContent("These are your last loaded details");
  });

  it("reports bounded access history and deduplicates returned issuance records", async () => {
    const ready = { id: "issued", title: "Cafe pass", fulfillmentState: "claimed", redemptionCode: "TEST-CODE" };
    const used = { id: "used", title: "Past benefit", fulfillmentState: "redeemed", redemption: { recorded: true } };
    query.data = { perks: [ready], used: [used], benefits: [ready], useThis: ready };
    await renderCard();
    const history = container.querySelector(".card-v8-history");
    expect(history).toHaveTextContent("Ready1");
    expect(history).toHaveTextContent("Used1");
    expect(container).toHaveTextContent("not a lifetime balance or a reward statement");
    expect(container.querySelector('[aria-label="Show code for Cafe pass"]')).toBeInTheDocument();
  });

  it.each([
    ["es-419", "Tu economía de participación", "Conciliación pendiente", "Tenencias sin verificar"],
    ["pt-BR", "Sua economia de participação", "Conciliação pendente", "Posições não verificadas"],
  ] as const)("localizes reconciliation state and all instrument labels in %s", async (locale, title, status, pieces) => {
    saveLocalePreference(locale);
    query.data = { points: 0, keys: 0, gems: 0, perks: [], used: [] };
    await renderCard();
    await selectView(2);
    expect(container).toHaveTextContent(title);
    expect(container).toHaveTextContent(status);
    expect(container).toHaveTextContent(pieces);
    expect(container.textContent).not.toContain("customer.card.v8.");
  });
});
