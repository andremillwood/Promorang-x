import { useLocalizedText } from "@/i18n/I18nContext";
import { RoleWorkspaceTabs } from "@/components/dashboard/RoleWorkspaceTabs";
import { DashboardHero } from "@/components/dashboard/DashboardSurface";
import { useRoleWorkspaceTab } from "@/hooks/useRoleWorkspaceTab";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { Award, Coins, FileCheck2, Film, Link2, Target, Vote } from "lucide-react";
import { DiscoveryDemandInbox } from "@/components/discovery/DiscoveryDemandInbox";
import { Tabs, TabsContent } from "@/components/ui/tabs";

import CreatorReleaseWorkspaceBridge from "@/components/creator/CreatorReleaseWorkspaceBridge";
import CreatorAttributionMap from "@/components/creator/CreatorAttributionMap";
import CreatorEarningsVault from "@/components/creator/CreatorEarningsVault";
import CreatorReputationDeck from "@/components/creator/CreatorReputationDeck";
import CreatorProofDossier from "@/components/creator/CreatorProofDossier";
import openMic from "@/assets/moments/open-mic.jpg";

export function CreatorDashboardV2() {
  const localizedText = useLocalizedText();
  const { t: webT } = useWebI18n();
  const { activeTab, setActiveTab: handleTabChange } = useRoleWorkspaceTab("missions", ["demand", "missions", "studio", "proof", "attribution", "earnings", "reputation"]);


  const tabs = [
    { id: "demand", label: "Audience demand", hint: "What people are asking for", icon: Vote },
    { id: "missions", label: webT("people.opportunities"), hint: "Real release work", icon: Target },
    { id: "studio", label: localizedText("reliability.create-submit.a7f5bdb"), hint: "Publish through the release workspace", icon: Film },
    { id: "proof", label: "Proof dossier", hint: "Release → attribution → value", icon: FileCheck2 },
    { id: "attribution", label: "Attributed actions", hint: "What your work caused", icon: Link2 },
    { id: "earnings", label: webT("promoPushCreatorPage.statEarnings"), hint: "Approved and settled value", icon: Coins },
    { id: "reputation", label: webT("hosts.reputation"), hint: "What your proven work unlocks", icon: Award },
  ];

  return (
    <div data-role-workspace="creator" className="dark min-w-0 space-y-6 pb-16 text-white">
      <DashboardHero badge="Creator workspace" title={localizedText("reliability.publish-work-track-what-it.0052101")} description={localizedText("reliability.manage-releases-submit-proof-and.b4ae369")} imageSrc={openMic} actions={[{ label: localizedText("reliability.create-submit.a7f5bdb"), onClick: () => handleTabChange("studio"), icon: Film }]} />

      <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
        <RoleWorkspaceTabs label={localizedText("reliability.creator-workspace.b5bcc32")} items={tabs} />
        <TabsContent value="demand" className="mt-0"><DiscoveryDemandInbox role="creator" /></TabsContent>
        <TabsContent value="missions" className="mt-0"><CreatorReleaseWorkspaceBridge mode="work" /></TabsContent>
        <TabsContent value="studio" className="mt-0"><CreatorReleaseWorkspaceBridge mode="create" /></TabsContent>
        <TabsContent value="proof" className="mt-0"><CreatorProofDossier /></TabsContent>
        <TabsContent value="attribution" className="mt-0"><CreatorAttributionMap /></TabsContent>
        <TabsContent value="earnings" className="mt-0"><CreatorEarningsVault /></TabsContent>
        <TabsContent value="reputation" className="mt-0"><CreatorReputationDeck /></TabsContent>
      </Tabs>
    </div>
  );
}

export default CreatorDashboardV2;
