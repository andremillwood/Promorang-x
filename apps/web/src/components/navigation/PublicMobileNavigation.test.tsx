import { cleanup, fireEvent, render, renderHook, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { withI18n } from "@/test/withI18n";
import { PublicMobileNavigation } from "./PublicMobileNavigation";
import { MobileNavigationOwner } from "./MobileNavigationOwner";
import { MobileBottomNav } from "@/components/culture/CultureCards";
import { isIOSStandalone, isPrimaryBrowsePath, shouldUsePrimaryDocumentNavigation, usePrimaryNavigationFallback, PrimaryNavigationLink } from "./PrimaryNavigationLink";
import type { MouseEvent, ReactNode } from "react";

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null, activeRole: null }) }));

afterEach(cleanup);

function History() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate(-1)}>Back</button><button onClick={() => navigate(1)}>Forward</button></>;
}

it.each([
  ["/", "Home"], ["/shop/item-1", "Shop"], ["/storefront/local-shop", "Shop"],
  ["/discover?tab=perks", "Offers"], ["/offers/offer-1", "Offers"],
  ["/discover?tab=wants", "Discover"], ["/moments/event-1", "Discover"],
  ["/live", "Discover"], ["/business/start?resume=1", "For business"], ["/pricing", "For business"],
])("marks exactly one destination for direct link %s", (path, label) => {
  render(withI18n(<MemoryRouter initialEntries={[path]}><PublicMobileNavigation /></MemoryRouter>));
  const current = screen.getAllByRole("link").filter(link => link.getAttribute("aria-current") === "page");
  expect(current).toHaveLength(1);
  expect(current[0]).toHaveTextContent(label);
});

it("updates query-based selection on click and Back/Forward", () => {
  render(withI18n(<MemoryRouter initialEntries={["/discover"]}><PublicMobileNavigation /><History /></MemoryRouter>));
  const offers = screen.getByRole("link", { name: "Offers" });
  fireEvent.click(offers);
  expect(offers).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Discover" })).not.toHaveAttribute("aria-current");
  fireEvent.click(screen.getByText("Back"));
  expect(screen.getByRole("link", { name: "Discover" })).toHaveAttribute("aria-current", "page");
  fireEvent.click(screen.getByText("Forward"));
  expect(offers).toHaveAttribute("aria-current", "page");
});

it("suppresses page-owned legacy navigation when a shell already provides it", () => {
  render(withI18n(<MemoryRouter><MobileNavigationOwner.Provider value={true}><PublicMobileNavigation /><MobileBottomNav /></MobileNavigationOwner.Provider></MemoryRouter>));
  expect(screen.getAllByRole("navigation")).toHaveLength(1);
  expect(within(screen.getByRole("navigation")).getAllByRole("link")).toHaveLength(5);
});

it.each(["es-419", "pt-BR"] as const)("uses existing translated navigation labels in %s", locale => {
  render(withI18n(<MemoryRouter><PublicMobileNavigation /></MemoryRouter>, locale));
  expect(screen.getAllByRole("link")).toHaveLength(5);
  expect(screen.queryByRole("link", { name: "For business" })).toBeNull();
});


describe("installed iOS primary navigation fallback", () => {
  const iphone = { userAgent: "Mozilla iPhone", platform: "iPhone", maxTouchPoints: 5 };
  it("detects standalone iOS only, not ordinary Safari, Android or desktop", () => {
    expect(isIOSStandalone({ ...iphone, standalone: true }, false)).toBe(true);
    expect(isIOSStandalone(iphone, true)).toBe(true);
    expect(isIOSStandalone(iphone, false)).toBe(false);
    expect(isIOSStandalone({ userAgent: "Android", platform: "Linux arm", maxTouchPoints: 5 }, true)).toBe(false);
    expect(isIOSStandalone({ userAgent: "Macintosh", platform: "MacIntel", maxTouchPoints: 0 }, true)).toBe(false);
    expect(isIOSStandalone({ userAgent: "Macintosh", platform: "MacIntel", maxTouchPoints: 5 }, true)).toBe(true);
  });
  const base = { currentHref: "https://promorang.co/today", href: "/discover", modified: false, dirty: false, blocked: false };
  it("allows only different same-origin primary destinations from known browse routes", () => {
    for (const path of ["/", "/today", "/home", "/discover", "/card", "/vault", "/demand", "/shop", "/solutions", "/moments/123", "/es/moments/123"]) expect(isPrimaryBrowsePath(path)).toBe(true);
    for (const path of ["/admin", "/merchant", "/moments/123/edit", "/moments/123/checkin", "/shop/cart", "/auth", "/create/moment"]) expect(isPrimaryBrowsePath(path)).toBe(false);
    expect(shouldUsePrimaryDocumentNavigation(base)).toBe(true);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, href: "/today" })).toBe(false);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, href: "https://www.promorang.co/discover" })).toBe(false);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, href: "//external.example/discover" })).toBe(false);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, href: "/admin" })).toBe(false);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, currentHref: "https://promorang.co/moments/123/edit" })).toBe(false);
  });
  it("preserves query/hash and same locale primary paths, without widening destinations", () => {
    expect(shouldUsePrimaryDocumentNavigation({ ...base, currentHref: "https://promorang.co/es/moments/123", href: "/es/demand?ask=1#find-or-ask-home" })).toBe(true);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, href: "/discover?tab=perks" })).toBe(true);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, currentHref: "https://promorang.co/es/today", href: "/discover" })).toBe(false);
    expect(shouldUsePrimaryDocumentNavigation({ ...base, currentHref: "https://promorang.co/discover?tab=perks", href: "/discover?tab=perks" })).toBe(false);
  });
  it("does not force document navigation for edits, dialog blocking or modified clicks", () => {
    for (const flags of [{ dirty: true }, { blocked: true }, { modified: true }]) expect(shouldUsePrimaryDocumentNavigation({ ...base, ...flags })).toBe(false);
  });
  it("remembers an edited field even after it is cleared, and honours active roles", () => {
    const original = window.location.pathname + window.location.search;
    const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("iPhone");
    const standaloneDescriptor = Object.getOwnPropertyDescriptor(navigator, "standalone");
    Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
    window.history.replaceState({}, "", "/today");
    const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={["/today"]}>{children}</MemoryRouter>;
    const anchor = document.createElement("a");
    const event = { defaultPrevented: false, button: 0, currentTarget: anchor } as MouseEvent<HTMLAnchorElement>;
    const { result, rerender, unmount } = renderHook(({ allow }) => usePrimaryNavigationFallback(allow), { wrapper, initialProps: { allow: true } });
    const editable = document.createElement("textarea");
    document.body.appendChild(editable);
    try {
      expect(result.current.enabled).toBe(true);
      expect(result.current.allowDocument("/discover", event)).toBe(true);
      fireEvent.input(editable, { target: { value: "Draft" } });
      fireEvent.input(editable, { target: { value: "" } });
      expect(result.current.allowDocument("/discover", event)).toBe(false);
      rerender({ allow: false });
      expect(result.current.enabled).toBe(false);
    } finally {
      editable.remove(); unmount(); ua.mockRestore();
      if (standaloneDescriptor) Object.defineProperty(navigator, "standalone", standaloneDescriptor); else delete (navigator as { standalone?: boolean }).standalone;
      window.history.replaceState({}, "", original);
    }
  });
});


it("blocks native navigation while a visible modal or prefilled draft is open", () => {
  const original = window.location.pathname + window.location.search;
  const ua = vi.spyOn(navigator, "userAgent", "get").mockReturnValue("iPhone");
  const standaloneDescriptor = Object.getOwnPropertyDescriptor(navigator, "standalone");
  Object.defineProperty(navigator, "standalone", { value: true, configurable: true });
  window.history.replaceState({}, "", "/today");
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={["/today"]}>{children}</MemoryRouter>;
  const anchor = document.createElement("a");
  const event = { defaultPrevented: false, button: 0, currentTarget: anchor } as MouseEvent<HTMLAnchorElement>;
  const { result, unmount } = renderHook(() => usePrimaryNavigationFallback(true), { wrapper });
  const dialog = document.createElement("div"); dialog.setAttribute("role", "dialog");
  const draft = document.createElement("textarea"); draft.value = "Unsaved";
  const category = document.createElement("select"); category.append(new Option("Everything", "all"), new Option("Food", "food"));
  const rects = { length: 1 } as DOMRectList;
  vi.spyOn(dialog, "getClientRects").mockReturnValue(rects);
  vi.spyOn(draft, "getClientRects").mockReturnValue(rects);
  vi.spyOn(category, "getClientRects").mockReturnValue(rects);
  try {
    document.body.appendChild(dialog);
    expect(result.current.allowDocument("/discover", event)).toBe(false);
    dialog.remove(); document.body.appendChild(draft);
    expect(result.current.allowDocument("/discover", event)).toBe(false);
    draft.value = ""; draft.focus();
    expect(result.current.allowDocument("/discover", event)).toBe(false);
    draft.blur(); draft.remove();
    document.body.appendChild(category);
    expect(category.selectedIndex).toBe(0);
    expect(result.current.allowDocument("/discover", event)).toBe(true);
    category.selectedIndex = 1;
    expect(result.current.allowDocument("/discover", event)).toBe(false);
    category.selectedIndex = 0;
    fireEvent.change(category);
    expect(result.current.allowDocument("/discover", event)).toBe(false);
  } finally {
    dialog.remove(); draft.remove(); category.remove(); unmount(); ua.mockRestore();
    if (standaloneDescriptor) Object.defineProperty(navigator, "standalone", standaloneDescriptor); else delete (navigator as { standalone?: boolean }).standalone;
    window.history.replaceState({}, "", original);
  }
});

it("retains the native anchor href and active semantics, and delegates a blocked tap to SPA navigation", () => {
  const policy = { enabled: true, allowDocument: vi.fn(() => false) };
  function Probe() { return <><PrimaryNavigationLink to="/today" policy={policy} navLink>Today</PrimaryNavigationLink><PrimaryNavigationLink to="/demand?ask=1#find-or-ask-home" policy={policy} navLink>Ask</PrimaryNavigationLink></>; }
  render(<MemoryRouter initialEntries={["/today"]}><Probe /></MemoryRouter>);
  expect(screen.getByRole("link", { name: "Today" })).toHaveAttribute("aria-current", "page");
  const ask = screen.getByRole("link", { name: "Ask" });
  expect(ask).toHaveAttribute("href", "/demand?ask=1#find-or-ask-home");
  fireEvent.click(ask);
  expect(policy.allowDocument).toHaveBeenCalledOnce();
  expect(ask).toHaveAttribute("aria-current", "page");
  expect(screen.getByRole("link", { name: "Today" })).not.toHaveAttribute("aria-current");
});
