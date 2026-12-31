import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowRight, ChevronDown, KeyRound, LockKeyhole, CircleCheck, Layers3, FileText, Gem, Ticket, BookOpen } from "lucide-react";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nContext";
import { publicAcquisitionCopy } from "@/i18n/public-acquisition-copy";
import { economyConceptRoutes, economyEditorialCopy, economyConceptExamples, economyOverviewStory, resolveEconomyConcept, type EconomyConceptKey } from "@/i18n/economy-editorial-copy";
import cardFront from "@/assets/public-home-promocard-front.webp";
import workshopPhoto from "@/assets/moment-art-workshop.jpg";
import overviewPhoto from "@/assets/placeholders/shopping-09.webp";
import momentsPhoto from "@/assets/placeholders/nightlife-06.webp";
import creatorPhoto from "@/assets/placeholders/creator-05.webp";
import crewPhoto from "@/assets/placeholders/community-04.webp";
import "./EconomyConceptEditorial.css";

const conceptOrder: EconomyConceptKey[] = ["overview","promocard","moments","points","keys","master-key","pieces","content","network","gems","promoshare","save-and-win","sustainability"];
const photoByConcept = {overview:overviewPhoto,moments:momentsPhoto,content:creatorPhoto,network:crewPhoto};
const iconByConcept = {points:CircleCheck,keys:KeyRound,"master-key":LockKeyhole,pieces:Layers3,gems:Gem,promoshare:Ticket,"save-and-win":FileText,sustainability:BookOpen};

function ConceptVisual({concept,caption,example,exampleLabel}:{concept:EconomyConceptKey;caption:string;example:string;exampleLabel:string}){
  if(concept==="promocard")return <figure className="economy-editorial-card-art">
    <img src={cardFront} alt="PromoCard" width={1050} height={600} fetchPriority="high"/>
    <figcaption>{caption}</figcaption>
  </figure>;
  if(concept in photoByConcept){
    const photo=photoByConcept[concept as keyof typeof photoByConcept];
    return <figure className="economy-editorial-photo"><img src={photo} alt="" width={1024} height={683} fetchPriority="high"/><figcaption>{caption}</figcaption></figure>;
  }
  const Icon=iconByConcept[concept as keyof typeof iconByConcept] || FileText;
  // A conditional example explains the object, without simulating an account, balance, draw or entitlement.
  return <aside className="economy-editorial-symbol" aria-label={exampleLabel}><Icon size={42} strokeWidth={1.5} aria-hidden="true"/><span>{exampleLabel}</span><p>{example}</p></aside>;
}


const overviewInstruments = ["points", "keys", "gems", "pieces"] as const;
function OverviewLanding(){
  const {locale,t}=useI18n();
  const c=economyEditorialCopy[locale], story=economyOverviewStory[locale];
  const data=c.concepts.overview;
  return <>
    <header className="economy-landing-hero">
      <div className="economy-editorial-hero-copy">
        <p className="economy-editorial-kicker">{t(economyConceptRoutes.overview[0])}</p>
        <h1>{data.headline}</h1>
        <p className="economy-editorial-lead">{data.description}</p>
        <div className="economy-editorial-actions">
          <Link className="economy-editorial-primary" to={economyConceptRoutes.overview[1]}>{data.primary}<ArrowRight size={18} aria-hidden="true"/></Link>
          <a className="economy-editorial-link" href="#one-night">{data.secondary}<ArrowRight size={16} aria-hidden="true"/></a>
        </div>
      </div>
      <figure className="economy-landing-hero-photo">
        <img src={workshopPhoto} alt="" width={800} height={1024} fetchPriority="high"/>
        <figcaption><span>{story.example}</span><strong>{story.workshop}</strong><span>{story.workshopWhen}</span></figcaption>
      </figure>
    </header>
    <section className="economy-landing-journey" id="one-night" aria-labelledby="how-value-moves">
      <div className="economy-landing-journey-copy">
        <p className="economy-editorial-kicker">{story.example}</p>
        <h2 id="how-value-moves">{story.returnTitle}</h2>
        <p>{story.returnCopy}</p>
        <Link className="economy-editorial-link" to="/explore/moments">{story.eventAction}<ArrowRight size={16} aria-hidden="true"/></Link>
      </div>
      <ol className="economy-landing-states">
        <li><Ticket aria-hidden="true"/><div><strong>{story.start}</strong><span>{story.workshop}</span></div></li>
        <li><CircleCheck aria-hidden="true"/><div><strong>{story.confirmed}</strong><span>{data.steps[1]}</span></div></li>
        <li><KeyRound aria-hidden="true"/><div><strong>{story.cardTitle}</strong><span>{data.steps[2]}</span></div></li>
      </ol>
      <aside className="economy-landing-card">
        <img src={cardFront} alt="PromoCard" width={1050} height={600} loading="lazy"/>
        <div><h3>{story.cardTitle}</h3><p>{story.cardCopy}</p><Link className="economy-editorial-link" to="/economy/promocard">{t(economyConceptRoutes.promocard[0])}<ArrowRight size={16} aria-hidden="true"/></Link><small>{publicAcquisitionCopy[locale].cardCaption}</small></div>
      </aside>
    </section>
    <section className="economy-landing-instruments" aria-labelledby="economy-instrument-title">
      <p className="economy-editorial-kicker">{story.example}</p><h2 id="economy-instrument-title">{story.instrumentsTitle}</h2><p>{story.instrumentsLead}</p>
      <div className="economy-landing-instrument-grid">
        {overviewInstruments.map((item,i)=><article key={item} className={"economy-landing-instrument economy-landing-instrument--"+item}>
          <div className="economy-landing-instrument-art">
            <div className="economy-landing-object">
              {item==="points"?<CircleCheck/>:item==="keys"?<KeyRound/>:item==="gems"?<Gem/>:<img src={workshopPhoto} alt="" loading="lazy"/>}
              <strong>{story.visual[i]}</strong><span>{story.visualNote[i]}</span>
            </div>
          </div>
          <div className="economy-landing-instrument-copy"><small>{story.labels[i]}</small><h3>{t(economyConceptRoutes[item][0])}</h3><p>{story.samples[i]}</p><p className="economy-landing-limit">{story.limits[i]}</p><Link to={"/economy/"+item} className="economy-editorial-link" aria-label={story.explore+" — "+t(economyConceptRoutes[item][0])}>{story.explore}<ArrowRight size={16} aria-hidden="true"/></Link></div>
        </article>)}
      </div>
      <aside id="three-ledgers" className="economy-editorial-boundary"><h3>{c.details}</h3><p>{data.boundary}</p></aside>
    </section>
    <section className="economy-landing-more" aria-labelledby="economy-index-title">
      <h2 id="economy-index-title">{story.more}</h2>
      <ul>{conceptOrder.filter(item=>item!=="overview"&&item!=="promocard"&&!overviewInstruments.some(i=>i===item)).map(item=><li key={item}><Link to={"/economy/"+item}>{t(economyConceptRoutes[item][0])}<ArrowRight size={15} aria-hidden="true"/></Link></li>)}</ul>
    </section>
  </>;
}

export default function EconomyConcept(){
  const {locale,t}=useI18n();
  const {concept}=useParams();
  const [params]=useSearchParams();
  const key=resolveEconomyConcept(concept);
  const c=economyEditorialCopy[locale];
  const data=c.concepts[key];
  const [titleKey,primaryHref,secondaryHref,roleHrefs]=economyConceptRoutes[key];
  const title=t(titleKey);
  const roleHint=params.get("role");
  const [role,setRole]=useState(roleHint==="merchant"?1:0);
  useEffect(()=>setRole(roleHint==="merchant"?1:0),[key,roleHint]);
  const overview=key==="overview";
  const isRecordOnly=["gems","promoshare","save-and-win","sustainability"].includes(key);
  return <main className="economy-editorial" data-economy-concept={key}>
    <SEO title={title} description={data.description}/>
    <div className="economy-editorial-wrap">
      <nav aria-label={c.all} className="economy-editorial-navigation">
        <Link to="/economy" className="economy-editorial-guide">{c.guide}</Link>
        <details key={key} className="economy-editorial-menu">
          <summary>{title}<ChevronDown size={16} aria-hidden="true"/></summary>
          <ul>{conceptOrder.map(item=><li key={item}><Link to={item==="overview"?"/economy":`/economy/${item}`} aria-current={item===key?"page":undefined}>{t(economyConceptRoutes[item][0])}</Link></li>)}</ul>
        </details>
      </nav>
      {overview?<OverviewLanding/>:<><header className={`economy-editorial-hero${isRecordOnly?" economy-editorial-hero--records":""}`}>
        <div className="economy-editorial-hero-copy">
          <p className="economy-editorial-kicker">{title}</p>
          <h1>{data.headline}</h1>
          <p className="economy-editorial-lead">{data.description}</p>
          <div className="economy-editorial-actions">
            <Link className={`economy-editorial-primary${isRecordOnly?" economy-editorial-primary--record":""}`} to={primaryHref}>{data.primary}<ArrowRight size={18} aria-hidden="true"/></Link>
            {secondaryHref.startsWith("#")?<a className="economy-editorial-link" href={secondaryHref}>{data.secondary}<ArrowRight size={16} aria-hidden="true"/></a>:<Link className="economy-editorial-link" to={secondaryHref}>{data.secondary}<ArrowRight size={16} aria-hidden="true"/></Link>}
          </div>
        </div>
        <ConceptVisual concept={key} example={economyConceptExamples[locale][key as keyof typeof economyConceptExamples.en]||""} exampleLabel={c.example} caption={key==="promocard"?publicAcquisitionCopy[locale].cardCaption:publicAcquisitionCopy[locale].illustration}/>
      </header>
      <section className="economy-editorial-flow" id="one-night" aria-labelledby="how-value-moves">
        <h2 id="how-value-moves">{c.how}</h2>
        <ol>{data.steps.map(step=><li key={step}>{step}</li>)}</ol>
        <aside id="three-ledgers" className="economy-editorial-boundary" aria-labelledby="economy-boundary-title">
          <h3 id="economy-boundary-title">{c.details}</h3><p>{data.boundary}</p>
        </aside>
      </section>
      </>}
      <section className="economy-editorial-perspectives" aria-labelledby="economy-perspective-title">
        <h2 id="economy-perspective-title">{c.roleTitle}</h2>
        <div>
          <div className="economy-editorial-role-controls" role="group" aria-label={c.roleTitle}>
            {c.roles.map((label,i)=><button type="button" key={label} aria-pressed={role===i} onClick={()=>setRole(i)}>{label}</button>)}
          </div>
          <p aria-live="polite">{data.lenses[role]}</p>
          <Link className="economy-editorial-link" to={roleHrefs[role]}>{c.roleAction}<ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </section>
      {!overview&&<Link className="economy-editorial-back" to="/economy">{c.overview}<ArrowRight size={16} aria-hidden="true"/></Link>}
    </div>
  </main>;
}
