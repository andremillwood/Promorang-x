import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { roleMarketingCopy } from "@/i18n/role-marketing-copy";
import MarketRoleLanding from "@/components/marketing/MarketRoleLanding";

export default function ForCauses() {
  const { t: webT, locale } = useWebI18n();
  const copy = (roleMarketingCopy[locale] || roleMarketingCopy.en).cause;
  return (
    <MarketRoleLanding
      role="cause"
      seoTitle="PROMORANG for Causes — Mobilize around real needs"
      seoDescription="See what communities care about, give people a meaningful way to respond, and understand what participation followed."
      intro={webT("marketing.causeIntro")}
      primaryCta={{ label: copy.primary, href: "/contact?service=cause" }}
      secondaryCta={{ label: webT("compression.seeDemand"), href: "/discover?tab=wants" }}
      responseDetail={copy.responseDetail}
      proofDetail={copy.proofDetail}
      promoCardDetail={webT("marketing.cardCopy")}
      truthGates={copy.gates}
    />
  );
}
