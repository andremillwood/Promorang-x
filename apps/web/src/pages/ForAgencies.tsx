import { useI18n } from "@/i18n/I18nContext";
import { roleMarketingCopy } from "@/i18n/role-marketing-copy";
import { authPathForReturn } from "@/lib/post-auth-next";
import MarketRoleLanding from "@/components/marketing/MarketRoleLanding";

export default function ForAgencies() {
  const { t, locale } = useI18n();
  const copy = roleMarketingCopy[locale] || roleMarketingCopy.en;
  return (
    <MarketRoleLanding
      role="agency"
      seoTitle={t("commercial.promorang.for.agencies.turn.market.signals.into.clearer.25")}
      seoDescription={t("commercial.see.what.people.want.coordinate.the.right.client.26")}
      intro={t("marketing.agencyIntro")}
      primaryCta={{ label: t("compression.agencyCta"), href: authPathForReturn("/dashboard?view=studio&tab=clients&role=agency",{mode:"signup",role:"agency"}) }}
      secondaryCta={{ label: copy.forBrands, href: "/for-brands" }}
      responseDetail={t("commercial.turn.the.signal.into.a.campaign.offer.moment.31")}
      proofDetail={t("commercial.separate.reach.attributed.actions.and.confirmed.outcomes.so.33")}
      promoCardDetail={t("marketing.cardCopy")}
      truthGates={[
        t("commercial.reach.is.not.conversion.34"),
        t("commercial.results.need.context.before.they.become.roi.35"),
        t("commercial.interest.is.not.availability.36"),
        t("commercial.approval.and.settlement.are.different.steps.37"),
      ]}
    />
  );
}
