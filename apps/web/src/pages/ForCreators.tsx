import { useI18n } from "@/i18n/I18nContext";
import { roleMarketingCopy } from "@/i18n/role-marketing-copy";
import MarketRoleLanding from "@/components/marketing/MarketRoleLanding";
import { authPathForReturn } from "@/lib/post-auth-next";

export default function ForCreators() {
  const { t, locale } = useI18n();
  const copy = roleMarketingCopy[locale] || roleMarketingCopy.en;
  return (
    <MarketRoleLanding
      role="creator"
      seoTitle={t("commercial.promorang.for.creators.turn.attention.into.movement.people.12")}
      seoDescription={t("commercial.find.what.your.audience.cares.about.share.what.13")}
      intro={t("marketing.creatorIntro")}
      primaryCta={{ label: t("compression.creatorCta"), href: authPathForReturn("/dashboard?view=studio", { mode: "signup", role: "creator" }) }}
      secondaryCta={{ label: copy.browseOpportunities, href: "/discover" }}
      responseDetail={t("commercial.introduce.a.place.lead.people.into.a.moment.18")}
      proofDetail={t("commercial.shares.and.clicks.show.reach.check.ins.claims.20")}
      promoCardDetail={t("marketing.cardCopy")}
      truthGates={[
        t("commercial.views.are.not.participation.21"),
        t("commercial.sharing.is.not.the.same.as.showing.up.22"),
        t("commercial.credit.follows.confirmed.actions.23"),
        t("commercial.interest.does.not.mean.availability.24"),
      ]}
    />
  );
}
