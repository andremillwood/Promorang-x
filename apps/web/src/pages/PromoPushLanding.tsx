import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Store, Users, MessageCircle } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import SEO from "@/components/SEO";
import { publicParticipationCopy } from "@/i18n/public-participation-copy";
import "./PublicParticipation.css";
import "./PublicSpecialized.css";
import "./PublicServiceEditorial.css";
import { publicProductCopy } from "@/i18n/public-product-copy";
import promotionPhoto from "@/assets/placeholders/creator-05.webp";

const icons = [MapPin, Store, Users, MessageCircle];

export default function PromoPushLanding() {
  const { locale } = useI18n();
  const copy = publicParticipationCopy[locale] || publicParticipationCopy.en;
  return (
    <main className="public-participation push-refresh specialized-v3 editorial-push">
      <SEO title={copy.pushSeo} description={copy.pushSeoDescription} />
      <header className="public-participation-wrap pp-hero">
        <div>
          <p className="pp-kicker">{copy.pushKicker}</p>
          <h1>{copy.pushTitle}</h1>
          <p className="pp-intro">{copy.pushDescription}</p>
          <div className="pp-actions">
            <Link to="/business/start" className="pp-primary">{copy.pushPrimary}<ArrowRight size={20} aria-hidden="true" /></Link>
            <Link to="/promopush" className="pp-secondary">{copy.pushWorkspace}<ArrowRight size={18} aria-hidden="true" /></Link>
          </div>
          <Link to="/careers/promoters" className="pp-text-link">{copy.pushSecondary}</Link>
        </div>
        <figure className="pp-promotion-photo">
          <img src={promotionPhoto} alt="" width="640" height="480" />
          <figcaption>{publicProductCopy[locale].sample}</figcaption>
        </figure>
      </header>
      <section className="public-participation-wrap pp-section">
        <aside className="pp-brief pp-context-strip">
          <MapPin aria-hidden="true" size={28} strokeWidth={1.8} />
          <div><h2>{copy.pushContext}</h2><p>{copy.pushContextCopy}</p></div>
        </aside>
        <h2>{copy.pushWays}</h2>
        <ul className="pp-routes">
          {copy.pushRoutes.map((item,index) => { const Icon=icons[index]; return <li key={item.title}><Icon size={24} strokeWidth={1.8} aria-hidden="true"/><div><h3>{item.title}</h3><p>{item.copy}</p></div></li>; })}
        </ul>
      </section>
      <section className="public-participation-wrap pp-section">
        <h2>{copy.pushHow}</h2>
        <ol className="pp-steps">
          {copy.pushSteps.map(item => <li key={item.title}><h3>{item.title}</h3><p>{item.copy}</p></li>)}
        </ol>
      </section>
      <section className="public-participation-wrap pp-section pp-note">
        <h2>{copy.pushNoteTitle}</h2>
        <p>{copy.pushNote}</p>
        <Link to="/playbooks" className="pp-secondary">{copy.pushGuides}<ArrowRight size={18} aria-hidden="true"/></Link>
      </section>
    </main>
  );
}
