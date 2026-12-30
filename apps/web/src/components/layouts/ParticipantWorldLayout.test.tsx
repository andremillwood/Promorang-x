import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, useLocation } from "react-router-dom";
import { withI18n } from "@/test/withI18n";
import type { Locale } from "@/i18n/translations";
import { ParticipantWorldLayout } from "./ParticipantWorldLayout";

const { auth, walletRead } = vi.hoisted(() => ({
  auth: {
    user: { id: "synthetic-user", email: "fixture@example.invalid", user_metadata: {} },
    profile: { full_name: "Fixture User", points: 123456, keys: 876543, gems: 987654 } as Record<string, unknown> | null,
    activeRole: "participant",
    roles: ["participant", "merchant"],
    setActiveRole: vi.fn(),
    signOut: vi.fn(),
  },
  walletRead: vi.fn(() => { throw new Error("Shell should not read an unreconciled wallet"); }),
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/hooks/useEconomy", () => ({ useUserBalance: walletRead }));
vi.mock("@/contexts/MarketContext", () => ({ useMarket: () => ({ city: { name: "Kingston" } }) }));
vi.mock("@/components/promocard/PromoCardPresence", () => ({
  PromoCardAccessMark: () => null,
  PromoCardNavCount: () => null,
}));
vi.mock("@/components/HeaderSearchPreview", () => ({ HeaderSearchPreview: () => null }));
vi.mock("@/components/LanguageSelector", () => ({ LanguageSelector: () => null }));

function CurrentRoute() { return <output data-testid="current-route">{useLocation().pathname}</output>; }
function mount(locale: Locale = "en", route = "/card") {
  return render(withI18n(<MemoryRouter initialEntries={[route]}>
    <ParticipantWorldLayout><CurrentRoute /></ParticipantWorldLayout>
  </MemoryRouter>, locale));
}
async function openAccount() {
  fireEvent.keyDown(screen.getByRole("button", { name: "Open account menu for Fixture" }), { key: "Enter" });
  await waitFor(() => expect(document.querySelector('[data-wallet-status="menu"]')).toBeInTheDocument());
}
beforeEach(() => {
  walletRead.mockClear();
  auth.profile = { full_name: "Fixture User", points: 123456, keys: 876543, gems: 987654 };
  auth.activeRole = "participant";
  auth.setActiveRole.mockClear();
  auth.signOut.mockClear();
});
afterEach(cleanup);

describe("participant shell balance truth", () => {
  it.each([
    ["en", "Open wallet", "Balances not verified"],
    ["es-419", "Abrir billetera", "Saldos sin verificar"],
    ["pt-BR", "Abrir carteira", "Saldos não verificados"],
  ] as const)("does not read or render fallback balances and preserves Wallet in %s", async (locale, open, status) => {
    mount(locale);
    const header = document.querySelector('[data-wallet-status="header"]');
    expect(header).toHaveAttribute("href", "/wallet");
    expect(header).toHaveAccessibleName(`${open}. ${status}`);
    expect(header).toHaveTextContent(status);
    expect(document.body).not.toHaveTextContent(/123,?456|876,?543|987,?654/);
    expect(walletRead).not.toHaveBeenCalled();
    await openAccount();
    const menu = document.querySelector('[data-wallet-status="menu"]');
    expect(menu).toHaveAttribute("href", "/wallet");
    expect(menu).toHaveAttribute("role", "menuitem");
    expect(menu).toHaveAccessibleName(`${open}. ${status}`);
    expect(document.body).not.toHaveTextContent(/123,?456|876,?543|987,?654/);
    fireEvent.click(menu!);
    expect(screen.getByTestId("current-route")).toHaveTextContent("/wallet");
    await waitFor(() => expect(document.querySelector('[data-wallet-status="menu"]')).not.toBeInTheDocument());
  });

  it("keeps the same truthful state if there is no profile and preserves primary navigation", () => {
    auth.profile = null;
    mount();
    const header = document.querySelector('[data-wallet-status="header"]');
    expect(header).toHaveTextContent("Balances not verified");
    expect(header).not.toHaveTextContent(/\b0\b/);
    expect(walletRead).not.toHaveBeenCalled();
    const navLinks = [...document.querySelectorAll("nav a")];
    expect(navLinks.filter(link => link.getAttribute("href") === "/card")).toHaveLength(2);
    expect(navLinks.filter(link => link.getAttribute("href") === "/card").every(link => link.getAttribute("aria-current") === "page")).toBe(true);
    expect(navLinks.some(link => link.getAttribute("href") === "/vault")).toBe(true);
    expect(auth.setActiveRole).not.toHaveBeenCalled();
  });

  it("provides explicit introduction replay without changing account state", async () => {
    mount();
    await openAccount();
    expect(screen.getByRole("menuitem", {name:"App introduction"})).toHaveAttribute("href","/help?intro=1");
    expect(auth.signOut).not.toHaveBeenCalled();
    expect(auth.setActiveRole).not.toHaveBeenCalled();
  });

  it("does not alter role switching and retains available roles", async () => {
    mount();
    await openAccount();
    const merchant = screen.getByRole("menuitem", { name: "Merchant" });
    fireEvent.click(merchant);
    expect(auth.setActiveRole).toHaveBeenCalledWith("merchant");
    expect(screen.getByTestId("current-route")).toHaveTextContent("/today");
    expect(walletRead).not.toHaveBeenCalled();
  });
});

it.each(["/demand?ask=1","/create?launch=content","/create/moment?intent=attend"])("marks Ask/Post active and keeps every primary destination on %s",route=>{
  mount("en",route);
  const links = [...document.querySelectorAll("nav a")];
  const asks=links.filter(link=>link.getAttribute("href")==="/demand?ask=1");
  expect(asks).toHaveLength(2);
  expect(asks.every(link=>link.getAttribute("aria-current")==="page")).toBe(true);
  for(const path of ["/today","/discover","/card","/vault"]) expect(links.filter(link=>link.getAttribute("href")===path)).toHaveLength(2);
  expect(links.filter(link=>link.getAttribute("aria-current")==="page")).toHaveLength(2);
});

it.each(["/creators","/creators/example"])("keeps Discover active in participant creator discovery: %s",route=>{
  mount("en",route);
  const links=[...document.querySelectorAll('nav a[href="/discover"]')];
  expect(links).toHaveLength(2);
  expect(links.every(link=>link.getAttribute("aria-current")==="page")).toBe(true);
  expect(auth.setActiveRole).not.toHaveBeenCalled();
});

it("collapses the desktop rail without losing the current destination or its accessible name", () => {
  mount("en", "/scenes");
  const nav = document.getElementById("participant-primary")!;
  const toggle = nav.querySelector("button")!;
  expect(toggle).toHaveAttribute("aria-expanded", "true");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "false");
  expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);
  expect(nav.querySelector('[aria-current="page"]')).toHaveAccessibleName("Scenes");
  expect(nav.querySelector('a[href="/today"]')).toHaveAccessibleName("Home");
  fireEvent.click(toggle);
  expect(toggle).toHaveAttribute("aria-expanded", "true");
});
