import { useCommercialCopy } from "../lib/useCommercialCopy";
import { CommercialRoutes } from "../components/business/CommercialRoutes";
import "@/components/marketing/MarketingStory.css";
import "@/components/marketing/InterfaceClarity.css";
import { useI18n } from "@/i18n/I18nContext";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SEO from "@/components/SEO";
import BusinessOutcomeNavigator from "@/components/business/BusinessOutcomeNavigator";
import { publicParticipationCopy } from "@/i18n/public-participation-copy";
import "./PublicParticipation.css";

export default function BusinessStart() {
  const commercial = useCommercialCopy();
  const { locale } = useI18n();
  const copy = publicParticipationCopy[locale] || publicParticipationCopy.en;
  const [params] = useSearchParams();
  return (
    <main className="public-participation business-refresh marketing-story marketing-business-page business-clarity min-h-screen">
      <SEO title={copy.businessSeo} description={copy.businessSeoDescription} />
      <header className="public-participation-wrap pp-business-header">
        <p className="pp-kicker">{copy.businessKicker}</p>
        <h1 data-pm="hero">{copy.businessTitle}</h1>
        <p className="pp-intro">{copy.businessDescription}</p>
        <p className="pp-planning-note">{copy.businessPlan}</p>
        <nav className="pp-utilities">
          <Link to="/discover?tab=wants">{copy.businessDemand}<ArrowRight size={16} aria-hidden="true"/></Link>
          <Link to="/solutions">{copy.businessSolutions}</Link>
          <Link to="/promopush/info">{copy.businessPromoPush}</Link>
        </nav>
      </header>
      {!params.has("outcome") && !params.has("resume") && <details className="pp-business-tools"><summary>{commercial("Skip the brief and go directly to business tools")}</summary><CommercialRoutes /></details>}
      <section className="clarity-nav-intake marketing-content-section marketing-content-section--paper public-participation-wrap">
        <BusinessOutcomeNavigator />
      </section>
    </main>
  );
}
