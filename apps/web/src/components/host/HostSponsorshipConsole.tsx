import { useLocalizedText } from "@/i18n/I18nContext";
import { HostSponsorshipRequests } from "@/components/host/SponsorshipRequests";

export function HostSponsorshipConsole() {
  const localizedText = useLocalizedText();
  return (
    <div className="min-w-0 space-y-5">
      <header>
        <h2 className="font-sans text-2xl font-semibold tracking-tight">{localizedText("reliability.sponsorship-requests.dfef49b")}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{localizedText("reliability.review-offers-and-respond-to.af967ae")}</p>
      </header>
      <HostSponsorshipRequests />
    </div>
  );
}

export default HostSponsorshipConsole;
