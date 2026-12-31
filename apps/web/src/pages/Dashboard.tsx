import { useAuth } from "@/contexts/AuthContext";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";
import { Suspense, lazy } from "react";
import { ResumeMomentumBanner } from "@/components/intent/ResumeMomentumBanner";
import { useUserIntentContinuity } from "@/hooks/useUserIntentContinuity";
import { MobileNotificationBridgeBanner } from "@/components/notifications/MobileNotificationBridgeBanner";
import { RoleJobFirstGuide } from "@/components/dashboard/RoleJobFirstGuide";
import { ManagedWorkspaceContext } from "@/components/dashboard/ManagedWorkspaceContext";
import { useI18n } from "@/i18n/I18nContext";
import { authPathForReturn, defaultPostAuthPath } from "@/lib/post-auth-next";

const PeopleHome = lazy(() => import("@/pages/PeopleHome"));
const ParticipantDashboardV2 = lazy(() => import("@/components/dashboards/ParticipantDashboardV2"));
const CreatorDashboardV2 = lazy(() => import("@/components/dashboards/CreatorDashboardV2"));
const HostDashboardV2 = lazy(() => import("@/components/dashboards/HostDashboardV2"));
const BrandDashboardV2 = lazy(() => import("@/components/dashboards/BrandDashboardV2"));
const MerchantDashboardV2 = lazy(() => import("@/components/dashboards/MerchantDashboardV2"));
const AgencyDashboard = lazy(() => import("@/components/dashboards/AgencyDashboard"));

const dashboardFallback = (
  <div className="flex min-h-[40vh] items-center justify-center">
    <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
  </div>
);

const dashboardByRole = {
  participant: ParticipantDashboardV2,
  creator: CreatorDashboardV2,
  host: HostDashboardV2,
  brand: BrandDashboardV2,
  merchant: MerchantDashboardV2,
  agency: AgencyDashboard,
} as const;

const Dashboard = () => {
  const { t } = useI18n();
  const { user, activeRole, loading } = useAuth();
  const { activeDraft, dismissDraft } = useUserIntentContinuity();
  const [params] = useSearchParams();
  const location = useLocation();
  const studioView = params.get("view") === "studio";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-muted-foreground">{t("common.loading")}</div>
      </div>
    );
  }

  if (!user) {
    const returnTo = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to={studioView ? authPathForReturn(returnTo) : "/auth"} replace />;
  }

  // The existing dedicated destinations own these workspaces. Never show a
  // participant dashboard while the selected role is an operator role.
  if (activeRole === "admin" || (studioView && (activeRole === "promoter" || activeRole === "marketing"))) {
    return <Navigate to={defaultPostAuthPath(activeRole)} replace />;
  }

  const resolvedRole = activeRole || "participant";
  // Today is the canonical entry surface for every role. Operational role
  // dashboards remain available as an explicit Studio view instead of
  // silently replacing the cross-role experience after a workspace switch.
  const showStudio = studioView;
  const ResolvedDashboard = showStudio
    ? (dashboardByRole[resolvedRole] || ParticipantDashboardV2)
    : PeopleHome;

  if (!showStudio) {
    return (
      <Suspense fallback={dashboardFallback}>
        <PeopleHome />
      </Suspense>
    );
  }

  const merchantCounter = resolvedRole === "merchant" && params.get("tab") === "redemptions";
  const guidance = <>
    <RoleJobFirstGuide role={resolvedRole} />
    <MobileNotificationBridgeBanner />
    {activeDraft && <ResumeMomentumBanner draft={activeDraft} onDismiss={dismissDraft} />}
  </>;
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-6">
      <ManagedWorkspaceContext />
      {!merchantCounter ? guidance : null}
      <Suspense fallback={dashboardFallback}>
        <ResolvedDashboard />
      </Suspense>
      {merchantCounter ? guidance : null}
    </div>
  );
};

export default Dashboard;
