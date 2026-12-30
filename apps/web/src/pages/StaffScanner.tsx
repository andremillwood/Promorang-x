import { useI18n } from "@/i18n/I18nContext";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import SEO from "@/components/SEO";
import MerchantScannerStation from "@/components/merchant/MerchantScannerStation";
import { merchantCounterCopy } from "@/i18n/merchant-counter-copy";

export default function StaffScanner() {
  const { locale } = useI18n();
  const { user, organizations, activeOrgId } = useAuth();
  const business = organizations.find(org => org.id === activeOrgId);
  const copy = merchantCounterCopy[locale];
  return (
    <main data-merchant-counter-shell="" className="min-w-0 py-3 sm:py-6">
      <SEO title={copy.title} description={copy.subtitle} />
      <div className="mx-auto max-w-6xl space-y-3">
        <Link to="/dashboard" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" aria-hidden />{copy.back}</Link>
        <MerchantScannerStation key={[user?.id, activeOrgId].join(":")} venueName={business?.name} />
      </div>
    </main>
  );
}
