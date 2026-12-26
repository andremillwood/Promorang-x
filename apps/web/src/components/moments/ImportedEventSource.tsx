import { ExternalLink } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { importedListingCopy } from "@/i18n/imported-listing-copy";
import { safeEvidenceUrl } from "@/lib/imported-listing-claims";

export function ImportedEventSource({ sourceUrl, compact = false }: { sourceUrl?: string | null; compact?: boolean }) {
  const { locale } = useI18n();
  const copy = importedListingCopy[locale];
  const href = safeEvidenceUrl(sourceUrl || "");
  const action = href ? <a href={href} target="_blank" rel="noopener noreferrer" className={`${compact ? "moment-entry-source-cta" : "mt-5"} inline-flex min-h-12 items-center gap-2 bg-orange-500 px-5 text-sm font-semibold text-black`}>{copy.eventSourceAction}<ExternalLink className="h-4 w-4 shrink-0" /></a> : null;
  return <div>
    <h2 className="editorial-source-title text-white">{copy.eventSourceTitle}</h2>
    {compact && action}
    <p className="editorial-support mt-2 text-white/75">{copy.eventSourceCopy}</p>
    {!compact && action}
  </div>;
}
