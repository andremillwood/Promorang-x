import { useLocalizedText as useGrowthText } from "@/i18n/I18nContext";
import "@/components/marketing/MarketingStory.css";
import "@/components/marketing/PublicProductIntro.css";
import marketingPhoto from "@/assets/placeholders/community-07.webp";
import "./../components/marketing/PublicMarketingEditorial.css";
import { joinEditorialCopy } from "@/i18n/public-join-editorial-copy";
import { publicProductCopy } from "@/i18n/public-product-copy";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useState } from "react";
import { ArrowRight, Briefcase, Building2, CalendarDays, Megaphone, Store } from "lucide-react";
import { Link } from "react-router-dom";
import SEO from "@/components/SEO";
import creatorImage from "@/assets/moments/open-mic.jpg";
import hostImage from "@/assets/moment-concert.jpg";
import agencyImage from "@/assets/moments/pottery.jpg";
import merchantImage from "@/assets/moment-food-festival.jpg";
import brandImage from "@/assets/moments/street-art.jpg";

const specialistPaths = [
  {href:"/for-creators",icon:Megaphone,image:creatorImage},
  {href:"/hosting",icon:CalendarDays,image:hostImage},
  {href:"/for-merchants",icon:Store,image:merchantImage},
  {href:"/for-brands",icon:Building2,image:brandImage},
  {href:"/for-agencies",icon:Briefcase,image:agencyImage},
];

export default function Join() {
  const growthT = useGrowthText();
  const { t: webT, locale } = useWebI18n();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const c=joinEditorialCopy[locale] || joinEditorialCopy.en;
  const paths=specialistPaths.map((path,index)=>{const [eyebrow,title,description,cta,proof]=c.roles[index];return {...path,eyebrow,title,description,cta,proof};});
  const selected = paths[selectedIndex];

  return (
    <main className="marketing-story public-join-v3 public-join-editorial min-h-screen overflow-x-clip">
      <SEO title="Join PROMORANG — Start from what you need to do" description="Participate in the market, start from a business outcome, or enter through a specialist role." />

      <header className="join-editorial-hero">
        <div className="join-editorial-hero-copy">
          <h1>{webT("homeIntro.paths")}</h1>
          <p>{c.heroIntro}</p>
          <Link to="/opportunities" className="join-editorial-primary">{growthT("growth.find-something-to-do")}<ArrowRight size={18} aria-hidden="true"/></Link>
          <Link to="/business/start" className="join-editorial-secondary">{webT("homeIntro.business")}<ArrowRight size={18} aria-hidden="true"/></Link>
        </div>
        <figure><img src={marketingPhoto} alt="" width="900" height="600" /><figcaption>{publicProductCopy[locale].sample}</figcaption></figure>
      </header>

      <section className="marketing-content-section marketing-content-section--ink border-b border-white/10 px-5 py-14 sm:px-6 md:py-20">
        <div className="mx-auto max-w-[1440px]">
          <div className="marketing-section-head">
            <h2 className="text-4xl font-black sm:text-5xl">{c.specialistTitle}</h2>
          </div>

          <div className="marketing-role-rail" role="tablist" aria-label={c.roleList}>
            {paths.map((path, index) => {
              const Icon = path.icon;
              const active = index === selectedIndex;
              return (
                <button key={path.title} type="button" role="tab" id={`marketing-role-tab-${index}`} aria-controls="marketing-role-panel" tabIndex={active ? 0 : -1} aria-selected={active} onClick={() => setSelectedIndex(index)} onKeyDown={event => {
                  const next = event.key === "ArrowRight" ? (index + 1) % specialistPaths.length : event.key === "ArrowLeft" ? (index + specialistPaths.length - 1) % specialistPaths.length : event.key === "Home" ? 0 : event.key === "End" ? specialistPaths.length - 1 : null;
                  if (next === null) return;
                  event.preventDefault(); setSelectedIndex(next); document.getElementById(`marketing-role-tab-${next}`)?.focus();
                }} className={`marketing-role-card group ${active ? "is-active" : ""}`}>
                  <span className="marketing-role-card__copy"><span className="marketing-role-card__icon"><Icon className="h-4 w-4" /></span><strong>{path.title}</strong></span>
                </button>
              );
            })}
          </div>

          <div className="marketing-role-detail mt-8" role="tabpanel" id="marketing-role-panel" aria-labelledby={`marketing-role-tab-${selectedIndex}`} tabIndex={0}>
            <figure className="join-editorial-role-image"><img src={selected.image} alt="" width="640" height="460" loading="lazy"/><figcaption>{publicProductCopy[locale].sample}</figcaption></figure>
            <div className="join-editorial-role-body">
              <h3 className="text-3xl font-black sm:text-4xl">{selected.eyebrow}</h3>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/60">{selected.description}</p>
            <div className="marketing-role-detail__route">
              <Link to={selected.href} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-md bg-orange-500 px-5 text-xs font-black uppercase tracking-[0.08em] text-black">{selected.cta} <ArrowRight className="h-4 w-4" /></Link>
            </div></div>
          </div>
        </div>
      </section>

      <nav className="join-editorial-utilities" aria-label={c.path}>
        <Link to="/discover">{c.explore}<ArrowRight size={16} aria-hidden="true"/></Link>
        <Link to="/create/campaign">{c.planner}<ArrowRight size={16} aria-hidden="true"/></Link>
      </nav>
    </main>
  );
}
