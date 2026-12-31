import { useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { BrandImage } from "@/components/media/BrandImage";
import { pickBrandImageCategory, usableArtwork } from "@/lib/brand-imagery";
import type { Scene } from "@promorang/shared";
import { HomeOfferRequest } from "./HomeValueEntry";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { publicAcquisitionCopy, publicAcquisitionJoinHref } from "@/i18n/public-acquisition-copy";
import { ExperiencePreview } from "./ExperiencePreview";
import hero from "@/assets/public-home-participation-hero.webp";
import heroSmall from "@/assets/public-home-participation-hero-small.webp";
import participationPhoto from "@/assets/placeholders/community-07.webp";
import partnerPhoto from "@/assets/placeholders/shopping-09.webp";
import requestPhoto from "@/assets/placeholders/creator-09.webp";
import wellnessScene from "@/assets/placeholders/wellness-08.webp";
import diningScene from "@/assets/placeholders/dining-09.webp";
import nightlifeScene from "@/assets/placeholders/nightlife-06.webp";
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
  const {locale} = useI18n();const c=publicAcquisitionCopy[locale];
  return <section className="acquisition-benefits acquisition-editorial-story" aria-labelledby="acquisition-how-title">
    <div className="acquisition-content acquisition-story-spread">
      <figure className="acquisition-editorial-photo"><img src={participationPhoto} alt="" loading="lazy" decoding="async" width={1024} height={683}/><figcaption>{c.illustration}</figcaption></figure>
      <div className="acquisition-story-copy">
        <p className="acquisition-editorial-kicker">{c.benefitsTitle}</p>
        <h2 id="acquisition-how-title" className="acquisition-headline">{c.returnLine}</h2>
        <p className="acquisition-editorial-body">{c.loopNote}</p>
        <ol className="acquisition-return-sequence" aria-label={c.howTitle}>{c.steps.map((step,i)=><li key={step.title}>{step.title}{i<2?<ArrowRight size={16} aria-hidden="true"/>:null}</li>)}</ol>
        <Dialog><DialogTrigger asChild><button type="button" className="acquisition-editorial-cta acquisition-story-cta">{c.howAction}<ArrowRight size={20} aria-hidden="true"/></button></DialogTrigger>
          <DialogContent className="acquisition-preview-dialog sm:max-w-[1100px]" presentation="responsive-sheet"><DialogTitle>{c.previewAction}</DialogTitle><DialogDescription>{c.howCopy}</DialogDescription><ExperiencePreview/><Link to="/how-it-works" className="acquisition-text-link">{c.howAction}<ArrowRight size={16} aria-hidden="true"/></Link></DialogContent>
        </Dialog>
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

/** Preserve supplied public Scene artwork. Curated category illustrations are only a labeled fallback. */
function SceneEditorialArtwork({scene}:{scene:Scene}) {
  const {locale}=useI18n();const c=publicAcquisitionCopy[locale];
  const source=usableArtwork(scene.image_url);
  // Known stock-library seed URLs are illustration, not documentary Scene evidence.
  const stock=Boolean(source && /^https?:\/\/(?:images\.unsplash\.com|images\.pexels\.com)(?:\/|$)/i.test(source));
  const [failed,setFailed]=useState<string>();
  const category=pickBrandImageCategory({title:scene.title,kind:"scene"});
  const illustration=category==="wellness"?wellnessScene:category==="dining"?diningScene:category==="nightlife"?nightlifeScene:undefined;
  if(!illustration)return <BrandImage selectionKey={scene.id} src={stock?undefined:scene.image_url} title={scene.title} description={scene.description} kind="scene" sizes="(max-width:767px) 84vw, 38vw"/>;
  const isIllustration=stock || !source || failed===source;
  return <><img src={isIllustration?illustration:source} alt="" width={1024} height={683} loading="lazy" decoding="async" onError={()=>setFailed(source || undefined)} data-image-source={isIllustration?"illustrative":"uploaded"}/>{isIllustration?<small className="brand-image-label" data-image-label="illustrative">{c.illustration}</small>:null}</>;
}

export function PublicAcquisitionScenes({scenes,market}:{scenes:Scene[];market:string}) {
  const {t}=useI18n();
  return <section id="scenes" className="acquisition-scenes-editorial" aria-labelledby="public-home-scenes-title">
    <header className="acquisition-editorial-heading"><div><h2 className="acquisition-headline" id="public-home-scenes-title">{t("publicHome.scenes")}</h2><p>{t("publicHome.scenesCopy",{market})}</p></div><Link className="acquisition-editorial-cta acquisition-outline-cta" to="/scenes">{t("homeValue.allScenes")}<ArrowRight size={18} aria-hidden="true"/></Link></header>
    <div className="acquisition-scene-gallery">
      {scenes.slice(0,3).map(scene=><Link className="acquisition-scene-poster" key={scene.id} to={`/scenes/${encodeURIComponent(scene.slug)}`}>
        <figure className="acquisition-scene-poster-image"><SceneEditorialArtwork scene={scene}/></figure>
        <div className="acquisition-scene-caption"><h3>{scene.title}</h3>{scene.metadata?.tagline || scene.description ? <p>{scene.metadata?.tagline || scene.description}</p>:null}</div>
      </Link>)}
    </div>
  </section>;
}

export function PublicAcquisitionRequest({market,loading,error}:{market:string;loading?:boolean;error?:boolean}) {
  const {locale,t}=useI18n();const c=publicAcquisitionCopy[locale];
  return <section className="public-home-section acquisition-request-section"><figure className="acquisition-editorial-photo acquisition-request-photo"><img src={requestPhoto} alt="" width={1024} height={683} loading="lazy" decoding="async"/><figcaption>{c.illustration}</figcaption></figure><div className="acquisition-request-workflow"><HomeOfferRequest market={market}/>{loading || error ? <p className="acquisition-request-status" role="status">{error?c.requestsUnavailable:t("publicDiscover.loadingWants")}</p>:null}</div></section>;
}

export function PublicAcquisitionPartners() {
  const {locale}=useI18n();const c=publicAcquisitionCopy[locale];const links=["/hosting","/for-merchants","/for-creators","/for-brands","/for-communities","/for-agencies"];
  return <section className="acquisition-partners acquisition-partner-spread" aria-labelledby="acquisition-partner-title">
    <figure className="acquisition-editorial-photo acquisition-partner-photo"><img src={partnerPhoto} alt="" width={1024} height={683} loading="lazy" decoding="async"/><figcaption>{c.illustration}</figcaption></figure>
    <div className="acquisition-partner-copy"><h2 id="acquisition-partner-title" className="acquisition-headline">{c.partnerTitle}</h2><p>{c.partnerCopy}</p><Link to="/solutions" className="acquisition-editorial-cta acquisition-partner-cta">{c.businessAction}<ArrowRight size={20} aria-hidden="true"/></Link>
      <nav aria-label={c.businessAction} className="acquisition-role-directory">{c.partners.map((item,i)=><Link key={links[i]} to={links[i]}><span>{item.action}</span><strong>{item.title}</strong></Link>)}</nav>
    </div>
  </section>;
}

export function PublicAcquisitionClose() {
  const {locale}=useI18n(); const c=publicAcquisitionCopy[locale];
  return <section className="acquisition-close" aria-labelledby="acquisition-close-title">
    <div><h2 id="acquisition-close-title" className="acquisition-headline">{c.closeTitle}</h2><p>{c.closeCopy}</p></div>
    <div className="acquisition-actions"><Link to={publicAcquisitionJoinHref} className="acquisition-primary">{c.join}<ArrowRight size={20} aria-hidden="true"/></Link></div>
  </section>;
}
