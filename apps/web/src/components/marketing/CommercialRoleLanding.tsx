import type { ReactNode } from "react";
import { ArrowRight, CalendarDays, ShoppingBag, Tag, Users, Mail } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { commercialRoleCopy } from "@/i18n/commercial-role-copy";
import { commercialText } from "@/i18n/commercial-presentation";
import { BUSINESS_OUTCOMES, PROGRAMMES } from "@/lib/business-outcomes";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { useMarket } from "@/contexts/MarketContext";
import { discoverPathHref } from "@/lib/discovery-path";
import SEO from "@/components/SEO";
import { useAuth } from "@/contexts/AuthContext";
import { canShowExperiencePreview } from "./ExperiencePreview";
import { StakeholderStoryboard } from "./StakeholderStoryboard";
import { BusinessFeature, BusinessQuickTools, BusinessToolsDisclosure } from "./CompactBusinessParts";
import { stakeholderEditorialCopy } from "@/i18n/stakeholder-editorial-copy";
import merchantImage from "@/assets/placeholders/shopping-09.webp";
import brandImage from "@/assets/placeholders/shopping-06.webp";

type Role = "merchant" | "brand";
type Action = { href:string; label:string; state?:{venueReviewName?:string} };
const outcomes = {
  merchant: ["bring-people-in", "quiet-period", "move-this", "bring-back", "launch", "learn-demand"],
  brand: ["launch", "try-it", "move-this", "learn-demand", "word-of-mouth", "bring-back"],
};
const programmes = {
  merchant: ["first-50", "quiet-hours", "move-this", "bring-them-back", "what-do-they-want"],
  brand: ["first-50", "try-this", "move-this", "what-do-they-want", "tell-somebody", "bring-them-back"],
};

type Props = {
  role: Role;
  seoTitle: string;
  seoDescription: string;
  primary?: Action & {title:string;description:string};
  secondary: Action[];
  context?: ReactNode;
  showExperience?: boolean;
  extra?: ReactNode;
  cardLinks?: ReactNode;
};
export function CommercialRoleLanding({role,seoTitle,seoDescription,primary,secondary,context,extra,cardLinks,showExperience=true}:Props){
  const {locale,t}=useI18n();
  const auth=useAuth();
  const participationRoutes=[
    {href:"/create/campaign?participation=challenge",label:t("commercial.create.challenge.250")},
    {href:"/create/campaign?participation=gig",label:t("commercial.create.gig.252")},
    {href:"/content-drops?tab=create",label:t("commercial.publish.content.drop.254")},
    {href:"/give",label:t("commercial.open.an.offer.256")},
    {href:"/create/moment",label:t("how.creatorStep1Cta")},
    {href:"/wallet",label:t("promorangCrewPage.ladderPromoPoints")},
    {href:"/wallet",label:t("economy.navKeys")},
    {href:"/earn",label:t("economy.navMasterKey")},
  ];
  const copy=commercialRoleCopy(locale);
  const editorialCopy=stakeholderEditorialCopy(locale);
  const {city,country}=useMarket();
  const {inbox,isLoading,isError}=useDiscoveryDemand(city.name,country.slug||"jamaica",city.id==="all-jamaica"?undefined:city.id);
  const requests=!isLoading&&!isError?inbox.questions.slice(0,2):[];
  const merchant=role==="merchant";
  const featureId=merchant?"bring-people-in":"try-it";
  const feature:NonNullable<Props["primary"]>=primary??{href:`/business/start?outcome=${featureId}`,label:merchant?copy.merchantFeatureAction:copy.brandFeatureAction,title:merchant?copy.merchantFeature:copy.brandFeature,description:merchant?copy.merchantFeatureText:copy.brandFeatureText};
  const tools=merchant?[
    {href:"/merchant/acquisition?kind=table",label:copy.quickBookings,icon:CalendarDays},
    {href:"/dashboard/products/add",label:copy.quickProducts,icon:ShoppingBag},
    {href:"/merchant/acquisition?kind=coupon",label:copy.quickCoupons,icon:Tag},
  ]:[
    {href:"/create/campaign",label:copy.quickCampaign,icon:Users},
    {href:"/business/billing?tab=sponsor",label:copy.quickSponsor,icon:Tag},
    {href:"/contact?service=campaign",label:copy.quickQuote,icon:Mail},
  ];
  const steps=merchant?copy.merchantSteps:copy.brandSteps;
  const details=merchant?copy.merchantDetails:copy.brandDetails;
  const editorial = !primary && showExperience;
  return <main className={`compact-business${editorial?" commercial-role-editorial commercial-role-minimal":""}`} data-commercial-role={role}>
    <SEO title={seoTitle} description={seoDescription}/>
    <div className="compact-business-wrap">
      <div className={editorial?"commercial-role-hero":"commercial-role-contextual"}>
      <header className="compact-business-header">
        <h1>{merchant?copy.merchantTitle:copy.brandTitle}</h1>
        {editorial && <p className="commercial-role-headline">{editorialCopy.roles[role][0]}</p>}
        <p>{editorial?editorialCopy.roles[role][1]:merchant?copy.merchantIntro:copy.brandIntro}</p>
        {context}
      </header>
      {editorial ? <section className="compact-business-feature"><div className="compact-business-feature-body"><Link className="compact-business-primary" to={feature.href} state={feature.state}>{feature.label}<ArrowRight size={17} aria-hidden="true"/></Link></div><figure><img src={merchant?merchantImage:brandImage} width="1024" height="683" alt=""/><figcaption>{copy.photoLabel}</figcaption></figure></section> : <BusinessFeature title={feature.title} description={feature.description} actionLabel={feature.label} actionHref={feature.href} actionState={feature.state} image={primary?undefined:merchant?merchantImage:brandImage} imageLabel={copy.photoLabel}/>}
      </div>
      <BusinessQuickTools heading={copy.quickHeading} tools={tools} moreLabel={copy.quickMore} moreHref="/business/start"/>
      <section className="compact-business-demand" aria-labelledby="commercial-role-demand">
        <h2 id="commercial-role-demand">{copy.demandTitle}</h2>
        <p className="compact-business-location">{city.name}</p>
        <div className="compact-business-demand-state" aria-live="polite" aria-busy={isLoading&&!isError}>
          {isError?<p role="alert">{copy.demandError}</p>:isLoading?<p role="status">{copy.demandLoading}</p>:requests.length?requests.map(signal=>
            <article key={signal.poll.id}><h3>{signal.poll.question}</h3><Link to={merchant?`/give?from=want&demand_id=${encodeURIComponent(signal.poll.id)}&want=${encodeURIComponent(signal.poll.question)}&city=${encodeURIComponent(inbox.city)}`:discoverPathHref(signal.poll.question)}>{merchant?copy.demandRespond:copy.demandView}<ArrowRight size={16} aria-hidden="true"/></Link></article>
          ):<p role="status">{copy.demandEmpty}</p>}
        </div>
        {requests.length>0&&<p className="compact-business-demand-note">{copy.demandIntro}</p>}
        <Link to="/discover?tab=wants">{copy.demandBrowse}<ArrowRight size={16} aria-hidden="true"/></Link>
      </section>
      {showExperience && !primary && canShowExperiencePreview(auth) && <StakeholderStoryboard role={role}/> }
      <BusinessToolsDisclosure label={copy.feesHeading} show={merchant?["business","retail"]:["brand","retail"]}>
        <p>{copy.toolsNote}</p>
        <div className="compact-business-links">{secondary.filter(action=>action.href!=="/business/start").map(action=><Link key={action.href} to={action.href}>{action.label}<ArrowRight size={16} aria-hidden="true"/></Link>)}</div>
      </BusinessToolsDisclosure>
      <ResourceGroup editorial={editorial} label={editorialCopy.more}>
      <details className="compact-business-disclosure">
        <summary>{copy.otherGoals}</summary>
        <ul className="compact-business-list">{BUSINESS_OUTCOMES.filter(item=>outcomes[role].includes(item.id)&&(primary||item.id!==featureId)).map(item=><li key={item.id}><Link to={`/business/start?outcome=${item.id}`}><div><h3>{copy.labels[item.id]}</h3><p>{commercialText(item.description,t)}</p></div><ArrowRight size={18} aria-hidden="true"/></Link></li>)}</ul>
        <h2>{copy.flow}</h2>
        <ol className="compact-business-steps">{steps.map((step,index)=><li key={step}><h3>{step}</h3><p>{details[index]}</p></li>)}</ol>
      </details>
      <details className="compact-business-disclosure">
        <summary>{merchant?copy.merchantCard:copy.brandCard}</summary>
        <p>{merchant?copy.merchantCardNote:copy.brandCardNote}</p>
        <div className="compact-business-links">{cardLinks}</div>
      </details>
      {extra}
      <details className="compact-business-disclosure">
        <summary>{copy.programme}</summary><p>{copy.programmeNote}</p>
        <ul className="compact-business-list">{PROGRAMMES.filter(item=>programmes[role].includes(item.id)).map(item=><li key={item.id}><article><h3>{commercialText(item.title,t)}</h3><p>{commercialText(item.promise,t)}</p></article></li>)}</ul>
      </details>
      <details className="compact-business-disclosure">
        <summary>{copy.participation}</summary><p>{copy.participationNote}</p>
        <div className="compact-business-links">{participationRoutes.map(action=><Link key={action.label} to={action.href}>{action.label}</Link>)}</div>
      </details>
      </ResourceGroup>
    </div>
  </main>;
}

function ResourceGroup({editorial,label,children}:{editorial:boolean;label:string;children:ReactNode}){
  return editorial?<details className="compact-business-disclosure commercial-role-resources"><summary>{label}</summary>{children}</details>:<>{children}</>;
}
