import { useI18n } from "@/i18n/I18nContext";
import { authPathForReturn } from "@/lib/post-auth-next";
import MarketRoleLanding from "@/components/marketing/MarketRoleLanding";

export default function ForCommunities() {
  const { t } = useI18n();
  return (
    <MarketRoleLanding
      role="community"
      seoTitle={t("commercial.promorang.for.communities.turn.shared.interest.into.a.38")}
      seoDescription={t("commercial.give.shared.interests.a.home.help.people.find.39")}
      intro={t("marketing.communityIntro")}
      primaryCta={{ label: t("compression.communityCta"), href: authPathForReturn("/propose/new?from=community&role=host",{mode:"signup",role:"host"}) }}
      secondaryCta={{ label: t("compression.communityExplore"), href: "/scenes" }}
      responseDetail={t("commercial.a.scene.can.lead.into.a.moment.offer.43")}
      proofDetail={t("commercial.attendance.and.completed.actions.can.become.part.of.45")}
      promoCardDetail={t("marketing.cardCopy")}
      truthGates={[
        t("commercial.a.scene.is.bigger.than.one.moment.46"),
        t("commercial.joining.a.scene.is.not.attendance.47"),
        t("commercial.votes.show.interest.not.turnout.48"),
        t("commercial.ideas.become.public.when.they.are.ready.49"),
      ]}
    />
  );
}
