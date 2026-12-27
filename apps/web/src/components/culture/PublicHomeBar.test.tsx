import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import { PublicHomeBar } from "./PublicHomeBar";

const auth = vi.hoisted(() => ({ user: null as null | { id: string } }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/components/location/CityQuickSwitcher", () => ({ CityQuickSwitcher: () => <button>Kingston &amp; St. Andrew</button> }));
vi.mock("@/components/LanguageSelector", () => ({ LanguageSelector: () => <button>Language</button> }));
beforeEach(() => { auth.user = null; });

function header(route: string) {
  return render(<MemoryRouter initialEntries={[route]}>{withI18n(<PublicHomeBar />)}</MemoryRouter>);
}

describe("public navigation destinations", () => {
  it("keeps offers distinct from discovery when a search is present", () => {
    header("/discover?tab=perks&q=coffee");
    for (const link of screen.getAllByRole("link", { name: "Offers" })) expect(link).toHaveAttribute("aria-current", "page");
    for (const link of screen.getAllByRole("link", { name: "Discover" })) expect(link).not.toHaveAttribute("aria-current");
    expect(screen.getAllByRole("link", { name: "For business" })[0]).toHaveAttribute("href", "/solutions");
  });
  it("retains the shop active state on category pages", () => {
    header("/shop/category/services");
    for (const link of screen.getAllByRole("link", { name: "Shop" })) expect(link).toHaveAttribute("aria-current", "page");
  });
  it("keeps anonymous sign-in and signed-in card entry separate", () => {
    const view = header("/");
    expect(document.querySelector('a[href="/auth?mode=login&role=participant"]')).toBeInTheDocument();
    view.unmount(); auth.user = { id: "test-user" }; header("/");
    expect(document.querySelector('a[href="/card"]')).toBeInTheDocument();
    expect(document.querySelector('a[href="/auth?mode=login&role=participant"]')).not.toBeInTheDocument();
  });
});

it("keeps the complete desktop business menu usable through a separate accessible control", async () => {
  header("/");
  const trigger=screen.getByRole("button",{name:"For business menu"});
  expect(screen.getAllByRole("link",{name:"For business"})[0]).toHaveAttribute("href","/solutions");
  expect(trigger).toHaveAttribute("aria-expanded","false");
  const {fireEvent}=await import("@testing-library/react");
  fireEvent.keyDown(trigger,{key:"Enter"});
  expect(await screen.findByRole("menu")).toBeInTheDocument();
  expect(screen.getByRole("menuitem",{name:"For Merchants"})).toHaveAttribute("href","/for-merchants");
  expect(screen.getByRole("menuitem",{name:"For Creators"})).toHaveAttribute("href","/for-creators");
  expect(screen.getByRole("menuitem",{name:"For Brands"})).toHaveAttribute("href","/for-brands");
  expect(screen.queryByRole("menuitem",{name:/vaults|staking|dividends/i})).not.toBeInTheDocument();
});

it("marks creator discovery as Discover, not offers or events",()=>{
  header("/creators/public-handle");
  expect(screen.getAllByRole("link",{name:"Discover"}).every(link=>link.getAttribute("aria-current")==="page")).toBe(true);
  expect(screen.getAllByRole("link",{name:"Offers"}).every(link=>!link.hasAttribute("aria-current"))).toBe(true);
});
