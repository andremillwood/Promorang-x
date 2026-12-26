import { seoText } from "@/i18n/seo-copy";
import { useI18n } from "@/i18n/I18nContext";
import MarketRoleLanding from "@/components/marketing/MarketRoleLanding";
import { authPathForReturn } from "@/lib/post-auth-next";

export default function Hosting() {
  const { t } = useI18n();
  return (
    <MarketRoleLanding
      role="host"
      seoTitle={seoText("hostingTitle")}
      seoDescription={t("commercial.see.what.people.are.asking.for.decide.whether.1")}
      intro={t("marketing.hostIntro")}
      primaryCta={{ label: t("compression.hostCta"), href: authPathForReturn("/propose/new?from=hosting&role=host", { mode: "signup", role: "host" }) }}
      secondaryCta={{ label: t("compression.seeDemand"), href: "/discover?tab=wants" }}
      responseDetail={t("commercial.set.the.place.time.capacity.and.access.clearly.5")}
      proofDetail={t("commercial.rsvps.show.intent.check.in.or.the.configured.7")}
      promoCardDetail={t("marketing.cardCopy")}
      truthGates={[
        t("commercial.rsvp.is.not.attendance.8"),
        t("commercial.a.strong.signal.does.not.create.an.event.9"),
        t("commercial.submitted.proof.still.needs.confirmation.10"),
        t("commercial.a.claim.is.not.the.same.as.confirmation.11"),
      ]}
    />
  );
}
