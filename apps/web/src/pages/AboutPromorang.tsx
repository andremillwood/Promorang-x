import photo from "@/assets/placeholders/community-08.webp";
import { ArrowRight, CalendarDays, Compass, Store, Radio } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { publicConversionCopy } from "@/i18n/public-conversion-copy";
import { publicProductCopy } from "@/i18n/public-product-copy";
import SEO from "@/components/SEO";
import "@/components/marketing/PublicProductIntro.css";
import "@/components/marketing/PublicConversion.css";
import "./PublicServiceEditorial.css";

const social = [["X / Twitter", "https://twitter.com/promorang"], ["Instagram", "https://instagram.com/promorang"], ["LinkedIn", "https://linkedin.com/company/promorang"]] as const;
const schema = {
  "@context": "https://schema.org", "@type": "Organization", name: "PROMORANG", url: "https://promorang.co",
  founder: { "@type": "Person", name: "Andre Millwood" },
  foundingLocation: { "@type": "Country", name: "Jamaica" },
  sameAs: social.map(([,url])=>url),
  description: "PROMORANG is a market participation and activation platform connecting demand, Offers, Moments, participation, proof and PromoCard continuity.",
};

export default function AboutPromorang() {
  const {t,locale}=useI18n();
  const c=publicConversionCopy[locale] || publicConversionCopy.en;
  const p=publicProductCopy[locale] || publicProductCopy.en;
  const roles=[{icon:Compass,title:c.people,to:"/discover"},{icon:Store,title:c.merchants,to:"/for-merchants"},{icon:CalendarDays,title:c.hosts,to:"/hosting"},{icon:Radio,title:c.creators,to:"/for-creators"}];
  return <main className="public-product-v3 public-conversion-v3 participation-surface editorial-about">
    <SEO title={t("marketing.aboutTitle")} description={t("marketing.aboutIntro")} schema={schema}/>
    <div className="public-product-wrap">
      <header className="public-product-hero">
        <div><p className="conversion-kicker">{c.aboutKicker}</p><h1>{t("marketing.aboutTitle")}</h1><p>{t("marketing.aboutIntro")}</p>
          <Link className="public-product-primary" to="/what-is-promorang">{c.product}<ArrowRight size={18} aria-hidden/></Link>
          <Link className="public-product-secondary" to="/contact">{c.work}<ArrowRight size={16} aria-hidden/></Link>
        </div>
        <figure><img src={photo} alt="" width={1024} height={683}/><figcaption>{p.sample}</figcaption></figure>
      </header>
      <section className="conversion-story"><div><h2>{c.story}</h2><p>{c.storyText}</p></div>
        <div className="conversion-links"><Link to="/how-it-works">{t("nav.howItWorks")}<ArrowRight size={16} aria-hidden/></Link><Link to="/business/start">{c.brief}<ArrowRight size={16} aria-hidden/></Link><Link to="/solutions">{p.business}<ArrowRight size={16} aria-hidden/></Link></div>
      </section>
      <section aria-labelledby="about-roles"><h2 id="about-roles">{c.audience}</h2>
        <div className="conversion-role-grid">{roles.map(({icon:Icon,title,to})=><Link key={to} to={to}><Icon size={24} aria-hidden/><span>{title}</span><ArrowRight size={16} aria-hidden/></Link>)}</div>
      </section>
      <div className="conversion-disclosures">
        <details><summary>{c.facts}</summary><dl className="conversion-facts"><div><dt>{c.company}</dt><dd>PROMORANG</dd></div><div><dt>{c.founder}</dt><dd>{schema.founder.name}</dd></div><div><dt>{c.location}</dt><dd>{schema.foundingLocation.name}</dd></div></dl><div className="conversion-links"><Link to="/pricing">{c.pricing}<ArrowRight size={16} aria-hidden/></Link><Link to="/contact">{t("contact.title")}<ArrowRight size={16} aria-hidden/></Link></div></details>
        <details><summary>{c.evidence}</summary><p>{c.evidenceText}</p></details>
      </div>
      <section className="conversion-social"><h2>{c.social}</h2>{social.map(([name,url])=><a key={url} href={url} target="_blank" rel="noreferrer">{name}<ArrowRight size={15} aria-hidden/></a>)}</section>
    </div>
  </main>;
}
