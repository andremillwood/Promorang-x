import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { withI18n } from "@/test/withI18n";
import { useContext, type ReactNode } from "react";
import { MobileNavigationOwner } from "@/components/navigation/MobileNavigationOwner";
import AppLayout from "./AppLayout";

const auth = vi.hoisted(() => ({ user: null as null | { id: string }, roles: [], activeRole: "participant", loading: false, profile: null }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/components/culture/PublicHomeBar", () => ({ PublicHomeBar: () => <header>Public header</header> }));
vi.mock("@/components/Footer", () => ({ default: ({ showCta }: { showCta: boolean }) => <footer data-show-cta={String(showCta)}>Public footer</footer> }));
vi.mock("@/components/Header", () => ({ default: () => <header>Fallback header</header> }));
vi.mock("@/components/RankCelebrationModal", () => ({ RankCelebrationModal: () => null }));
vi.mock("@/components/DashboardLayout", () => ({ default: ({ children, currentRole }: { children: ReactNode; currentRole: string }) => <section aria-label={`Workspace ${currentRole}`}>{children}</section> }));
vi.mock("@/components/layouts/ParticipantWorldLayout", () => ({ ParticipantWorldLayout: ({ children }: { children: ReactNode }) => <section aria-label="Participant shell">{children}</section> }));
afterEach(() => { cleanup(); auth.user = null; auth.activeRole = "participant"; });
function OwnershipProbe() { return <p>{useContext(MobileNavigationOwner) ? "Shell owns navigation" : "Page owns navigation"}</p>; }
function mount(path: string) { render(withI18n(<MemoryRouter initialEntries={[path]}><AppLayout><OwnershipProbe /></AppLayout></MemoryRouter>)); }

it.each(["/", "/shop", "/shop/item", "/discover?tab=wants", "/discoveries/local", "/live", "/business/start?resume=1", "/help", "/help?intro=1&extra=1"])("provides public navigation and footer clearance on %s", path => {
  mount(path);
  expect(screen.getAllByRole("navigation")).toHaveLength(1);
  expect(screen.getByRole("contentinfo").closest(".public-navigation-shell")).not.toBeNull();
  expect(screen.getByText("Shell owns navigation")).toBeInTheDocument();
});
it.each(["/auth", "/onboarding", "/drop/sample", "/aftrhrs", "/help?intro=1"])("does not add navigation to focused flow %s", path => {
  mount(path); expect(screen.queryByRole("navigation")).toBeNull(); expect(screen.queryByRole("contentinfo")).toBeNull();
});
it.each(["/discover", "/search?q=music", "/demand", "/create?launch=content", "/create?launch=choose", "/create/moment?intent=attend", "/memories/owned", "/offers/coffee"])("preserves the authenticated participant shell on %s", path => {
  auth.user = { id: "test-user" }; mount(path);
  expect(screen.getByRole("region", { name: "Participant shell" })).toBeInTheDocument();
  expect(screen.getByText("Shell owns navigation")).toBeInTheDocument();
  expect(screen.queryByRole("contentinfo")).toBeNull();
});
it.each(["merchant", "brand", "agency"])("preserves active %s role on a workspace direct link", role => {
  auth.user = { id: "test-user" }; auth.activeRole = role; mount("/dashboard");
  expect(screen.getByRole("region", { name: `Workspace ${role}` })).toBeInTheDocument();
  expect(auth.activeRole).toBe(role);
  expect(screen.queryByRole("contentinfo")).toBeNull();
});

it.each(["/for-creators", "/for-merchants", "/solutions/hospitality", "/about", "/join", "/business/start", "/creators", "/creators/public-handle"])("keeps the page-specific next step without an unrelated footer CTA on %s", path => {
  mount(path);
  expect(screen.getByRole("contentinfo")).toHaveAttribute("data-show-cta", "false");
});

it.each(["merchant","host","creator","brand","agency","admin"])("preserves %s workspace when opening Create", role => {
  auth.user = { id: "test-user" }; auth.activeRole = role; mount("/create?launch=content");
  expect(screen.getByRole("region", { name: `Workspace ${role}` })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Participant shell" })).not.toBeInTheDocument();
});
it.each(["merchant","host","creator","brand","agency","admin","promoter","marketing"])("keeps the %s operating shell on Today", role=>{
  auth.user={id:"test-user"};auth.activeRole=role;mount("/today");
  expect(screen.getByRole("region",{name:`Workspace ${role}`})).toBeInTheDocument();
  expect(screen.queryByRole("region",{name:"Participant shell"})).toBeNull();
});
it("an explicit People view keeps the participant shell without modifying the operator's active role",()=>{
  auth.user={id:"test-user"};auth.activeRole="merchant";mount("/dashboard?view=people");
  expect(screen.getByRole("region",{name:"Participant shell"})).toBeInTheDocument();
  expect(auth.activeRole).toBe("merchant");
});
it.each(["guest","participant","merchant"])("shows offline notice in the %s shell and keeps existing route content",role=>{
 const online=vi.spyOn(window.navigator,"onLine","get").mockReturnValue(false);
 if(role!=="guest"){auth.user={id:"test-user"};auth.activeRole=role}
 mount(role==="guest"?"/":"/today");
 expect(screen.getByText("You're offline.")).toBeVisible();
 expect(screen.getByText("Shell owns navigation")).toBeVisible();
 online.mockRestore();
});
