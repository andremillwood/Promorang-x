import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { PublicMobileNavigation } from "@/components/navigation/PublicMobileNavigation";
import { I18nProvider } from "@/i18n/I18nContext";
import { PublicDiscoverExperience, discoverMomentArtwork } from "./PublicDiscoverExperience";

const data = vi.hoisted(() => ({
  state: "success", retry: vi.fn(),
  moments: [
    { id: "event-1", slug: "music-night", title: "Jazz night", image_url: null, banner_image_url: null, category: "music", location: "Kingston", venue_name: "Sample Venue", starts_at: "2030-01-02T20:00:00Z", timezone: "America/Jamaica", schedule_precision: "date", lifecycle: "upcoming", content_origin: "imported", reward: "Unverified reward" },
    { id: "event-2", slug: "food-market", title: "Food market", image_url: "/official-flyer.webp", banner_image_url: null, category: "food", location: "Kingston", venue_name: "Sample Hall", starts_at: "2030-01-03T20:00:00Z", timezone: "America/Jamaica", schedule_precision: "exact", lifecycle: "upcoming", content_origin: "stakeholder_created" },
  ],
  discoveries: [{ id: "place-1", slug: "food-place", title: "Lunch spot", category: "food", city: "Kingston", country: "Jamaica" }],
}));
const query = (rows: unknown) => ({ data: data.state === "success" ? rows : undefined, isLoading: data.state === "loading", isError: data.state === "error", refetch: data.retry });
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/contexts/MarketContext", () => ({ useMarket: () => ({ city: { id: "all-jamaica", name: "Kingston" }, country: { slug: "jamaica" } }) }));
vi.mock("@/lib/city-hubs", () => ({ matchesCityHub: () => true }));
vi.mock("@/hooks/useDiscoveries", () => ({ useDiscoveries: () => query(data.discoveries) }));
vi.mock("@/hooks/useCanonicalMomentFeed", () => ({ useCanonicalMomentFeed: () => query({ moments: data.moments }) }));
vi.mock("@/hooks/useDiscoveryDemand", () => ({ useDiscoveryDemand: () => ({ ...query([]), inbox: { city: "Kingston", questions: [] }, responsesByDemand: new Map() }) }));
vi.mock("@/hooks/useFindOrAsk", () => ({ useFindOrAskDiscoveries: () => query([]) }));
vi.mock("@/hooks/useOffers", () => ({ usePublicOffers: () => query([]) }));
vi.mock("@/components/discovery/FindOrAskEntry", () => ({ FindOrAskEntry: () => null }));
vi.mock("@/components/discovery/FindOrAskQuestionRail", () => ({ FindOrAskQuestionRail: () => null }));
vi.mock("@/components/discovery/FindOrAskDemandRail", () => ({ FindOrAskDemandRail: () => null }));
vi.mock("@/components/promorang/DemandSignalObject", () => ({ DemandSignalObject: () => null }));
vi.mock("@/components/promorang/TasteCalibration", () => ({ TasteCalibration: () => null }));
vi.mock("@/components/marketing/EditorialWorldRail", () => ({ EditorialWorldRail: () => null }));
vi.mock("@/components/SEO", () => ({ default: () => null }));
function NavigationProbe() { const location=useLocation(), navigate=useNavigate(); return <><span data-testid="current-url">{location.pathname+location.search}</span><button type="button" onClick={() => navigate(-1)}>Test back</button><PublicMobileNavigation /></>; }
function view(path = "/discover", locale = "en") {
  localStorage.setItem("promorang:locale", locale); localStorage.setItem("promorang:locale_explicit", "1");
  return render(<I18nProvider><MemoryRouter initialEntries={[path]}><PublicDiscoverExperience /><NavigationProbe /></MemoryRouter></I18nProvider>);
}
beforeEach(() => { data.state = "success"; data.retry.mockClear(); });
afterEach(() => { cleanup(); localStorage.clear(); });
it("puts real event routes first, preserves places, hides unverified imported rewards, and omits marketing hero", () => {
  view();
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Discover");
  expect(screen.queryByText("Find something worth doing.")).toBeNull();
  const jazz = screen.getByText("Jazz night").closest("a")!;
  const place = screen.getByText("Lunch spot").closest("a")!;
  expect(jazz.getAttribute("href")).toBe("/moments/music-night");
  expect(place.getAttribute("href")).toBe("/discoveries/food-place");
  expect(jazz.compareDocumentPosition(place) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(jazz.textContent).not.toContain("Unverified reward");
  expect(jazz.textContent).toContain("External listing");
  expect(screen.getByText("Food market").closest("a")?.textContent).not.toContain("External listing");
  expect(jazz.textContent).not.toMatch(/\d+:\d{2}/);
  expect(screen.getByText("Food market").closest("a")?.textContent).toMatch(/\d+:\d{2}.*(?:EST|GMT-5)/);
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Unverified reward" } });
  expect(screen.queryByText("Jazz night")).toBeNull();
});
it("keeps nine categories, six result types and keyboard-operable search/reset", () => {
  view();
  const category = screen.getByRole("combobox", { name: "Category" });
  expect(within(category).getAllByRole("option")).toHaveLength(9);
  expect(within(screen.getByRole("group", { name: "Show" })).getAllByRole("button")).toHaveLength(6);
  fireEvent.change(category, { target: { value: "food" } });
  expect(screen.queryByText("Jazz night")).toBeNull();
  expect(screen.getByText("Food market")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Events" }));
  expect(screen.queryByText("Lunch spot")).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "no match" } });
  expect(screen.queryByText("Food market")).toBeNull();
  expect(screen.getByRole("status")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /reset/i }));
  expect(screen.getByText("Jazz night")).toBeTruthy();
  expect(screen.getByText("Lunch spot")).toBeTruthy();
});
it("preserves deep-link result and search filters", () => {
  view("/discover?tab=moments&category=food&q=market");
  expect(screen.getByText("Food market")).toBeTruthy();
  expect(screen.queryByText("Jazz night")).toBeNull();
  expect(screen.queryByText("Lunch spot")).toBeNull();
  expect(screen.getByRole("button", { name: "Events" }).getAttribute("aria-pressed")).toBe("true");
});
it("renders reserved loading rows without false inventory or count badges", () => {
  data.state = "loading"; const {container} = view();
  expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(2);
  expect(screen.queryByText("Jazz night")).toBeNull();
  expect(screen.getByRole("button", {name:"Events"}).textContent).toBe("Events");
});
it("distinguishes network failure from empty and offers real retry", () => {
  data.state = "error"; const {container} = view("/discover?tab=moments");
  const state = container.querySelector(".discover-guide-state")!;
  expect(state.getAttribute("role")).toBe("status");
  fireEvent.click(within(state as HTMLElement).getByRole("button"));
  expect(data.retry).toHaveBeenCalledOnce();
  expect(screen.queryByText("Jazz night")).toBeNull();
});
it.each([["es-419", "Descubrir", "Categoría"], ["pt-BR", "Descobrir", "Categoria"]])("localizes compact controls in %s", (locale,title,category) => {
  view("/discover",locale);
  expect(screen.getByRole("heading", {level:1}).textContent).toBe(title);
  expect(screen.getByRole("combobox", {name:category})).toBeTruthy();
  expect(screen.getByText("Jazz night")).toBeTruthy();
});

it("keeps explicit tab and category choices in URL and restores them on back; typed query remains local until Enter", () => {
  view("/discover?via=sample");
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "jazz" } });
  expect(screen.getByTestId("current-url").textContent).toBe("/discover?via=sample");
  expect(screen.getByText("Jazz night")).toBeTruthy();
  fireEvent.submit(screen.getByRole("search"));
  expect(screen.getByTestId("current-url").textContent).toContain("q=jazz");
  fireEvent.click(screen.getByRole("button", { name: "Events" }));
  expect(screen.getByTestId("current-url").textContent).toContain("tab=moments");
  fireEvent.change(screen.getByRole("combobox", { name: "Category" }), { target: { value: "food" } });
  expect(screen.getByTestId("current-url").textContent).toContain("category=food");
  expect(screen.queryByText("Jazz night")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Test back" }));
  expect(screen.getByTestId("current-url").textContent).not.toContain("category=");
  expect(screen.getByText("Jazz night")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Events" }).getAttribute("aria-pressed")).toBe("true");
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
  expect(screen.getByTestId("current-url").textContent).not.toContain("q=");
  expect(screen.getByTestId("current-url").textContent).toContain("via=sample");
});
it.each(["perks", "offers"])("preserves offer deep-link alias %s and bottom nav selection", alias => {
  view(`/discover?tab=${alias}`);
  expect(screen.getByRole("button", { name: "Offers" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("link", { name: "Offers" }).getAttribute("aria-current")).toBe("page");
  fireEvent.click(screen.getByRole("button", { name: "All" }));
  expect(screen.getByTestId("current-url").textContent).toBe("/discover");
  expect(screen.getByText("Jazz night")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Discover" }).getAttribute("aria-current")).toBe("page");
});

it("omits passive empty result sections and keeps real collection links and direct tabs", () => {
  view();
  expect(screen.queryByRole("heading", {name:"Offers"})).toBeNull();
  expect(screen.queryByRole("heading", {name:"Questions"})).toBeNull();
  expect(screen.getByRole("navigation", {name:"Browse by category"}).querySelector('a[href="/discover/venues"]')).toBeNull();
  expect(screen.getByRole("navigation", {name:"Browse by category"}).querySelector('a[href="/music"]')).toBeTruthy();
  fireEvent.click(screen.getByRole("button", {name:"Offers"}));
  expect(screen.getByRole("status")).toBeTruthy();
  expect(screen.queryByText("Jazz night")).toBeNull();
});
it("shows an approved category illustration for missing artwork, prioritizes the actual supplied flyer and labels fallback truthfully", () => {
  view();
  const jazz = screen.getByText("Jazz night").closest("a")!;
  const official = screen.getByText("Food market").closest("a")!;
  expect(jazz.querySelector(".discover-event-art img")).toHaveAttribute("data-image-source","illustrative");
  expect(jazz.querySelector("img")).toHaveAttribute("data-image-category","nightlife");
  expect(jazz.querySelector("img")).toHaveAttribute("srcset");
  expect(within(jazz).getByText("Illustrative image")).toBeTruthy();
  expect(official.querySelector(".discover-event-art img")).toHaveAttribute("data-image-source","uploaded");
  expect(official.querySelector("img")).toHaveAttribute("src","/official-flyer.webp");
  expect(within(official).queryByText("Illustrative image")).toBeNull();
  fireEvent.error(official.querySelector("img")!);
  expect(official.querySelector("img")).toHaveAttribute("data-image-source","illustrative");
  expect(within(official).getByText("Illustrative image")).toBeTruthy();
});
it("uses a supplied banner if a regular event image is absent", () => {
  const original = data.moments;
  try {
    data.moments = original.map(moment => ({...moment, image_url: null, banner_image_url: "/source-banner.webp"}));
    view("/discover?tab=moments");
    const event = screen.getByText("Jazz night").closest("a")!;
    expect(event.querySelector("img")).toHaveAttribute("src","/source-banner.webp");
    expect(within(event).queryByText("Illustrative image")).toBeNull();
  } finally { data.moments=original; }
});
it("uses relevant existing art pools for aquatic, gospel, dance and family contexts without affecting other surfaces",()=>{
  expect(discoverMomentArtwork({title:"Open Water Swim",category:"Sport",description:"Aquatic competition"})).toEqual({category:"outdoors",preferredVariants:[2,8,10]});
  expect(discoverMomentArtwork({title:"Genesis Praise Fest",category:"music",description:"Gospel worship"})).toEqual({category:"nightlife",preferredVariants:[6]});
  expect(discoverMomentArtwork({title:"Talent Hunt",category:"Arts & Culture",description:"Youth Performing and visual arts"})).toEqual({category:"arts",preferredVariants:[3,5,7,8]});
  expect(discoverMomentArtwork({title:"Kiddies Village Concert",category:"Family & Culture",description:"Family event"})).toEqual({category:"community",preferredVariants:[3,8]});
  expect(discoverMomentArtwork({title:"Food market",category:"food",description:"Food and party snacks"})).toEqual({category:"dining"});
});
it("lists all matching actual event records rather than silently restricting a selected result type", () => {
  const original = data.moments;
  try {
    data.moments = Array.from({length: 7}, (_,i) => ({...original[0],id:`evt-${i}`,slug:`event-${i}`,title:`Jazz event ${i}`}));
    view("/discover?tab=moments");
    expect(screen.getByText("Jazz event 6").closest("a")?.getAttribute("href")).toBe("/moments/event-6");
  } finally { data.moments=original; }
});
