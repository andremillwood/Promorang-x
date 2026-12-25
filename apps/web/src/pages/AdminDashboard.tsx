import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { useAdminCopy } from "@/i18n/admin-operations-copy";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Users,
  Calendar,
  CheckCircle,
  Gift,
  Building2,
  MapPin,
  TrendingUp,
  Shield,
  BarChart3,
  Sparkles,
  DollarSign,
  Coins,
  Scale,
  Settings,
  Zap,
  LifeBuoy,
  Activity,
  Megaphone,
  KeyRound,
  Target,
  Store,
  ShoppingBag,
  ChevronDown,
  UserPlus,
  ContactRound,
  ClipboardCheck,
  Search,
  ShieldCheck,
  Radio,
  FileCheck,
  Music2,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import { AdminUsersTab } from "@/components/admin/AdminUsersTab";
import { AdminMomentsTab } from "@/components/admin/AdminMomentsTab";
import { AdminAnalyticsTab } from "@/components/admin/AdminAnalyticsTab";
import { AdminHostApplicationsTab } from "@/components/admin/AdminHostApplicationsTab";
import { AdminPayoutsTab } from "@/components/admin/AdminPayoutsTab";
import { AdminCreateMomentTab } from "@/components/admin/AdminCreateMomentTab";
import { AdminEconomyTab } from "@/components/admin/AdminEconomyTab";
import { AdminModerationTab } from "@/components/admin/AdminModerationTab";
import { AdminConfigTab } from "@/components/admin/AdminConfigTab";
import { AdminSupportTab } from "@/components/admin/AdminSupportTab";
import { AdminOperationsTab } from "@/components/admin/AdminOperationsTab";
import { AdminPromoPushTab } from "@/components/admin/AdminPromoPushTab";
import { AdminAccessRulesTab } from "@/components/admin/AdminAccessRulesTab";
import { AdminProofBuilderTab } from "@/components/admin/AdminProofBuilderTab";
import { AdminPioneerReviewTab } from "@/components/admin/AdminPioneerReviewTab";
import { AdminCommandCenter } from "@/components/admin/AdminCommandCenter";
import { AdminAuditTab } from "@/components/admin/AdminAuditTab";
import { AdminCatalogTab } from "@/components/admin/AdminCatalogTab";
import { AdminCommerceTab } from "@/components/admin/AdminCommerceTab";
import { AdminGrowthTab } from "@/components/admin/AdminGrowthTab";
import { AdminClaimablePagesTab } from "@/components/admin/AdminClaimablePagesTab";
import { AdminLeadsCRM } from "@/components/admin/AdminLeadsCRM";
import { AdminPresentsPanel } from "@/components/admin/AdminPresentsPanel";
import { AdminEnrichmentReviewTab } from "@/components/admin/AdminEnrichmentReviewTab";
import { AdminEventVerificationReviewTab } from "@/components/admin/AdminEventVerificationReviewTab";
import { AdminDiscoveryAcquisitionTab } from "@/components/admin/AdminDiscoveryAcquisitionTab";
import { PromoPilotCompiler } from "@/components/campaigns/PromoPilotCompiler";
import { AdminVerificationHub } from "@/components/admin/AdminVerificationHub";
import { AdminMobileToolSwitch } from "@/components/admin/AdminMobileToolSwitch";
import AftrHrsAdmin from "@/pages/admin/AftrHrsAdmin";

const ADMIN_TABS = new Set([
  "command",
  "verification-hub",
  "overview",
  "growth",
  "discovery",
  "leads",
  "proof-builder",
  "pioneer",
  "operations",
  "enrichment-review",
  "event-review",
  "promopush",
  "catalog",
  "commerce",
  "users",
  "moments",
  "applications",
  "payouts",
  "economy",
  "access",
  "audit",
  "moderation",
  "support",
  "config",
  "compiler",
  "create-moment",
  "claimable-pages",
  "aftrhrs",
]);

type AdminNavItem = {
  value: string;
  labelKey: string;
  icon: LucideIcon;
  badge?: string;
};

const ADMIN_NAV_GROUPS: Array<{ labelKey: string; items: AdminNavItem[] }> = [
  { labelKey: "Command Centre", items: [
    { value: "command", labelKey: "Today", icon: Activity },
    { value: "overview", labelKey: "Analytics & ROI", icon: BarChart3 },
    { value: "operations", labelKey: "Live Operations", icon: Activity },
  ] },
  { labelKey: "Acquisition", items: [
    { value: "leads", labelKey: "Leads & CRM", icon: ContactRound },
    { value: "growth", labelKey: "Growth opportunities", icon: TrendingUp },
    { value: "discovery", labelKey: "Discovery pipeline", icon: Target },
    { value: "claimable-pages", labelKey: "Owner acquisition", icon: UserPlus },
  ] },
  { labelKey: "Stakeholders", items: [
    { value: "users", labelKey: "User Accounts", icon: Users },
    { value: "applications", labelKey: "Host Applications", icon: Sparkles },
  ] },
  { labelKey: "Inventory & Distribution", items: [
    { value: "moments", labelKey: "Moments Directory", icon: Calendar },
    { value: "create-moment", labelKey: "Create Moment", icon: Calendar },
    { value: "catalog", labelKey: "Catalog Manager", icon: Store },
    { value: "promopush", labelKey: "PromoPush Broadcast", icon: Megaphone },
    { value: "aftrhrs", labelKey: "AftrHrs", icon: Music2 },
  ] },
  { labelKey: "Campaigns", items: [
    { value: "compiler", labelKey: "Campaign Compiler", icon: Radio },
    { value: "proof-builder", labelKey: "Proof Builder", icon: CheckCircle },
  ] },
  { labelKey: "Finance", items: [
    { value: "commerce", labelKey: "Commerce & Orders", icon: ShoppingBag },
    { value: "payouts", labelKey: "Payouts & Escrow", icon: DollarSign },
    { value: "economy", labelKey: "Gem Economy", icon: Coins },
  ] },
  { labelKey: "Support & Trust", items: [
    { value: "support", labelKey: "Support Desk", icon: LifeBuoy },
    { value: "verification-hub", labelKey: "Verification Hub", icon: ShieldCheck },
    { value: "moderation", labelKey: "Moderation Queue", icon: Scale },
    { value: "pioneer", labelKey: "Pioneer Audit", icon: Target },
    { value: "enrichment-review", labelKey: "Scout Proof Review", icon: ClipboardCheck },
    { value: "event-review", labelKey: "Event Evidence", icon: Calendar },
    { value: "audit", labelKey: "Audit Ledger", icon: Shield },
  ] },
  { labelKey: "System", items: [
    { value: "access", labelKey: "Access & PromoKeys", icon: KeyRound },
    { value: "config", labelKey: "System Config", icon: Settings },
  ] },
];

const AdminDashboard = () => {
  const copy = useAdminCopy();
  const { user, session, loading: authLoading } = useAuth();
  const access = useQuery({
    queryKey: ["admin-access-snapshot", user?.id],
    enabled: !!user && !!session?.access_token,
    retry: false,
    staleTime: 0,
    refetchInterval: 60000,
    queryFn: async () => {
      const response = await fetch(API_BASE_URL + "/admin/access-snapshot", { headers: { Authorization: "Bearer " + session?.access_token } });
      if (response.status === 403 || response.status === 401) return { permitted: false, platformAdmin: false };
      if (!response.ok) throw new Error(String(response.status));
      const payload = await response.json();
      if (payload.success !== true || typeof payload.platformAdmin !== "boolean" || typeof payload.moderator !== "boolean") throw new Error();
      return { permitted: payload.platformAdmin || payload.moderator, platformAdmin: payload.platformAdmin === true, masterAdmin: typeof payload.masterAdmin === "boolean" ? payload.masterAdmin : undefined };
    },
  });
  const isPlatformAdmin = access.data?.platformAdmin === true;
  const isAdmin = access.data?.permitted === true;
  const defaultTab = isPlatformAdmin ? "command" : "verification-hub";
  const canOpenRestrictedAudit = isPlatformAdmin && access.data?.masterAdmin !== false;
  const allowedTabs = isPlatformAdmin ? ADMIN_TABS : new Set(["verification-hub", "moderation", "pioneer", "enrichment-review", "event-review", "support"]);
  const visibleTabs = canOpenRestrictedAudit ? allowedTabs : new Set([...allowedTabs].filter(tab => tab !== "audit"));
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const initialTab = requestedTab && visibleTabs.has(requestedTab) ? requestedTab : defaultTab;
  const [activeTab, setActiveTab] = useState(initialTab);
  const [navSearch, setNavSearch] = useState("");

  useEffect(() => {
    setActiveTab(requestedTab && visibleTabs.has(requestedTab) ? requestedTab : defaultTab);
  }, [requestedTab, isPlatformAdmin, canOpenRestrictedAudit]);

  const handleTabChange = (value: string) => {
    if (!visibleTabs.has(value)) return;
    setActiveTab(value);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", value);
      return next;
    });
  };

  const navGroups = ADMIN_NAV_GROUPS.map(g => ({ ...g, label: copy(g.labelKey), items: g.items.filter(item => visibleTabs.has(item.value)).map(item => ({ ...item, label: copy(item.value === "audit" ? "Audit ledger (master admin only)" : item.labelKey) })) })).filter(g => g.items.length);
  const allNavItems = navGroups.flatMap(g => g.items);

  const activeItem = allNavItems.find((item) => item.value === activeTab) || allNavItems[0];

  // Find which group contains the activeTab
  const currentGroupIndex = navGroups.findIndex((g) =>
    g.items.some((item) => item.value === activeTab)
  );
  const selectedGroup = currentGroupIndex !== -1 ? navGroups[currentGroupIndex] : navGroups[0];

  const showExternalMerchants = isPlatformAdmin && ["Acquisition", "Stakeholders"].includes(selectedGroup.labelKey);

  if (authLoading || (!!user && !!session && access.isPending)) {
    return (
      <div role="status" aria-label={copy("Loading administrative access")} className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (access.isError) return <div role="alert" className="m-4 rounded-xl border border-destructive/40 p-4"><p>{copy("Unavailable")}</p><Button onClick={() => access.refetch()} variant="outline" className="mt-3">{copy("Refresh")}</Button></div>;
  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div data-admin-surface className="w-full space-y-2 lg:space-y-6 pb-20 text-foreground animate-in fade-in-50 duration-300">
      <AdminMobileToolSwitch
        groups={navGroups}
        activeTab={visibleTabs.has(activeTab) ? activeTab : defaultTab}
        onChange={handleTabChange}
        search={navSearch}
        onSearch={setNavSearch}
      />

      <div className="admin-content-frame lg:pt-6">
        <section className="lg:border-b lg:border-border lg:pb-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="hidden text-xs font-semibold uppercase tracking-widest text-primary lg:block">{"PROMORANG"} / {copy("Operations")}</p>
              <h1 className="sr-only mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl lg:not-sr-only">{selectedGroup.label}</h1>
              <p className="mt-1 hidden text-sm text-muted-foreground lg:block">{activeItem.label}</p>
            </div>
            <div className="relative hidden w-64 lg:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input aria-label={copy("Find an admin tool")} value={navSearch} onChange={(e) => setNavSearch(e.target.value)}
                placeholder={copy("Find an admin tool")} className="h-11 rounded-lg border-border bg-background pl-9 text-foreground placeholder:text-muted-foreground" />
            </div>
          </div>
          <nav aria-label={copy("Administrative workspaces")} className="mt-4 hidden flex-wrap gap-x-4 gap-y-2 lg:flex">
            {navGroups.map((group) => {
              const Icon = group.items[0].icon;
              const active = group.label === selectedGroup.label;
              return <button key={group.label} type="button" aria-pressed={active}
                onClick={() => handleTabChange(group.items[0].value)}
                className={cn("flex min-h-11 items-center gap-2 border-b-2 px-2 text-left text-sm font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff9a5d]",
                  active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
                <Icon className="h-4 w-4" aria-hidden="true" />{group.label}
              </button>;
            })}
          </nav>
          <nav aria-label={selectedGroup.label + " · " + copy("Tools")} className={cn("flex-wrap gap-2 lg:mt-4 lg:border-t lg:border-border lg:pt-4", showExternalMerchants ? "flex" : "hidden lg:flex")}>
            {selectedGroup.items.map((item) => {
              const Icon = item.icon;
              return <button key={item.value} type="button" aria-current={activeTab === item.value ? "page" : undefined}
                onClick={() => handleTabChange(item.value)}
                className={cn("hidden min-h-11 items-center gap-2 rounded-lg px-3 text-sm lg:inline-flex focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff9a5d]",
                  activeTab === item.value ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent hover:text-accent-foreground")}>
                <Icon className="h-4 w-4" aria-hidden="true" />{item.label}
              </button>;
            })}
            {showExternalMerchants && <Link to="/admin/merchants" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff6500]/10 px-3 text-sm font-semibold text-primary hover:bg-[#ff6500]/20"><Building2 className="h-4 w-4" />{copy("External merchants")}</Link>}
          </nav>
          {navSearch.trim() && <div className="mt-4 grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2 lg:grid-cols-3" aria-label={copy("Search results")}>
            {allNavItems.filter((item) => item.label.toLowerCase().includes(navSearch.trim().toLowerCase())).map((item) =>
              <button key={item.value} type="button" onClick={() => { handleTabChange(item.value); setNavSearch(""); }}
                className="min-h-11 rounded-lg px-3 text-left text-sm text-foreground hover:bg-accent hover:text-accent-foreground">{item.label}</button>)}
            {(isPlatformAdmin && copy("External merchants").toLowerCase().includes(navSearch.trim().toLowerCase())) && <Link to="/admin/merchants" className="min-h-11 rounded-lg px-3 py-3 text-sm text-primary">{copy("External merchants")}</Link>}
            {!allNavItems.some((item) => item.label.toLowerCase().includes(navSearch.trim().toLowerCase())) && !(isPlatformAdmin && copy("External merchants").toLowerCase().includes(navSearch.trim().toLowerCase())) && <p role="status" className="text-sm text-muted-foreground">{copy("No matching tools.")}</p>}
          </div>}
        </section>
      </div>

      {/* 2. Admin Main Viewport: same canonical frame as the operating header. */}
      <div className="admin-content-frame min-w-0 pb-16 pt-0 lg:pt-6">
        {requestedTab && !visibleTabs.has(requestedTab) && ADMIN_TABS.has(requestedTab) && <p role="status" className="mb-4 border-y border-border py-3 text-sm text-muted-foreground">{copy("This tool is not available for your current access.")}</p>}
        <Tabs value={visibleTabs.has(activeTab) ? activeTab : defaultTab} onValueChange={handleTabChange} className="space-y-8">
          <TabsContent value="command" className="mt-0">
            <AdminCommandCenter auditAvailable={canOpenRestrictedAudit} />
          </TabsContent>

          <TabsContent value="verification-hub" className="mt-0">
            <AdminVerificationHub platformAdmin={isPlatformAdmin} auditAvailable={canOpenRestrictedAudit} />
            </TabsContent>

            <TabsContent value="overview" className="mt-0">
              <AdminAnalyticsTab />
            </TabsContent>

            <TabsContent value="growth" className="mt-0">
              <AdminGrowthTab />
            </TabsContent>

            <TabsContent value="discovery" className="mt-0">
              <AdminDiscoveryAcquisitionTab />
            </TabsContent>

            <TabsContent value="leads" className="mt-0">
              <AdminLeadsCRM />
            </TabsContent>

            <TabsContent value="moments" className="mt-0">
              <AdminMomentsTab />
            </TabsContent>

            <TabsContent value="claimable-pages" className="mt-0">
              <AdminClaimablePagesTab />
            </TabsContent>

            <TabsContent value="users" className="mt-0">
              <AdminUsersTab />
            </TabsContent>

            <TabsContent value="applications" className="mt-0">
              <AdminHostApplicationsTab />
            </TabsContent>

            <TabsContent value="pioneer" className="mt-0">
              <AdminPioneerReviewTab />
            </TabsContent>

            <TabsContent value="enrichment-review" className="mt-0">
              <AdminEnrichmentReviewTab />
            </TabsContent>

            <TabsContent value="event-review" className="mt-0">
              <AdminEventVerificationReviewTab />
            </TabsContent>

            <TabsContent value="aftrhrs" className="mt-0">
              <AftrHrsAdmin />
            </TabsContent>

            <TabsContent value="operations" className="mt-0">
              <AdminOperationsTab />
            </TabsContent>

            <TabsContent value="moderation" className="mt-0">
              <AdminModerationTab />
            </TabsContent>

            <TabsContent value="payouts" className="mt-0">
              <AdminPayoutsTab />
            </TabsContent>

            <TabsContent value="economy" className="mt-0">
              <AdminEconomyTab />
            </TabsContent>

            <TabsContent value="access" className="mt-0">
              <AdminAccessRulesTab />
            </TabsContent>

            <TabsContent value="audit" className="mt-0">
              <AdminAuditTab />
            </TabsContent>

            <TabsContent value="promopush" className="mt-0">
              <AdminPromoPushTab />
            </TabsContent>

            <TabsContent value="catalog" className="mt-0">
              <AdminCatalogTab />
            </TabsContent>

            <TabsContent value="commerce" className="mt-0">
              <AdminCommerceTab />
            </TabsContent>

            <TabsContent value="support" className="mt-0">
              <AdminSupportTab />
            </TabsContent>

            <TabsContent value="compiler" className="mt-0">
              <PromoPilotCompiler />
            </TabsContent>

            <TabsContent value="proof-builder" className="mt-0">
              <AdminProofBuilderTab />
            </TabsContent>

            <TabsContent value="config" className="mt-0">
              <AdminConfigTab />
            </TabsContent>

            <TabsContent value="create-moment" className="mt-0">
              <AdminCreateMomentTab />
            </TabsContent>
          </Tabs>
        </div>
    </div>
  );
};

export default AdminDashboard;
