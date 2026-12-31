import { stakeholderStoryboardCopy } from "@/i18n/stakeholder-storyboard-copy";
import { useLocalizedText as useGrowthText, useI18n } from "@/i18n/I18nContext";
import { commercialText } from "@/i18n/commercial-presentation";
import { stakeholderCaptureCopy } from "@/i18n/stakeholder-capture-copy";
import { commercialRoleCopy } from "@/i18n/commercial-role-copy";
import { seoText } from "@/i18n/seo-copy";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { buildMerchantDemandOpening, merchantAuthHref, readMerchantDemand } from "@/lib/merchant-demand";
import { CommercialRoleLanding } from "@/components/marketing/CommercialRoleLanding";
import { PilotPreview } from "@/components/merchant/PilotPreview";

export default function ForMerchants() {
  const growthT = useGrowthText();
  const { t, locale } = useI18n();
  const copy = commercialRoleCopy(locale);
  const {user} = useAuth();
  const [searchParams] = useSearchParams();
  const claimVenue = searchParams.get("claimVenue") || searchParams.get("venue");
  const answers = readMerchantDemand(searchParams);
  const demand = answers ? buildMerchantDemandOpening(answers) : null;
  const registerHref = merchantAuthHref(user, "/dashboard/venues/add");
  const claimCopy=stakeholderCaptureCopy[locale]||stakeholderCaptureCopy.en;
  const claim = claimVenue ? {
    href: "/contact?service=venue-claim",
    state:{venueReviewName:claimVenue.trim().slice(0,120)},
    label: claimCopy.label,
    title:claimVenue,description:claimCopy.description
  } : undefined;
  return <CommercialRoleLanding role="merchant"
    seoTitle={claimVenue ? t("commercial.placeSeo",{place:claimVenue}) : seoText("merchantsTitle")}
    seoDescription={t("commercial.more.visits.stronger.quiet.periods.product.movement.and.93")}
    primary={claim}
    showExperience={!claimVenue && !demand}
    secondary={[
      ...(claimVenue ? [{href:"/business/start",label:copy.chooseGoal}] : [{href:registerHref,label:t("commercial.register.your.place.137")}]),
      {href:"/merchant/acquisition",label:growthT("growth.open-acquisition-desk")},
    ]}
    context={<>
      {claimVenue&&<Link className="compact-business-more" to="/discover/venues">{claimCopy.browse}</Link>}
      {demand && <div className="compact-business-context"><h2>{t("commercial.your.saved.demand.brief.98")}</h2><p>{commercialText(demand.window,t)}</p><p>{commercialText(demand.when,t)===demand.when ? t("commercial.merchantPreview.capacity",{window:commercialText(demand.window,t)}) : commercialText(demand.when,t)}</p><p>{commercialText(demand.who,t)}</p></div>}
    </>}
    cardLinks={<>
      <Link to="/offers">{copy.browseOffers}</Link><Link to="/shop">{t("release.56")}</Link>
      {locale.startsWith("en") && <a href="/promocard-preview.html">{stakeholderStoryboardCopy[locale].artworkPreview}</a>}
    </>}
    extra={<details className="compact-business-disclosure compact-business-pilot"><summary>{copy.pilotHeading}</summary><p>{copy.pilotNote}</p><PilotPreview locale={locale} merchant={searchParams.get("pilot")}/></details>}
  />;
}
