import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/i18n/I18nContext";
import { saveLocalePreference } from "@/i18n/geo-locale";
import { peekPostAuthNext } from "@/lib/post-auth-next";
import Dashboard from "./Dashboard";
import ProtectedRoute from "@/components/ProtectedRoute";

const session = vi.hoisted(() => ({
  user: null as { id: string } | null,
  activeRole: null as string | null,
  loading: false,
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => session }));
vi.mock("@/hooks/useUserIntentContinuity", () => ({ useUserIntentContinuity: () => ({ activeDraft: null, dismissDraft: vi.fn() }) }));
vi.mock("@/components/intent/ResumeMomentumBanner", () => ({ ResumeMomentumBanner: () => null }));
vi.mock("@/components/notifications/MobileNotificationBridgeBanner", () => ({ MobileNotificationBridgeBanner: () => null }));
vi.mock("@/components/dashboard/RoleJobFirstGuide", () => ({ RoleJobFirstGuide: ({ role }: { role: string }) => <output data-testid="studio-role">{role}</output> }));
vi.mock("@/components/dashboard/ManagedWorkspaceContext", () => ({ ManagedWorkspaceContext: () => null }));
// Deliberately mock only leaf workspaces: the real Dashboard dispatch and ProtectedRoute
// determine which child may mount. These fixtures do not authenticate to any service.
vi.mock("@/pages/PeopleHome", () => ({ default: () => <h1>Today fixture</h1> }));
vi.mock("@/components/dashboards/ParticipantDashboardV2", () => ({ default: () => <h1>Participant studio fixture</h1> }));
vi.mock("@/components/dashboards/CreatorDashboardV2", () => ({ default: () => <h1>Creator studio fixture</h1> }));
vi.mock("@/components/dashboards/HostDashboardV2", () => ({ default: () => <h1>Host studio fixture</h1> }));
vi.mock("@/components/dashboards/BrandDashboardV2", () => ({ default: () => <h1>Brand studio fixture</h1> }));
vi.mock("@/components/dashboards/MerchantDashboardV2", () => ({ default: () => <h1>Merchant studio fixture</h1> }));
vi.mock("@/components/dashboards/AgencyDashboard", () => ({ default: () => <h1>Agency studio fixture</h1> }));

const protectedWork = vi.fn();
function ProtectedChild() {
  protectedWork();
  return <h1>Private work fixture</h1>;
}
function LocationProbe() {
  const location = useLocation();
  const navigate = useNavigate();
  return <><output data-testid="location">{location.pathname}{location.search}{location.hash}</output><button onClick={() => navigate("/dashboard?view=studio&role=admin")}>Open studio</button></>;
}
function mount(path: string) {
  return render(<I18nProvider><MemoryRouter initialEntries={[path]}><LocationProbe /><Routes>
    <Route path="/dashboard" element={<Dashboard />} />
    <Route path="/auth" element={<h1>Auth fixture</h1>} />
    <Route path="/admin" element={<h1>Admin authorization boundary fixture</h1>} />
    <Route path="/promopush/promoter" element={<h1>Promoter portal fixture</h1>} />
    <Route path="/promopush" element={<h1>Marketing campaign workspace fixture</h1>} />
    <Route path="/offers/promocard" element={<ProtectedRoute><ProtectedChild /></ProtectedRoute>} />
    <Route path="/business/pilot/:pilotId" element={<ProtectedRoute><ProtectedChild /></ProtectedRoute>} />
    <Route path="/host/moments/:momentId/guests" element={<ProtectedRoute><ProtectedChild /></ProtectedRoute>} />
    <Route path="/card" element={<ProtectedRoute><ProtectedChild /></ProtectedRoute>} />
  </Routes></MemoryRouter></I18nProvider>);
}
beforeEach(() => {
  session.user = { id: "synthetic-stakeholder" };
  session.activeRole = "participant";
  session.loading = false;
  localStorage.clear(); sessionStorage.clear(); saveLocalePreference("en");
  protectedWork.mockClear();
});
afterEach(cleanup);
const roles = [["participant", "Participant"], ["creator", "Creator"], ["host", "Host"], ["merchant", "Merchant"], ["brand", "Brand"], ["agency", "Agency"]] as const;
describe.each(roles)("actual Dashboard dispatch for %s", (role, title) => {
  it("lands in Today, switching to the verified active role's Studio rather than trusting a query parameter", async () => {
    session.activeRole = role;
    mount("/dashboard");
    expect(await screen.findByRole("heading", { name: "Today fixture" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Open studio" }));
    expect(await screen.findByRole("heading", { name: title + " studio fixture" })).toBeInTheDocument();
    expect(screen.getByTestId("studio-role")).toHaveTextContent(role);
    expect(screen.queryByRole("heading", { name: "Admin authorization boundary fixture" })).not.toBeInTheDocument();
  });
});

it("routes a loaded admin session into the separate admin authorization boundary, not a mocked grant of authorization", async () => {
  session.activeRole = "admin";
  mount("/dashboard");
  expect(await screen.findByRole("heading", { name: "Admin authorization boundary fixture" })).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent("/admin?tab=command");
});

it.each([
  ["admin", "/admin?tab=command", "Admin authorization boundary fixture"],
  ["promoter", "/promopush/promoter", "Promoter portal fixture"],
  ["marketing", "/promopush", "Marketing campaign workspace fixture"],
] as const)("opens the actual dedicated studio for %s, not the participant studio", async (role, path, title) => {
  session.activeRole = role;
  mount("/dashboard?view=studio&role=participant");
  expect(await screen.findByRole("heading", { name:title })).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent(path);
  expect(screen.queryByRole("heading",{name:"Participant studio fixture"})).not.toBeInTheDocument();
});
it.each(["promoter","marketing"])("retains the canonical Today entry for %s", async role => {
  session.activeRole=role;mount("/dashboard");
  expect(await screen.findByRole("heading", {name:"Today fixture"})).toBeInTheDocument();
});

it("does not mount a workspace while identity loads, then sends an unsigned session to auth", async () => {
  session.user = null; session.loading = true;
  const mounted = mount("/dashboard?view=studio");
  expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  mounted.unmount(); session.loading = false; mount("/dashboard?view=studio");
  expect(await screen.findByRole("heading", { name: "Auth fixture" })).toBeInTheDocument();
  expect(screen.getByTestId("location")).toHaveTextContent("/auth?next=%2Fdashboard%3Fview%3Dstudio");
});

it("preserves preview-to-studio destination through sign-in without a role grant", async () => {
  session.user=null;mount("/dashboard?view=studio&tab=clients&role=agency");
  expect(await screen.findByRole("heading",{name:"Auth fixture"})).toBeInTheDocument();
  const url=screen.getByTestId("location").textContent || "";
  expect(new URLSearchParams(url.split("?")[1]).get("next")).toBe("/dashboard?view=studio&tab=clients&role=agency");
  expect(screen.queryByRole("heading",{name:"Agency studio fixture"})).not.toBeInTheDocument();
});

it.each([
  ["/offers/promocard?draft=safe#terms","merchant"],
  ["/business/pilot/synthetic?stage=review#next","merchant"],
  ["/host/moments/synthetic/guests?tab=arrivals#checkin",null],
  ["/card?aim=food#use-this",null],
] as const)("preserves a protected destination for signed-out navigation: %s", async (path, expectedRole) => {
  session.user = null;
  mount(path);
  expect(await screen.findByRole("heading", { name: "Auth fixture" })).toBeInTheDocument();
  const route = screen.getByTestId("location").textContent || "";
  const params = new URL(route, "https://example.invalid").searchParams;
  expect(params.get("next")).toBe(path);
  if (expectedRole) expect(params.get("role")).toBe(expectedRole);
  expect(peekPostAuthNext()).toBe(path);
  expect(protectedWork).not.toHaveBeenCalled();
});

it("does not mount protected content during loading; mounts it for a loaded synthetic session without granting role-level privileges", async () => {
  session.loading = true;
  const pending = mount("/card");
  expect(protectedWork).not.toHaveBeenCalled();
  pending.unmount();
  session.loading = false;
  mount("/card");
  expect(await screen.findByRole("heading", { name: "Private work fixture" })).toBeInTheDocument();
});
