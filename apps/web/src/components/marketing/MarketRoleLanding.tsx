import { useI18n } from "@/i18n/I18nContext";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import { useMarket } from "@/contexts/MarketContext";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { discoverPathHref } from "@/lib/discovery-path";
import { useAuth } from "@/contexts/AuthContext";
import { ExperiencePreview, canShowExperiencePreview } from "./ExperiencePreview";
import { roleMarketingCopy } from "@/i18n/role-marketing-copy";
import { commercialRoleCopy } from "@/i18n/commercial-role-copy";
import concert from "@/assets/moment-concert.jpg";
import creatorImage from "@/assets/moments/open-mic.jpg";
import communityImage from "@/assets/moment-coffee-meetup.jpg";
import agencyImage from "@/assets/moments/street-art.jpg";
import enterpriseImage from "@/assets/moment-food-festival.jpg";
import causeImage from "@/assets/moments/pottery.jpg";
import "./MarketRoleLandingV8.css";

const roleImages = { creator:creatorImage, host:concert, community:communityImage, agency:agencyImage, enterprise:enterpriseImage, cause:causeImage };

type RoleLandingProps = {
  role: "creator" | "host" | "community" | "agency" | "enterprise" | "cause";
  seoTitle: string;
  seoDescription: string;
  intro: string;
  primaryCta: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  responseDetail: string;
  proofDetail: string;
  promoCardDetail: string;
  truthGates: string[];
};


export default function MarketRoleLanding(props: RoleLandingProps) {
  const { t, locale } = useI18n();
  const auth = useAuth();
  const previewRole = props.role === "creator" || props.role === "host" ? props.role : null;
  const showPreview = previewRole !== null && canShowExperiencePreview(auth);
  const copy = roleMarketingCopy[locale] || roleMarketingCopy.en;
  const { city, country } = useMarket();
  const { inbox, isLoading, isError } = useDiscoveryDemand(city.name, country.slug || "jamaica", city.id === "all-jamaica" ? undefined : city.id);
  const signal = !isLoading && !isError ? inbox.questions[0] : undefined;
  const path = <ol>
    <li><h3>{copy.listen}</h3><p>{copy.roles[props.role]}</p></li>
    <li><h3>{copy.responses[props.role]}</h3><p>{props.responseDetail}</p></li>
    <li><h3>{copy.results[props.role]}</h3><p>{props.proofDetail}</p></li>
  </ol>;
  return <main className="role-landing-v8" data-market-role={props.role}>
    <SEO title={props.seoTitle} description={props.seoDescription} />
    <div className="role-landing-wrap">
      <header className="role-landing-intro">
        <div className="role-landing-intro-copy">
        <h1>{copy.titles[props.role]}</h1>
        <p className="role-landing-lead">{props.intro}</p>
        <div className="role-landing-actions">
          <Link className="marketing-story-primary role-landing-primary" to={props.primaryCta.href}>{props.primaryCta.label}<ArrowRight size={18} aria-hidden="true" /></Link>
          {props.secondaryCta ? <Link className="role-landing-secondary" to={props.secondaryCta.href}>{props.secondaryCta.label}<ArrowRight size={16} aria-hidden="true" /></Link> : null}
        </div>
        </div>
        <figure className="role-landing-photo"><img src={roleImages[props.role]} alt="" width="640" height="400" /><figcaption>{commercialRoleCopy(locale).photoLabel}</figcaption></figure>
      </header>

      <div className="role-landing-lower">
        <section className="role-landing-market" aria-labelledby="role-landing-market">
          <h2 id="role-landing-market">{copy.marketTitle}</h2>
          <p className="role-landing-location">{city.name}</p>

          <div className="role-landing-signal">
            {isError ? <div role="status" className="role-landing-unavailable"><h3>{copy.unavailable}</h3><p>{copy.unavailableCopy}</p></div> : isLoading ? <p role="status">{t("people.homeLoad")}</p> : signal ? (
              <article><p className="role-landing-request-label">{copy.demandLabel}</p><h3>{signal.poll.question}</h3><Link className="role-landing-secondary" to={discoverPathHref(signal.poll.question)}>{copy.viewRequest}<ArrowRight size={16} aria-hidden="true" /></Link></article>
            ) : <div className="marketing-story-quiet"><h3>{t("compression.quiet")}</h3><p>{t("compression.quietCopy")}</p></div>}
          </div>
          <Link className="role-landing-secondary" to="/discover?tab=wants">{copy.viewRequests}<ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
        <section className="role-landing-proof" aria-labelledby="role-landing-proof">
          <h2 id="role-landing-proof">{t("compression.details")}</h2>
          <p>{copy.demandCopy}</p>
          <ul>{props.truthGates.map(gate => <li key={gate}>{gate}</li>)}</ul>
        </section>
      </div>

      {showPreview && previewRole ? <>
        <ExperiencePreview fixedRole={previewRole} />
        <details className="role-landing-path role-landing-path--disclosure">
          <summary>{copy.path}</summary>
          {path}
        </details>
      </> : <section className="role-landing-path" aria-labelledby="role-landing-path">
        <h2 id="role-landing-path">{copy.path}</h2>
        {path}
      </section>}

      <section className="role-landing-return">
        <h2>{copy.returnTitle}</h2><p>{props.promoCardDetail}</p><Link className="role-landing-secondary" to="/what-is-promorang">{t("compression.cardMore")}<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
    </div>
  </main>;
}
