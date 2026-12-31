import { useI18n } from "@/i18n/I18nContext";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import { useMarket } from "@/contexts/MarketContext";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { discoverPathHref } from "@/lib/discovery-path";
import { useAuth } from "@/contexts/AuthContext";
import { ExperiencePreview, canShowExperiencePreview } from "./ExperiencePreview";
import { roleMarketingCopy } from "@/i18n/role-marketing-copy";
import { commercialRoleCopy } from "@/i18n/commercial-role-copy";
import { publicAcquisitionCopy } from "@/i18n/public-acquisition-copy";
import cardFront from "@/assets/public-home-promocard-front.webp";
import { stakeholderEditorialCopy } from "@/i18n/stakeholder-editorial-copy";
import concert from "@/assets/placeholders/nightlife-03.webp";
import creatorImage from "@/assets/placeholders/creator-05.webp";
import communityImage from "@/assets/placeholders/community-04.webp";
import agencyImage from "@/assets/placeholders/creator-06.webp";
import enterpriseImage from "@/assets/placeholders/creator-08.webp";
import causeImage from "@/assets/placeholders/community-08.webp";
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
  const editorial = stakeholderEditorialCopy(locale);
  const [headline, lead] = editorial.roles[props.role];
  const { city, country } = useMarket();
  const { inbox, isLoading, isError } = useDiscoveryDemand(city.name, country.slug || "jamaica", city.id === "all-jamaica" ? undefined : city.id);
  const signal = !isLoading && !isError ? inbox.questions[0] : undefined;
  const path = <ol>
    <li><h3>{copy.listen}</h3><p>{copy.roles[props.role]}</p></li>
    <li><h3>{copy.responses[props.role]}</h3><p>{props.responseDetail}</p></li>
    <li><h3>{copy.results[props.role]}</h3><p>{props.proofDetail}</p></li>
  </ol>;
  return <main className="role-landing-v8 role-landing-editorial role-landing-minimal" data-market-role={props.role}>
    <SEO title={props.seoTitle} description={props.seoDescription} />
    <div className="role-landing-wrap">
      <header className="role-landing-intro">
        <div className="role-landing-intro-copy">
        <h1>{copy.titles[props.role]}</h1>
        <p className="role-landing-editorial-headline">{headline}</p>
        <p className="role-landing-lead">{lead}</p>
        <div className="role-landing-actions">
          <Link className="marketing-story-primary role-landing-primary" to={props.primaryCta.href}>{props.primaryCta.label}<ArrowRight size={18} aria-hidden="true" /></Link>
          {props.secondaryCta ? <Link className="role-landing-secondary" to={props.secondaryCta.href}>{props.secondaryCta.label}<ArrowRight size={16} aria-hidden="true" /></Link> : null}
        </div>
        </div>
        <figure className="role-landing-photo"><img src={roleImages[props.role]} alt="" width="1024" height="683" /><figcaption>{commercialRoleCopy(locale).photoLabel}</figcaption></figure>
      </header>

      <div className="role-landing-lower">
        <section className="role-landing-market" aria-labelledby="role-landing-market">
          <h2 id="role-landing-market">{editorial.requests}</h2>
          <p className="role-landing-location">{city.name}</p>

          <div className="role-landing-signal">
            {isError ? <div role="status" className="role-landing-unavailable"><h3>{copy.unavailable}</h3></div> : isLoading ? <p role="status">{t("people.homeLoad")}</p> : signal ? (
              <article><p className="role-landing-request-label">{copy.demandLabel}</p><h3>{signal.poll.question}</h3><Link className="role-landing-secondary" to={discoverPathHref(signal.poll.question)}>{copy.viewRequest}<ArrowRight size={16} aria-hidden="true" /></Link></article>
            ) : <div className="marketing-story-quiet"><h3>{t("compression.quiet")}</h3></div>}
          </div>
          <Link className="role-landing-secondary" to="/discover?tab=wants">{copy.viewRequests}<ArrowRight size={16} aria-hidden="true" /></Link>
        </section>
        <div className="role-landing-proof">
          {signal && <p className="role-landing-demand-boundary">{copy.demandCopy}</p>}
          <details><summary>{t("compression.details")}<ChevronDown size={15} aria-hidden="true"/></summary>
          {!signal && <p>{copy.demandCopy}</p>}
          <ul>{props.truthGates.map(gate => <li key={gate}>{gate}</li>)}</ul><p>{props.promoCardDetail}</p></details>
        </div>
      </div>

      {showPreview && previewRole ? <>
        <ExperiencePreview fixedRole={previewRole} />
        <details className="role-landing-path role-landing-path--disclosure">
          <summary>{copy.path}</summary>
          {path}
        </details>
      </> : <section className="role-landing-path" aria-labelledby="role-landing-path">
        <h2 id="role-landing-path">{copy.path}</h2>
        <div className="role-landing-quick-path" aria-hidden="true">{editorial.sequence[props.role].map((step,index)=><span key={step}>{step}{index<2&&<ArrowRight size={15} aria-hidden="true"/>}</span>)}</div>
        <details><summary>{editorial.learn}<ChevronDown size={15} aria-hidden="true"/></summary>{path}</details>
      </section>}

      <section className="role-landing-return">
        <div><h2>{copy.returnTitle}</h2><p>{editorial.card}</p><Link className="role-landing-secondary" to="/what-is-promorang">{t("compression.cardMore")}<ArrowRight size={16} aria-hidden="true" /></Link></div>
        <figure><img src={cardFront} alt="PromoCard" width={1050} height={600} loading="lazy" decoding="async"/><figcaption>{publicAcquisitionCopy[locale].cardCaption}</figcaption></figure>
      </section>
    </div>
  </main>;
}
