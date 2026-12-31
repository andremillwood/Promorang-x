import { ArrowRight, CalendarDays, MapPin, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { DiscoveryShortcuts } from "@/components/discovery/DiscoveryShortcuts";
import { ExperiencePreview, canShowExperiencePreview } from "./ExperiencePreview";
import { useAuth } from "@/contexts/AuthContext";
import SEO from "@/components/SEO";
import photo from "@/assets/hero-moments.jpg";
import "./PublicProductIntro.css";

import { publicProductCopy } from "@/i18n/public-product-copy";

export function PublicProductIntro({ how = false }: { how?: boolean }) {
  const { locale,t } = useI18n();
  const auth = useAuth();
  const c=publicProductCopy[locale] || publicProductCopy.en;
  const cardHref=auth.user?"/card":"/auth?mode=signup&role=participant&next=/card";
  const steps=[{icon:MapPin,title:c.find,text:c.findText,to:"/discover"},{icon:CalendarDays,title:c.act,text:c.actText,to:"/opportunities"},{icon:WalletCards,title:c.keep,text:c.keepText,to:cardHref}];
  return <main className="public-product-v3 participation-surface">
    <SEO title={how?t("nav.howItWorks"):t("web.whatIs")} description={c.intro}/>
    <div className="public-product-wrap">
      <header className="public-product-hero">
        <div><h1>{how?c.how:c.title}</h1><p>{c.intro}</p>
          <Link className="public-product-primary" to={cardHref}>{auth.user?t("homeValue.open"):t("clarity.getMyCard")}<ArrowRight size={18} aria-hidden/></Link>
          <Link className="public-product-secondary" to={how?"/discover":"/how-it-works"}>{how?t("publicNav.discover"):t("nav.howItWorks")}<ArrowRight size={16} aria-hidden/></Link>
        </div>
        <figure><img src={photo} alt="" width="900" height="600"/><figcaption>{c.sample}</figcaption></figure>
      </header>
      <DiscoveryShortcuts label={t("publicNav.discover")}/>
      <section aria-labelledby="public-product-steps"><h2 id="public-product-steps">{c.steps}</h2><div className="public-product-steps">{steps.map(({icon:Icon,title,text,to})=><Link key={title} to={to}><Icon size={25} aria-hidden/><h3>{title}</h3><p>{text}</p><ArrowRight size={17} aria-hidden/></Link>)}</div></section>
      {canShowExperiencePreview(auth)&&<ExperiencePreview fixedRole="participant" />}
      <details><summary>{c.details}</summary><p>{c.truth}</p></details>
      <section className="public-product-business"><h2>{c.business}</h2><Link to="/solutions">{t("homeIntro.business")}<ArrowRight size={18} aria-hidden/></Link><Link to="/join">{t("homeIntro.paths")}<ArrowRight size={18} aria-hidden/></Link><Link to="/#ask">{t("publicHome.title")}<ArrowRight size={18} aria-hidden/></Link></section>
    </div>
  </main>;
}
