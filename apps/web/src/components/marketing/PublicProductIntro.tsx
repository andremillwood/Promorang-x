import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { DiscoveryShortcuts } from "@/components/discovery/DiscoveryShortcuts";
import { canShowExperiencePreview } from "./ExperiencePreview";
import { StakeholderStoryboard } from "./StakeholderStoryboard";
import { useAuth } from "@/contexts/AuthContext";
import SEO from "@/components/SEO";
import photo from "@/assets/placeholders/community-07.webp";
import activity from "@/assets/placeholders/wellness-08.webp";
import cardFront from "@/assets/public-home-promocard-front.webp";
import "./PublicProductIntro.css";
import "./PublicMarketingEditorial.css";

import { publicProductCopy } from "@/i18n/public-product-copy";

export function PublicProductIntro({ how = false }: { how?: boolean }) {
  const { locale,t } = useI18n();
  const auth = useAuth();
  const c=publicProductCopy[locale] || publicProductCopy.en;
  const cardHref=auth.user?"/card":"/auth?mode=signup&role=participant&next=/card";
  const cardLabel=auth.user?t("homeValue.open"):t("clarity.getMyCard");
  const steps=[{title:c.find,text:c.findText,to:"/discover"},{title:c.act,text:c.actText,to:"/opportunities"},{title:c.keep,text:c.keepText,to:cardHref}];
  return <main className={`public-product-v3 public-product-editorial participation-surface ${how?"is-how":"is-what"}`}>
    <SEO title={how?t("nav.howItWorks"):t("web.whatIs")} description={c.intro}/>
    <div className="public-product-wrap">
      <header className="public-product-hero editorial-product-hero">
        <div><p className="editorial-eyebrow">{how?t("nav.howItWorks"):t("web.whatIs")}</p><h1>{how?c.how:c.title}</h1><p>{how?c.howIntro:c.intro}</p>
          <Link className="public-product-primary" to={cardHref}>{cardLabel}<ArrowRight size={18} aria-hidden/></Link>
          <Link className="public-product-secondary" to={how?"/discover":"/how-it-works"}>{how?t("publicNav.discover"):t("nav.howItWorks")}<ArrowRight size={16} aria-hidden/></Link>
        </div>
        <figure><img src={how?activity:photo} alt="" width="900" height="600"/><figcaption>{c.sample}</figcaption></figure>
      </header>
      {!how&&<section className="editorial-card-spread" aria-labelledby="editorial-card-title"><figure><img src={cardFront} alt="PromoCard" width="1050" height="600" loading="lazy"/><figcaption>{c.cardCaption}</figcaption></figure><div><p className="editorial-eyebrow">PromoCard</p><h2 id="editorial-card-title">{c.cardTitle}</h2><p>{c.cardText}</p><Link className="public-product-secondary" to={cardHref}>{cardLabel}<ArrowRight size={18} aria-hidden/></Link></div></section>}
      <section aria-labelledby="public-product-steps" className="editorial-product-steps editorial-product-compact"><div className="editorial-section-heading"><h2 id="public-product-steps">{how?c.steps:c.loopTitle}</h2></div>
        <ol>{steps.map(({title,text,to},index)=><li key={title}><Link to={to}><span className="editorial-step-index" aria-hidden="true">0{index+1}</span><div><h3>{title}</h3><p>{text}</p></div><ArrowRight size={18} aria-hidden="true"/></Link></li>)}</ol>
        <p className="editorial-product-truth">{c.truth}</p>
      </section>
      {canShowExperiencePreview(auth)&&(how?<StakeholderStoryboard role="participant" />:<details className="editorial-product-demo"><summary>{c.demo}</summary><StakeholderStoryboard role="participant" /></details>)}
      <DiscoveryShortcuts label={t("publicNav.discover")}/>
      <section className="public-product-business"><h2>{c.business}</h2><Link to="/solutions">{t("homeIntro.business")}<ArrowRight size={18} aria-hidden/></Link><Link to="/join">{t("homeIntro.paths")}<ArrowRight size={18} aria-hidden/></Link><Link to="/#ask">{t("publicHome.title")}<ArrowRight size={18} aria-hidden/></Link></section>
    </div>
  </main>;
}
