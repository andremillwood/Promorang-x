import type { ReactNode } from "react";
import { ArrowRight, ChevronDown, CornerDownLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { publicAcquisitionCopy, publicAcquisitionJoinHref } from "@/i18n/public-acquisition-copy";
import { ExperiencePreview } from "./ExperiencePreview";
import hero from "@/assets/public-home-participation-hero.webp";
import heroSmall from "@/assets/public-home-participation-hero-small.webp";
import discover from "@/assets/moment-food-festival.jpg";
import people from "@/assets/moment-coffee-meetup.jpg";
import access from "@/assets/moment-art-workshop.jpg";
import cardFront from "@/assets/public-home-promocard-front.webp";

export function PublicAcquisitionHero({market,highlight}: {market:string;highlight?:ReactNode}) {
  const {locale} = useI18n();
  const c = publicAcquisitionCopy[locale];
  return <header className="acquisition-hero" aria-labelledby="home-intro-title">
    <figure className="acquisition-hero-photo">
      <img src={hero} srcSet={`${heroSmall} 836w, ${hero} 1672w`} sizes="(max-width: 767px) 100vw, (max-width: 1199px) 64vw, 100vw" alt="" width={1672} height={941} loading="eager" fetchPriority="high"/>
      <figcaption>{c.illustration}</figcaption>
    </figure>
    <div className="acquisition-hero-content acquisition-content"><div className="acquisition-hero-message">
      <h1 id="home-intro-title">{c.headline}</h1>
      <p className="acquisition-hero-promise">{c.promise}</p>
      <p className="acquisition-hero-definition">{c.definition}</p>
      <div className="acquisition-actions">
        <Link to="/discover" className="acquisition-primary">{c.explore}<ArrowRight size={20} aria-hidden="true"/></Link>
        <Link to={publicAcquisitionJoinHref} className="acquisition-secondary">{c.cardAction}<ArrowRight size={17} aria-hidden="true"/></Link>
      </div>
      <p className="acquisition-location">{c.market.replace("{market}",market)}</p>
    </div>{highlight}</div>
  </header>;
}

export function PublicAcquisitionCard() {
  const {locale}=useI18n(); const c=publicAcquisitionCopy[locale];
  return <section className="acquisition-card-feature" aria-labelledby="acquisition-card-title">
    <div className="acquisition-content acquisition-card-feature-content">
      <div><h2 id="acquisition-card-title" className="acquisition-headline">{c.cardTitle}</h2>
      <p>{c.cardCopy}</p><div className="acquisition-actions"><Link to={publicAcquisitionJoinHref} className="acquisition-primary">{c.cardAction}<ArrowRight size={20} aria-hidden="true"/></Link></div></div>
      <figure><img src={cardFront} alt="PromoCard" width={1050} height={600} loading="lazy"/><figcaption>{c.cardCaption}</figcaption></figure>
    </div>
  </section>;
}

export function PublicAcquisitionBenefits() {
  const {locale} = useI18n();
  const c=publicAcquisitionCopy[locale];
  const links=["/discover","/scenes",publicAcquisitionJoinHref];
  return <section className="acquisition-benefits" aria-labelledby="acquisition-benefits-title">
    <div className="acquisition-content">
      <h2 id="acquisition-benefits-title" className="acquisition-headline">{c.benefitsTitle}</h2>
      <div className="acquisition-benefit-grid">
        {c.benefits.map((item,i)=><article key={i} className="acquisition-benefit">
          <figure className="acquisition-benefit-image"><img src={[discover,people,access][i]} alt="" loading="lazy" width={600} height={400}/><figcaption>{c.illustration}</figcaption></figure>
          <h3>{item.title}</h3><p>{item.copy}</p>
          <Link to={links[i]}>{item.action}<ArrowRight size={17} aria-hidden="true"/></Link>
        </article>)}
      </div>
    </div>
  </section>;
}

export function PublicAcquisitionLocalHeading({market}:{market:string}) {
  const {locale}=useI18n(); const c=publicAcquisitionCopy[locale];
  return <header className="acquisition-local-heading">
    <h2 id="acquisition-local-title" className="acquisition-headline">{c.localTitle}</h2>
    <p>{c.localCopy.replace("{market}",market)}</p>
  </header>;
}

export function PublicAcquisitionHow() {
  const {locale}=useI18n(); const c=publicAcquisitionCopy[locale];
  const links=["/discover","/opportunities",publicAcquisitionJoinHref];
  return <section className="acquisition-how" aria-labelledby="acquisition-how-title">
    <header><h2 id="acquisition-how-title" className="acquisition-headline">{c.returnLine}</h2><p>{c.howCopy}</p></header>
    <div className="acquisition-return-loop"><p><span>{c.loopOut}</span><ArrowRight aria-hidden="true" size={22}/><span>{c.loopBack}</span><CornerDownLeft aria-hidden="true" size={22}/></p><p>{c.loopNote}</p></div>
    <ol className="acquisition-step-grid">
      {c.steps.map((item,i)=><li key={i}><span className="acquisition-step-number" aria-hidden="true">0{i+1}</span><h3>{item.title}</h3><p>{item.copy}</p><Link to={links[i]}>{item.action}<ArrowRight size={17} aria-hidden="true"/></Link></li>)}
    </ol>
    <Link to="/how-it-works" className="acquisition-text-link">{c.howAction}<ArrowRight size={17} aria-hidden="true"/></Link>
    <details className="acquisition-preview"><summary>{c.previewAction}<ChevronDown size={20} aria-hidden="true"/></summary><ExperiencePreview /></details>
  </section>;
}

export function PublicAcquisitionPartners() {
  const {locale}=useI18n(); const c=publicAcquisitionCopy[locale];
  const links=["/hosting","/for-merchants","/for-creators","/for-brands","/for-communities","/for-agencies"];
  return <section className="acquisition-partners" aria-labelledby="acquisition-partner-title">
    <header><h2 id="acquisition-partner-title" className="acquisition-headline">{c.partnerTitle}</h2><p>{c.partnerCopy}</p></header>
    <div className="acquisition-partner-grid">
      {c.partners.map((item,i)=><Link to={links[i]} key={i} className="acquisition-partner"><span>{item.action}</span><h3>{item.title}</h3><p>{item.copy}</p><ArrowRight size={22} aria-hidden="true"/></Link>)}
    </div>
    <Link to="/solutions" className="acquisition-text-link">{c.businessAction}<ArrowRight size={17} aria-hidden="true"/></Link>
  </section>;
}

export function PublicAcquisitionClose() {
  const {locale}=useI18n(); const c=publicAcquisitionCopy[locale];
  return <section className="acquisition-close" aria-labelledby="acquisition-close-title">
    <div><h2 id="acquisition-close-title" className="acquisition-headline">{c.closeTitle}</h2><p>{c.closeCopy}</p></div>
    <div className="acquisition-actions"><Link to={publicAcquisitionJoinHref} className="acquisition-primary">{c.join}<ArrowRight size={20} aria-hidden="true"/></Link><Link to="/discover" className="acquisition-secondary">{c.explore}<ArrowRight size={17} aria-hidden="true"/></Link></div>
  </section>;
}
