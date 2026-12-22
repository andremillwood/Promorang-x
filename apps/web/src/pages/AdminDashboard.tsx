import { useEffect, useState, useMemo } from "react";
import { Link, Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin, usePlatformStats } from "@/hooks/useAdmin";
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
import { useI18n } from "@/i18n/I18nContext";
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
  label: string;
  icon: LucideIcon;
  badge?: string;
};

const ADMIN_NAV_GROUPS: Array<{ label: string; items: AdminNavItem[] }> = [
  { label: "Command Centre", items: [
    { value: "command", label: "Today", icon: Activity },
    { value: "overview", label: "Analytics & ROI", icon: BarChart3 },
    { value: "operations", label: "Live Operations", icon: Activity },
  ] },
  { label: "Acquisition", items: [
    { value: "leads", label: "Leads & CRM", icon: ContactRound },
    { value: "growth", label: "Growth opportunities", icon: TrendingUp },
    { value: "discovery", label: "Discovery pipeline", icon: Target },
    { value: "claimable-pages", label: "Owner acquisition", icon: UserPlus },
  ] },
  { label: "Stakeholders", items: [
    { value: "users", label: "User Accounts", icon: Users },
    { value: "applications", label: "Host Applications", icon: Sparkles },
  ] },
  { label: "Inventory & Distribution", items: [
    { value: "moments", label: "Moments Directory", icon: Calendar },
    { value: "create-moment", label: "Create Moment", icon: Calendar },
    { value: "catalog", label: "Catalog Manager", icon: Store },
    { value: "promopush", label: "PromoPush Broadcast", icon: Megaphone },
    { value: "aftrhrs", label: "AftrHrs", icon: Music2 },
  ] },
  { label: "Campaigns", items: [
    { value: "compiler", label: "Campaign Compiler", icon: Radio },
    { value: "proof-builder", label: "Proof Builder", icon: CheckCircle },
  ] },
  { label: "Finance", items: [
    { value: "commerce", label: "Commerce & Orders", icon: ShoppingBag },
    { value: "payouts", label: "Payouts & Escrow", icon: DollarSign },
    { value: "economy", label: "Gem Economy", icon: Coins },
  ] },
  { label: "Support & Trust", items: [
    { value: "support", label: "Support Desk", icon: LifeBuoy },
    { value: "verification-hub", label: "Verification Hub", icon: ShieldCheck },
    { value: "moderation", label: "Moderation Queue", icon: Scale },
    { value: "pioneer", label: "Pioneer Audit", icon: Target },
    { value: "enrichment-review", label: "Scout Proof Review", icon: ClipboardCheck },
    { value: "event-review", label: "Event Evidence", icon: Calendar },
    { value: "audit", label: "Audit Ledger", icon: Shield },
  ] },
  { label: "System", items: [
    { value: "access", label: "Access & PromoKeys", icon: KeyRound },
    { value: "config", label: "System Config", icon: Settings },
  ] },
];

const AdminDashboard = () => {
  const { t: webT } = useI18n();
  const { t, formatNumber } = useI18n();
  const { user, loading: authLoading } = useAuth();
  const isAdmin = useIsAdmin();
  const { data: stats, isLoading: statsLoading } = usePlatformStats();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab");
  const initialTab = requestedTab && ADMIN_TABS.has(requestedTab) ? requestedTab : "command";
  const [activeTab, setActiveTab] = useState(initialTab);
  const [navSearch, setNavSearch] = useState("");

  useEffect(() => {
    setActiveTab(requestedTab && ADMIN_TABS.has(requestedTab) ? requestedTab : "command");
  }, [requestedTab]);

  const handleTabChange = (value: string) => {
    setActiveTab(value);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("tab", value);
      return next;
    });
  };

  const allNavItems = useMemo(() => {
    return ADMIN_NAV_GROUPS.flatMap((g) => g.items);
  }, []);

  const activeItem = allNavItems.find((item) => item.value === activeTab) || allNavItems[0];

  // Find which group contains the activeTab
  const currentGroupIndex = ADMIN_NAV_GROUPS.findIndex((g) =>
    g.items.some((item) => item.value === activeTab)
  );
  const selectedGroup = currentGroupIndex !== -1 ? ADMIN_NAV_GROUPS[currentGroupIndex] : ADMIN_NAV_GROUPS[0];

  if (authLoading || isAdmin === undefined) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  if (!user || !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div data-admin-surface className="w-full space-y-6 pb-20 text-white animate-in fade-in-50 duration-300">
      <AdminMobileToolSwitch
        groups={ADMIN_NAV_GROUPS}
        activeTab={activeTab}
        onChange={handleTabChange}
        search={navSearch}
        onSearch={setNavSearch}
      />

      <div className="admin-content-frame pt-4 sm:pt-6">
        <section className="rounded-2xl border border-white/10 bg-[#141416] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#ff9a5d]">PROMORANG / Operations</p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{selectedGroup.label}</h1>
              <p className="mt-1 text-sm text-white/65">{activeItem.label}</p>
            </div>
            <div className="relative hidden w-64 lg:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60" />
              <Input aria-label="Find an admin tool" value={navSearch} onChange={(e) => setNavSearch(e.target.value)}
                placeholder="Find an admin tool…" className="h-11 rounded-lg border-white/15 bg-black/30 pl-9 text-white placeholder:text-white/55" />
            </div>
          </div>
          <nav aria-label="Administrative workspaces" className="mt-6 hidden grid-cols-4 gap-2 lg:grid xl:grid-cols-8">
            {ADMIN_NAV_GROUPS.map((group) => {
              const Icon = group.items[0].icon;
              const active = group.label === selectedGroup.label;
              return <button key={group.label} type="button" aria-pressed={active}
                onClick={() => handleTabChange(group.items[0].value)}
                className={cn("flex min-h-16 flex-col items-start justify-center gap-2 rounded-lg border px-3 text-left text-xs font-medium transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff9a5d]",
                  active ? "border-[#ff6500]/55 bg-[#ff6500]/10 text-[#ffab75]" : "border-white/10 text-white/75 hover:bg-white/5")}>
                <Icon className="h-4 w-4" aria-hidden="true" />{group.label}
              </button>;
            })}
          </nav>
          <nav aria-label={selectedGroup.label + " tools"} className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
            {selectedGroup.items.map((item) => {
              const Icon = item.icon;
              return <button key={item.value} type="button" aria-current={activeTab === item.value ? "page" : undefined}
                onClick={() => handleTabChange(item.value)}
                className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#ff9a5d]",
                  activeTab === item.value ? "bg-white/10 text-white" : "text-white/70 hover:bg-white/5 hover:text-white")}>
                <Icon className="h-4 w-4" aria-hidden="true" />{item.label}
              </button>;
            })}
            {["Acquisition", "Stakeholders"].includes(selectedGroup.label) && <Link to="/admin/merchants" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff6500]/10 px-3 text-sm font-semibold text-[#ffab75] hover:bg-[#ff6500]/20"><Building2 className="h-4 w-4" />External merchants</Link>}
          </nav>
          {navSearch.trim() && <div className="mt-4 grid gap-2 rounded-lg border border-white/10 p-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Search results">
            {allNavItems.filter((item) => item.label.toLowerCase().includes(navSearch.trim().toLowerCase())).map((item) =>
              <button key={item.value} type="button" onClick={() => { handleTabChange(item.value); setNavSearch(""); }}
                className="min-h-11 rounded-lg px-3 text-left text-sm text-white/80 hover:bg-white/5">{item.label}</button>)}
            {"external merchants".includes(navSearch.trim().toLowerCase()) && <Link to="/admin/merchants" className="min-h-11 rounded-lg px-3 py-3 text-sm text-[#ffab75]">External merchants</Link>}
            {!allNavItems.some((item) => item.label.toLowerCase().includes(navSearch.trim().toLowerCase())) && !"external merchants".includes(navSearch.trim().toLowerCase()) && <p role="status" className="text-sm text-white/70">No matching tools.</p>}
          </div>}
        </section>
      </div>

      {/* 2. Admin Main Viewport: same canonical frame as the operating header. */}
      <div className="admin-content-frame min-w-0 pb-16 pt-2 sm:pt-4 lg:pt-6">
        <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-8">
          <TabsContent value="command" className="mt-0">
            <AdminCommandCenter />
          </TabsContent>

          <TabsContent value="verification-hub" className="mt-0">
            <AdminVerificationHub />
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
              <a href="/admin/merchants" className="inline-block mb-5 bg-orange-400 text-black font-bold px-4 py-3">External merchants ↗</a>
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
