import { useLocalizedText } from "@/i18n/I18nContext";
import CreatorReleaseWorkspaceBridge from "@/components/creator/CreatorReleaseWorkspaceBridge";
import CreatorAttributionMap from "@/components/creator/CreatorAttributionMap";
import CreatorEarningsVault from "@/components/creator/CreatorEarningsVault";

export function CreatorProofDossier() {
  const localizedText = useLocalizedText();
  return (
    <div className="min-w-0 space-y-8" data-proof-family="creator-proof-dossier">
      <header>
        <h2 className="font-sans text-2xl font-semibold tracking-tight">{localizedText("reliability.work-attribution-and-earnings.f062919")}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{localizedText("reliability.review-your-published-work-the.dd7f1a9")}</p>
        <nav aria-label={localizedText("reliability.proof-sections.39da157")} className="mt-3 flex flex-wrap gap-2">
          {[["work", "Work records"], ["attribution", "Attribution"], ["earnings", "Earnings"]].map(([id, label]) => <a key={id} href={`#creator-proof-${id}`} className="inline-flex min-h-11 items-center rounded-sm  px-4 text-sm hover:bg-muted">{label}</a>)}
        </nav>
      </header>
      <section id="creator-proof-work" className="scroll-mt-24"><CreatorReleaseWorkspaceBridge mode="work" /></section>
      <section id="creator-proof-attribution" className="scroll-mt-24"><CreatorAttributionMap /></section>
      <section id="creator-proof-earnings" className="scroll-mt-24"><CreatorEarningsVault /></section>
    </div>
  );
}

export default CreatorProofDossier;
