import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminDashboard from "./AdminDashboard";

const state = vi.hoisted(() => ({
  auth: { user: { id: "test-operator" } as { id: string } | null, session: { access_token: "test-token" }, loading: false },
  locale: "en",
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => state.auth }));
vi.mock("@/i18n/I18nContext", () => ({ useI18n: () => ({ locale: state.locale }) }));
vi.mock("@/lib/api", () => ({ API_BASE_URL: "https://example.invalid" }));
// Isolate the real navigation shell from panel-specific fetches and side effects.
vi.mock("@/components/admin/AdminUsersTab", () => ({ AdminUsersTab: () => <div data-testid="AdminUsersTab" /> }));
vi.mock("@/components/admin/AdminMomentsTab", () => ({ AdminMomentsTab: () => <div data-testid="AdminMomentsTab" /> }));
vi.mock("@/components/admin/AdminAnalyticsTab", () => ({ AdminAnalyticsTab: () => <div data-testid="AdminAnalyticsTab" /> }));
vi.mock("@/components/admin/AdminHostApplicationsTab", () => ({ AdminHostApplicationsTab: () => <div data-testid="AdminHostApplicationsTab" /> }));
vi.mock("@/components/admin/AdminPayoutsTab", () => ({ AdminPayoutsTab: () => <div data-testid="AdminPayoutsTab" /> }));
vi.mock("@/components/admin/AdminCreateMomentTab", () => ({ AdminCreateMomentTab: () => <div data-testid="AdminCreateMomentTab" /> }));
vi.mock("@/components/admin/AdminEconomyTab", () => ({ AdminEconomyTab: () => <div data-testid="AdminEconomyTab" /> }));
vi.mock("@/components/admin/AdminModerationTab", () => ({ AdminModerationTab: () => <div data-testid="AdminModerationTab" /> }));
vi.mock("@/components/admin/AdminConfigTab", () => ({ AdminConfigTab: () => <div data-testid="AdminConfigTab" /> }));
vi.mock("@/components/admin/AdminSupportTab", () => ({ AdminSupportTab: () => <div data-testid="AdminSupportTab" /> }));
vi.mock("@/components/admin/AdminOperationsTab", () => ({ AdminOperationsTab: () => <div data-testid="AdminOperationsTab" /> }));
vi.mock("@/components/admin/AdminPromoPushTab", () => ({ AdminPromoPushTab: () => <div data-testid="AdminPromoPushTab" /> }));
vi.mock("@/components/admin/AdminAccessRulesTab", () => ({ AdminAccessRulesTab: () => <div data-testid="AdminAccessRulesTab" /> }));
vi.mock("@/components/admin/AdminProofBuilderTab", () => ({ AdminProofBuilderTab: () => <div data-testid="AdminProofBuilderTab" /> }));
vi.mock("@/components/admin/AdminPioneerReviewTab", () => ({ AdminPioneerReviewTab: () => <div data-testid="AdminPioneerReviewTab" /> }));
vi.mock("@/components/admin/AdminCommandCenter", () => ({ AdminCommandCenter: () => <div data-testid="AdminCommandCenter" /> }));
vi.mock("@/components/admin/AdminAuditTab", () => ({ AdminAuditTab: () => <div data-testid="AdminAuditTab" /> }));
vi.mock("@/components/admin/AdminCatalogTab", () => ({ AdminCatalogTab: () => <div data-testid="AdminCatalogTab" /> }));
vi.mock("@/components/admin/AdminCommerceTab", () => ({ AdminCommerceTab: () => <div data-testid="AdminCommerceTab" /> }));
vi.mock("@/components/admin/AdminGrowthTab", () => ({ AdminGrowthTab: () => <div data-testid="AdminGrowthTab" /> }));
vi.mock("@/components/admin/AdminClaimablePagesTab", () => ({ AdminClaimablePagesTab: () => <div data-testid="AdminClaimablePagesTab" /> }));
vi.mock("@/components/admin/AdminLeadsCRM", () => ({ AdminLeadsCRM: () => <div data-testid="AdminLeadsCRM" /> }));
vi.mock("@/components/admin/AdminPresentsPanel", () => ({ AdminPresentsPanel: () => <div data-testid="AdminPresentsPanel" /> }));
vi.mock("@/components/admin/AdminEnrichmentReviewTab", () => ({ AdminEnrichmentReviewTab: () => <div data-testid="AdminEnrichmentReviewTab" /> }));
vi.mock("@/components/admin/AdminEventVerificationReviewTab", () => ({ AdminEventVerificationReviewTab: () => <div data-testid="AdminEventVerificationReviewTab" /> }));
vi.mock("@/components/admin/AdminDiscoveryAcquisitionTab", () => ({ AdminDiscoveryAcquisitionTab: () => <div data-testid="AdminDiscoveryAcquisitionTab" /> }));
vi.mock("@/components/campaigns/PromoPilotCompiler", () => ({ PromoPilotCompiler: () => <div data-testid="PromoPilotCompiler" /> }));
vi.mock("@/components/admin/AdminVerificationHub", () => ({ AdminVerificationHub: () => <div data-testid="AdminVerificationHub" /> }));
vi.mock("@/pages/admin/AftrHrsAdmin", () => ({ default: () => <div data-testid="AftrHrsAdmin" /> }));

function LocationIndicator() {
  const location = useLocation();
  return <output data-testid="location">{location.pathname + location.search}</output>;
}
function show(path = "/admin", role: { platformAdmin: boolean; moderator: boolean; masterAdmin?: boolean } = { platformAdmin: true, moderator: false }, status = 200) {
  const fetcher = vi.fn(async () => new Response(JSON.stringify({ success: true, ...role }), { status }));
  vi.stubGlobal("fetch", fetcher);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[path]}>
    <LocationIndicator />
    <Routes><Route path="/admin" element={<AdminDashboard />} /><Route path="/" element={<div>Public home</div>} /></Routes>
  </MemoryRouter></QueryClientProvider>);
  return fetcher;
}
beforeEach(() => { state.auth.user = { id: "test-operator" }; state.locale = "en"; });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Admin V2 navigation and server access", () => {
  it("renders the commercial command centre and changes workspace via native select and desktop tool search", async () => {
    const fetcher = show();
    await screen.findByTestId("AdminCommandCenter");
    expect(fetcher).toHaveBeenCalledWith("https://example.invalid/admin/access-snapshot", { headers: { Authorization: "Bearer test-token" } });
    const select = screen.getByRole("combobox", { name: "Admin tool" });
    expect(within(select).getAllByRole("option")).toHaveLength(28);
    fireEvent.change(select, { target: { value: "leads" } });
    await screen.findByTestId("AdminLeadsCRM");
    expect(screen.getByTestId("location")).toHaveTextContent("/admin?tab=leads");
    expect(screen.getByRole("link", { name: "External merchants" })).toHaveAttribute("href", "/admin/merchants");
    fireEvent.change(screen.getAllByRole("textbox", { name: "Find an admin tool" })[0], { target: { value: "commerce" } });
    fireEvent.click(screen.getByRole("button", { name: "Commerce & Orders" }));
    await screen.findByTestId("AdminCommerceTab");
    expect(screen.getByTestId("location")).toHaveTextContent("/admin?tab=commerce");
  });

  it("switches desktop workspaces without losing the authorized tool routes", async () => {
    show();
    await screen.findByTestId("AdminCommandCenter");
    const workspace = screen.getByRole("combobox", { name: "Administrative workspaces" });
    expect(within(workspace).getAllByRole("option")).toHaveLength(8);
    fireEvent.change(workspace, { target: { value: "Finance" } });
    await screen.findByTestId("AdminCommerceTab");
    expect(screen.getByTestId("location")).toHaveTextContent("/admin?tab=commerce");
    expect(screen.getByRole("button", { name: "Commerce & Orders" })).toHaveAttribute("aria-current", "page");
    fireEvent.click(screen.getByRole("button", { name: "Payouts & Escrow" }));
    await screen.findByTestId("AdminPayoutsTab");
    expect(screen.getByTestId("location")).toHaveTextContent("/admin?tab=payouts");
  });

  it("does not allow a moderator to deep-link to commerce or see financial tools", async () => {
    show("/admin?tab=commerce", { platformAdmin: false, moderator: true });
    await screen.findByTestId("AdminVerificationHub");
    expect(screen.queryByTestId("AdminCommerceTab")).not.toBeInTheDocument();
    const select = screen.getByRole("combobox", { name: "Admin tool" });
    expect(within(select).getAllByRole("option")).toHaveLength(6);
    const workspace = screen.getByRole("combobox", { name: "Administrative workspaces" });
    expect(within(workspace).getAllByRole("option")).toHaveLength(1);
    expect(within(workspace).queryByRole("option", { name: "Finance" })).not.toBeInTheDocument();
    expect(within(select).queryByRole("option", { name: "Commerce & Orders" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "External merchants" })).not.toBeInTheDocument();
  });

  it("excludes restricted audit when explicit server master capability is false", async () => {
    show("/admin?tab=audit", { platformAdmin: true, moderator: false, masterAdmin: false });
    await screen.findByTestId("AdminCommandCenter");
    expect(screen.getByText("This tool is not available for your current access.")).toHaveAttribute("role","status");
    const select = screen.getByRole("combobox", { name: "Admin tool" });
    expect(within(select).getAllByRole("option")).toHaveLength(27);
    expect(within(select).queryByRole("option", { name: /Audit ledger/ })).not.toBeInTheDocument();
    expect(screen.queryByTestId("AdminAuditTab")).not.toBeInTheDocument();
  });
  it("retains the explicit restricted audit route for a master administrator", async () => {
    show("/admin?tab=audit", { platformAdmin: true, moderator: false, masterAdmin: true });
    await screen.findByTestId("AdminAuditTab");
    expect(screen.getByRole("option", { name: "Audit ledger (master admin only)" })).toBeInTheDocument();
  });
  it("does not trust a signed-in user when the server denies access", async () => {
    show("/admin?tab=leads", { platformAdmin: false, moderator: false }, 403);
    await screen.findByText("Public home");
    expect(screen.queryByTestId("AdminLeadsCRM")).not.toBeInTheDocument();
  });

  it("redirects unsigned visitors without requesting protected data", async () => {
    state.auth.user = null;
    const fetcher = show("/admin?tab=commerce");
    await screen.findByText("Public home");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("offers a retry rather than showing fabricated zero data when the server is unavailable", async () => {
    show("/admin", { platformAdmin: false, moderator: false }, 503);
    expect(await screen.findByRole("alert")).toHaveTextContent("Unavailable");
    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
    expect(screen.queryByTestId("AdminCommandCenter")).not.toBeInTheDocument();
  });

  it.each([["es-419", "Finanzas", "Comercio y pedidos"], ["pt-BR", "Finanças", "Comércio e pedidos"]])("localizes the %s financial navigation", async (locale, group, label) => {
    state.locale = locale;
    show("/admin?tab=commerce");
    await screen.findByTestId("AdminCommerceTab");
    expect(screen.getByRole("heading", { name: group })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: label })).toBeInTheDocument();
  });
});
