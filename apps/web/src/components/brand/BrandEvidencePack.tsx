import { useLocalizedText } from "@/i18n/I18nContext";
import { O2OAnalyticsPanel } from "@/components/analytics/O2OAnalyticsPanel";
import BrandIntelligenceConsole from "@/components/brand/BrandIntelligenceConsole";

export default function BrandEvidencePack() {
  const localizedText = useLocalizedText();
  return (
    <div className="min-w-0 space-y-8">
      <header>
        <h2 className="font-sans text-2xl font-semibold tracking-tight">{localizedText("reliability.campaign-evidence.3e2947e")}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{localizedText("reliability.review-linked-activity-alongside-campaign.70e3b18")}</p>
      </header>
      <O2OAnalyticsPanel audience="brand" />
      <BrandIntelligenceConsole compact />
    </div>
  );
}
