import { commercialText } from "@/i18n/commercial-presentation";
import { businessEntryCopy } from "@/i18n/business-entry-copy";
import { useI18n } from "@/i18n/I18nContext";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Ticket, Users } from "lucide-react";
import SEO from "@/components/SEO";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { useMarket } from "@/contexts/MarketContext";
import { discoverPathHref } from "@/lib/discovery-path";
import { BUSINESS_OUTCOMES, PROGRAMMES } from "@/lib/business-outcomes";
import { BusinessFeature,BusinessQuickTools,BusinessToolsDisclosure } from "@/components/marketing/CompactBusinessParts";
import marketImage from "@/assets/placeholders/shopping-09.webp";
import "./../components/marketing/PublicMarketingEditorial.css";

const rolePaths=["/for-merchants","/for-brands","/hosting","/for-communities"];
export default function SolutionsHub(){
  const {t,locale}=useI18n();
  const copy=businessEntryCopy(locale);
  const {city,country}=useMarket();
  const {inbox,isLoading,isError}=useDiscoveryDemand(city.name,country.slug||"jamaica",city.id==="all-jamaica"?undefined:city.id);
  const signal=!isLoading&&!isError?inbox.questions[0]:undefined;
  return <main className="compact-business solutions-editorial" data-commercial-role="business">
    <SEO title={t("commercial.promorang.for.business.start.with.the.outcome.147")} description={t("commercial.tell.promorang.what.needs.to.change.choose.an.148")}/>
    <div className="compact-business-wrap">
      <div className="solutions-editorial-hero"><header className="compact-business-header"><h1>{copy.title}</h1></header>
      <BusinessFeature title={copy.featuredTitle} description={copy.featuredText} actionLabel={copy.primary} actionHref="/business/start" image={marketImage} imageLabel={copy.photoLabel}/></div>
      <div className="solutions-editorial-tools"><BusinessQuickTools heading={copy.tools} tools={[
        {href:"/merchant/acquisition?kind=paid",label:copy.quickTickets,icon:Ticket},
        {href:"/merchant/acquisition?kind=table",label:copy.quickBookings,icon:CalendarDays},
        {href:"/create/campaign",label:copy.quickCampaign,icon:Users},
      ]} moreLabel={copy.pricing} moreHref="/pricing"/>
      <section className="compact-business-demand" aria-labelledby="business-entry-demand">
        <h2 id="business-entry-demand">{copy.demand}</h2>
        <p className="compact-business-location">{inbox.city}</p>
        <div className="compact-business-demand-state" aria-live="polite" aria-busy={isLoading&&!isError}>
          {isError?<p role="alert">{copy.demandError}</p>:isLoading?<p role="status">{copy.demandLoading}</p>:signal?<article><h3>{signal.poll.question}</h3><Link to={discoverPathHref(signal.poll.question)}>{copy.demandOne}<ArrowRight size={16} aria-hidden="true"/></Link></article>:<p role="status">{copy.demandEmpty}</p>}
        </div>
        {signal&&<p className="compact-business-demand-note">{copy.demandIntro}</p>}
        <Link to="/discover?tab=wants">{copy.demandLink}<ArrowRight size={16} aria-hidden="true"/></Link>
      </section></div>
      <BusinessToolsDisclosure label={copy.feesHeading}><p>{copy.authorization}</p></BusinessToolsDisclosure>
      <section className="compact-business-roles" aria-labelledby="business-role-types">
        <h2 id="business-role-types">{copy.sectors}</h2>
        <ul className="compact-business-list">{rolePaths.map((href,index)=><li key={href}><Link to={href}><div><h3>{copy.roleLabels[index]}</h3><p>{copy.roleDetails[index]}</p></div><ArrowRight size={18} aria-hidden="true"/></Link></li>)}</ul>
      </section>
      <section className="solutions-editorial-outcomes" aria-labelledby="solutions-outcomes-title">
        <h2 id="solutions-outcomes-title">{copy.moreGoals}</h2>

        <ul className="compact-business-list">{BUSINESS_OUTCOMES.map((item,index)=><li key={item.id}><Link to={`/business/start?outcome=${item.id}`}><h3>{copy.outcomes[index]}</h3><ArrowRight size={18} aria-hidden="true"/></Link></li>)}</ul>
        <details className="compact-business-disclosure"><summary>{copy.steps}</summary>
        <ol className="compact-business-steps">{copy.stepLabels.map((label,index)=><li key={label}><h3>{label}</h3><p>{copy.stepDetails[index]}</p></li>)}</ol></details>
      </section>
      <details className="compact-business-disclosure">
        <summary>{copy.programmeHeading}</summary><p>{copy.programmeNote}</p>
        <ul className="compact-business-list">{PROGRAMMES.map(programme=><li key={programme.id}><article><h3>{commercialText(programme.title,t)}</h3><p>{commercialText(programme.promise,t)}</p></article></li>)}</ul>
      </details>
    </div>
  </main>;
}
