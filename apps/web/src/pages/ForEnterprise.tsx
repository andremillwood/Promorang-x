import { useI18n } from "@/i18n/I18nContext";
import { roleMarketingCopy } from "@/i18n/role-marketing-copy";
import MarketRoleLanding from "@/components/marketing/MarketRoleLanding";

export default function ForEnterprise() {
  const { t, locale } = useI18n();
  const copy = (roleMarketingCopy[locale] || roleMarketingCopy.en).enterprise;
  return (
    <MarketRoleLanding
      role="enterprise"
      seoTitle="PROMORANG for enterprise — Coordinate market action across teams and locations"
      seoDescription="Give teams and locations one way to see market demand, coordinate responses, and understand what happened across the program."
      intro={t("marketing.enterpriseIntro")}
      primaryCta={{ label: copy.primary, href: "/contact?service=enterprise" }}
      secondaryCta={{ label: copy.secondary, href: "/how-it-works" }}
      responseDetail={copy.responseDetail}
      proofDetail={copy.proofDetail}
      promoCardDetail={t("marketing.cardCopy")}
      truthGates={copy.gates}
    />
  );
}
