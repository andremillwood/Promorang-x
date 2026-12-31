import { CommercialRoutes } from "@/components/business/CommercialRoutes";
import { ArrowRight, CreditCard, Gift, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { publicConversionCopy } from "@/i18n/public-conversion-copy";
import SEO from "@/components/SEO";
import "@/components/marketing/PublicProductIntro.css";
import "@/components/marketing/PublicConversion.css";
import "./PublicServiceEditorial.css";

export default function PricingPage() {
  const {t,locale}=useI18n();
  const c=publicConversionCopy[locale] || publicConversionCopy.en;
  const amounts=[{icon:CreditCard,title:c.cost,text:c.costText},{icon:Gift,title:c.pool,text:c.poolText},{icon:WalletCards,title:c.proceeds,text:c.proceedsText}];
  return <main className="public-product-v3 public-conversion-v3 participation-surface editorial-pricing">
    <SEO title={c.pricing} description={t("marketing.pricingIntro")}/>
    <div className="public-product-wrap">
      <header className="conversion-pricing-header">
        <h1>{c.pricing}</h1><p>{t("marketing.pricingIntro")}</p>
        <a href="#business-tools" className="public-product-primary">{c.fees}<ArrowRight size={18} aria-hidden/></a>
        <Link to="/business/start" className="public-product-secondary">{c.brief}<ArrowRight size={16} aria-hidden/></Link>
      </header>
      <CommercialRoutes/>
      <section aria-label={c.cost} className="conversion-money-grid">
        {amounts.map(({icon:Icon,title,text})=><article key={title}><Icon size={25} aria-hidden/><h2>{title}</h2><p>{text}</p></article>)}
      </section>
      <section className="conversion-story"><div><h2>{c.scope}</h2><p>{c.scopeText}</p></div>
        <div className="conversion-links"><Link to="/business/start">{c.brief}<ArrowRight size={16} aria-hidden/></Link><Link to="/contact">{c.custom}<ArrowRight size={16} aria-hidden/></Link></div>
      </section>
    </div>
  </main>;
}
