import { useLocalizedText as useGrowthText, useI18n } from "@/i18n/I18nContext";
import { BrandImage } from "@/components/media/BrandImage";
import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { matchesCityHub } from "@/lib/city-hubs";
import { DiscoveryShortcuts } from "@/components/discovery/DiscoveryShortcuts";
import { HomeOpportunities } from "./HomeOpportunities";
import { canShowExperiencePreview } from "./ExperiencePreview";
import type { TranslationKey } from "@/i18n/translations";
import { useMemo, useEffect, useState } from "react";
import { ArrowRight, Camera, Compass, Heart, Megaphone, MoonStar, Palette, Radio, ShoppingBag, Store, UtensilsCrossed, WalletCards } from "lucide-react";
import { Link } from "react-router-dom";
import { discoveryLocation, formatDiscoveryCategory } from "@promorang/shared";
import { FindOrAskEntry } from "@/components/discovery/FindOrAskEntry";
import { useAuth } from "@/contexts/AuthContext";
import { useMarket } from "@/contexts/MarketContext";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { useDiscoveries } from "@/hooks/useDiscoveries";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { useScenes } from "@/hooks/useScenes";
import { discoverPathHref } from "@/lib/discovery-path";
import { isUnclaimedImportedMoment } from "@/lib/imported-listing-claims";
import type { CanonicalMoment } from "@/services/moment-feed";
import "./PublicMarketHome.css";
import "./PublicAcquisitionStory.css";
import "./PublicAcquisitionEditorial.css";
import { PublicAcquisitionHero, PublicAcquisitionCard, PublicAcquisitionBenefits, PublicAcquisitionLocalHeading, PublicAcquisitionScenes, PublicAcquisitionRequest, PublicAcquisitionPartners, PublicAcquisitionClose } from "./PublicAcquisitionStory";
import { desktopHomeCopy } from "@/i18n/desktop-home-copy";
import desktopHero from "@/assets/public-home-nightlife-hero.jpg";

const categories = [
  { key: "nightlife", icon: MoonStar }, { key: "food", icon: UtensilsCrossed },
  { key: "wellness", icon: Heart }, { key: "culture", icon: Palette },
] as const;
const paths = [
  { key: "people", href: "/scenes", icon: Compass },
  { key: "merchants", href: "/for-merchants", icon: Store },
  { key: "creators", href: "/for-creators", icon: Camera },
  { key: "brands", href: "/for-brands", icon: Megaphone },
] as const;

function momentHref(moment: CanonicalMoment) {
  return `/moments/${encodeURIComponent(moment.slug || moment.id)}`;
}

/** Source precision is preserved; an imported date-only listing never becomes
 * a specific local time simply because the viewer's browser has a timezone. */
export function publicHomeMomentDate(moment: CanonicalMoment, locale: string) {
  if (!moment.starts_at || !Number.isFinite(Date.parse(moment.starts_at))) return "";
  const imported = moment.content_origin === "imported" || moment.content_origin === "scraped";
  const zone = moment.recurrence_timezone || moment.timezone;
  const exact = Boolean(zone && moment.schedule_precision !== "date" && (!imported || moment.schedule_precision === "exact"));
  try {
    return new Intl.DateTimeFormat(locale, { month:"short", day:"numeric", ...(exact ? {hour:"numeric", minute:"2-digit", timeZoneName:"short"} : {}), timeZone:zone || "UTC" }).format(new Date(moment.starts_at));
  } catch { return ""; }
}

function MomentTile({ moment }: { moment: CanonicalMoment }) {
  const { t, locale } = useI18n();
  const date = publicHomeMomentDate(moment, locale);
  const lifecycle = moment.lifecycle === "live" ? t("publicHome.lifecycleLive") : moment.lifecycle === "starting_soon" ? t("publicHome.lifecycleSoon") : date ? "" : t("publicHome.lifecycleUpcoming");
  const href = momentHref(moment);
  return <div className="public-home-item public-home-item--tile public-home-artwork-tile">
    <ParticipationLinkRow to={href} title={moment.title} artwork
      dataKind="moment"
      media={<BrandImage selectionKey={moment.id} src={moment.image_url} category={moment.category} title={moment.title} description={moment.description} kind="moment" sizes="(max-width: 767px) 86vw, 32vw" />}
      metadata={<>{lifecycle}{lifecycle && date ? <> · </> : null}{date}</>}
      context={<>{moment.venue_name || moment.location || t("web.locationOnMoment")}{isUnclaimedImportedMoment(moment) ? <> · {t("publicDiscover.guideExternalListing")}</> : null}</>}
      actionLabel={t("momentCard.viewDetails")} />
    <div className="public-home-share"><ParticipantShare title={moment.title} href={href} inviteKind="moment" /></div>
  </div>;
}

export default function PublicMarketHome() {
  const growthT = useGrowthText();
  const { t, locale } = useI18n();
  const auth = useAuth();
  const { user } = auth;
  const { city, country } = useMarket();
  const marketName = city.name === "All Jamaica" ? "Jamaica" : city.name;
  const [desktop, setDesktop] = useState(() => typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)")?.matches === true);
  useEffect(() => {
    const query = window.matchMedia?.("(min-width: 1024px)");
    if (!query) return;
    const update = () => setDesktop(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const desktopLead = desktopHomeCopy[locale];
  const cityFilter = city.id === "all-jamaica" ? undefined : city.name;
  const { data: momentFeed, isLoading: momentsLoading, isError: momentsError, refetch: retryMoments } = useCanonicalMomentFeed();
  const { data: discoveries = [], isLoading: discoveriesLoading, isError: discoveriesError, refetch: retryDiscoveries } = useDiscoveries({ city: cityFilter, limit: 12 });
  const { data: scenes = [], isLoading: scenesLoading, isError: scenesError, refetch: retryScenes } = useScenes({ city: cityFilter, country: country.slug || "jamaica", limit: 8 });
  const { inbox, isLoading: wantsLoading, isError: wantsError } = useDiscoveryDemand(city.name, country.slug || "jamaica", city.id === "all-jamaica" ? undefined : city.id);
  const moments = useMemo(() => momentsLoading || momentsError ? [] : (momentFeed?.moments || [])
    .filter(moment => ["live","starting_soon","upcoming"].includes(moment.lifecycle) && Date.parse(moment.effective_ends_at) > Date.now() && matchesCityHub(moment, city))
    .sort((a,b) => Number(b.lifecycle === "live") - Number(a.lifecycle === "live") || Date.parse(a.starts_at) - Date.parse(b.starts_at)).slice(0,10), [momentFeed?.moments, city, momentsLoading, momentsError]);
  const places = discoveriesLoading || discoveriesError ? [] : discoveries;
  const publicScenes = scenesLoading || scenesError ? [] : scenes;
  // The public poll questions only; no anonymous IDs, personal intent text or
  // actor-specific support/response metadata is rendered on this homepage.
  const wants = wantsLoading || wantsError ? [] : inbox.questions.slice(0,8);
  const hasInventory = moments.length + places.length > 0;
  const hasCurrentMoments = moments.some(moment => moment.lifecycle === "live" || moment.lifecycle === "starting_soon");
  const inventoryLoading = momentsLoading || discoveriesLoading;
  const inventoryError = momentsError || discoveriesError;
  const acquisition = canShowExperiencePreview(auth);
  const search = <div className={`public-home-search-block${acquisition ? " acquisition-search" : ""}`}><div id="ask" className="public-home-discover-tools">
    <FindOrAskEntry source="home" city={marketName} compact className="public-home-search" />
  </div>
  <nav aria-label={t("publicHome.categoryNavigation")} className="public-home-categories">
    {categories.map(({ key, icon: Icon }) => <Link key={key} to={`/discover?category=${key}`}><Icon size={18} aria-hidden="true" />{t(`publicHome.category.${key}` as TranslationKey)}</Link>)}
  </nav></div>;

  return (
    <main className={`promorang-discovery-home public-home-first participation-surface min-h-screen min-w-0${acquisition ? " acquisition-home" : ""}`}>
      {acquisition ? <><PublicAcquisitionHero market={marketName} highlight={<HomeOpportunities hero compact sceneSource={{items:publicScenes,loading:scenesLoading,error:scenesError,retry:retryScenes}} market={marketName} moments={moments} momentsLoading={momentsLoading} momentsError={momentsError} retryMoments={retryMoments}/>}/><PublicAcquisitionCard/><PublicAcquisitionBenefits/></> : null}
      <div className="public-home-wrap">
        {acquisition ? null : <header className={desktop ? "public-home-intro public-home-desktop-feature" : "public-home-intro"} aria-labelledby="home-intro-title">
          {desktop ? <div className="public-home-feature-photo"><img src={desktopHero} alt="" loading="eager" fetchPriority="high" /></div> : null}
          <div className="public-home-desktop-lead">
            <h1 className={desktop ? "public-home-desktop-title" : "sr-only"} id="home-intro-title">{desktop ? desktopLead.brandHeading : t("publicHome.title")}</h1>
            {desktop ? <p>{desktopLead.marketCopy.replace("{market}", marketName)}</p> : null}
          </div>
          {search}
        </header>}

        <div id="feed-start" className="public-home-feed">
          {acquisition ? <div className="acquisition-local-intro"><PublicAcquisitionLocalHeading market={marketName}/>{search}</div> : null}
          {moments.length ? <section id="moments" aria-labelledby="public-home-event-title" className="public-home-section">
            <header className="public-home-section-head"><h2 id="public-home-event-title">{t(hasCurrentMoments ? "publicHome.happening" : "discover.upcoming")}</h2><Link to="/live" className="public-home-link">{t("publicHome.seeAll")}<ArrowRight size={16} aria-hidden="true" /></Link></header>
            <div className="public-home-inventory-rail public-home-moment-rail">{moments.slice(0,acquisition ? 3 : 4).map(moment => <MomentTile key={moment.id} moment={moment} />)}</div>
          </section> : null}

          {places.length ? <section id="discoveries" aria-labelledby="public-home-places-title" className="public-home-section">
            <header className="public-home-section-head"><h2 id="public-home-places-title">{t("findOrAsk.resultDiscoveries")}</h2><Link to="/discover" className="public-home-link">{t("publicHome.seeAll")}<ArrowRight size={16} aria-hidden="true" /></Link></header>
            <div className="public-home-inventory-rail">{places.slice(0,acquisition ? 3 : 6).map(item => { const href=`/discoveries/${encodeURIComponent(item.slug)}`;return <div className="public-home-item public-home-item--tile" key={item.id}><ParticipationLinkRow to={href} title={item.title} lead dataKind="discovery"
              media={<BrandImage selectionKey={String(item.id)} src={item.cover_image} category={item.category} title={item.title} kind="discovery" sizes="(max-width: 767px) 48vw, 25vw" />}
              metadata={formatDiscoveryCategory(item.category)} context={discoveryLocation(item)} />
              <div className="public-home-share"><ParticipantShare title={item.title} href={href} /></div></div>; })}</div>
          </section> : null}

          {inventoryLoading ? <p className="public-home-notice" role="status">{t("people.homeLoad")}</p> : null}
          {inventoryError ? <div className="public-home-notice" role="status"><p>{t("compression.inventoryError")}</p><button type="button" onClick={() => { void Promise.allSettled([retryMoments(),retryDiscoveries()]); }}>{t("compression.retry")}</button></div> : null}

          {!hasInventory && !inventoryLoading && !inventoryError ? <section className="public-home-section public-home-empty" aria-labelledby="public-home-empty-title">
            <p>{t("publicHome.noLiveListings")}</p><h2 id="public-home-empty-title">{t("publicHome.sparseTitle",{market:marketName})}</h2><p>{t("publicHome.sparseCopy")}</p><Link to="/live" className="public-home-link">{t("publicHome.browseMoments")}<ArrowRight size={16} aria-hidden="true" /></Link>
          </section> : null}

          <DiscoveryShortcuts label={t("publicNav.discover")} />

          {acquisition ? null : <section className="public-home-section public-home-opportunities" aria-labelledby="public-home-opportunities-title">
            <header className="public-home-section-head"><div><h2 id="public-home-opportunities-title">{desktop ? desktopLead.opportunities : t("homeIntro.boardTitle")}</h2>{desktop ? null : <p>{t("homeOpportunity.intro")}</p>}</div><Link to="/opportunities" className="public-home-link">{growthT("growth.tickets-bookings-offers")}</Link></header>
            <HomeOpportunities compact prioritizeNonMoments={desktop} market={marketName} moments={moments} momentsLoading={momentsLoading} momentsError={momentsError} retryMoments={retryMoments} />
          </section>}

          {wantsLoading ? acquisition ? null : <p className="public-home-notice" role="status">{t("publicDiscover.loadingWants")}</p> : wantsError ? acquisition ? null : <p className="public-home-notice" role="status">{t("homeOpportunity.error")}</p> : wants.length ? <section id="wanted" aria-labelledby="public-home-wants-title" className="public-home-section">
            <header className="public-home-section-head"><div><h2 id="public-home-wants-title">{t("publicHome.peopleWant",{market:marketName})}</h2><p>{t("publicHome.peopleWantCopy")}</p></div><Link to="/discover?tab=wants" className="public-home-link">{t("publicHome.seeAll")}<ArrowRight size={16} aria-hidden="true" /></Link></header>
            <div className="public-home-row-grid">{wants.map(signal => <ParticipationLinkRow key={signal.poll.id} to={discoverPathHref(signal.poll.question)} title={signal.poll.question} media={<span className="public-home-media-mark"><Radio size={28} aria-hidden="true" /></span>} metadata={t("publicHome.wanted")} actionLabel={t("auth.open")} />)}</div>
          </section> : null}

          {scenesLoading ? <p className="public-home-notice" role="status">{t("people.homeLoad")}</p> : scenesError ? <p className="public-home-notice" role="status">{t("homeOpportunity.error")}</p> : publicScenes.length ? acquisition ? <PublicAcquisitionScenes scenes={publicScenes} market={marketName}/> : <section id="scenes" aria-labelledby="public-home-scenes-title" className="public-home-section">
            <header className="public-home-section-head"><div><h2 id="public-home-scenes-title">{t("publicHome.scenes")}</h2><p>{t("publicHome.scenesCopy",{market:marketName})}</p></div><Link to="/scenes" className="public-home-link">{t("homeValue.allScenes")}<ArrowRight size={16} aria-hidden="true" /></Link></header>
            <div className="public-home-row-grid">{publicScenes.slice(0,acquisition ? 3 : 6).map(scene => <ParticipationLinkRow key={scene.id} to={`/scenes/${encodeURIComponent(scene.slug)}`} title={scene.title} media={scene.image_url ? <BrandImage selectionKey={scene.id} src={scene.image_url} title={scene.title} description={scene.description} kind="scene" sizes="112px" /> : <span className="public-home-media-mark"><Compass size={28} aria-hidden="true" /></span>} metadata={t("publicHome.scene")} context={scene.metadata?.tagline || scene.description} actionLabel={t("publicHome.enterScene")} />)}</div>
          </section> : null}

          {acquisition ? <><PublicAcquisitionRequest market={marketName} loading={wantsLoading} error={wantsError}/><PublicAcquisitionPartners/></> : null}
          {acquisition ? <nav className="acquisition-extra-paths" aria-label={growthT("growth.quick-actions")}><div><h2>{t("shopEntry.title")}</h2><Link to="/shop">{t("shopEntry.browse")}</Link><Link to="/shop/category/products">{t("shopEntry.products")}</Link><Link to="/shop/category/services">{t("shopEntry.services")}</Link></div><div><h2>{growthT("growth.quick-actions")}</h2><Link to="/my-requests">{growthT("growth.my-requests")}</Link><Link to="/my-distribution">{growthT("growth.promote")}</Link><Link to="/opportunities">{growthT("growth.tickets-bookings-offers")}</Link></div></nav> : <div className="public-home-utility-grid">
          <section aria-labelledby="public-shop-title" className="public-home-section public-home-utility">
            <div><ShoppingBag size={24} aria-hidden="true" /><h2 id="public-shop-title">{t("shopEntry.title")}</h2><p>{t("shopEntry.copy")}</p><details><summary>{t("compression.details")}</summary><p>{t("shopEntry.account")}</p></details></div>
            <nav aria-label={t("shopEntry.title")}>{[["/shop","shopEntry.browse"],["/shop/category/products","shopEntry.products"],["/shop/category/services","shopEntry.services"]].map(([href,label]) => <Link key={href} to={href} className="public-home-link">{t(label as TranslationKey)}<ArrowRight size={16} aria-hidden="true" /></Link>)}</nav>
          </section>

          <section className="public-home-section public-home-utility" aria-labelledby="public-home-card-title">
            <div><WalletCards size={24} aria-hidden="true" /><h2 id="public-home-card-title">{t("homeValue.accountTitle")}</h2><p>{t("homeValue.accountCopy")}</p></div>
            <div className="public-home-utility-actions"><Link to={user ? "/card" : "/auth?mode=signup&role=participant&next=/card"} className="public-home-link">{user ? t("homeValue.open") : t("homeValue.join")}<ArrowRight size={16} aria-hidden="true" /></Link><nav aria-label={growthT("growth.quick-actions")}><Link to="/my-requests" className="public-home-link">{growthT("growth.my-requests")}<ArrowRight size={16} aria-hidden="true" /></Link><Link to="/my-distribution" className="public-home-link">{growthT("growth.promote")}<ArrowRight size={16} aria-hidden="true" /></Link></nav></div>
          </section>

          </div>}

          {acquisition ? <PublicAcquisitionClose/> : <section className="public-home-section" aria-labelledby="home-paths-title">
            <header className="public-home-section-head"><div><h2 id="home-paths-title">{t("homeIntro.paths")}</h2></div></header>
            <div className="public-home-path-grid">{paths.map(({key,href,icon:Icon}) => <Link key={key} to={href} className="public-home-path"><Icon size={22} aria-hidden="true" /><div><p>{t(`homeIntro.${key}` as TranslationKey)}</p><h3>{t(`homeIntro.${key}Title` as TranslationKey)}</h3></div><ArrowRight size={18} aria-hidden="true" /></Link>)}</div>
            <nav className="public-home-partner-links" aria-label={t("homeIntro.business")}><Link to="/solutions" className="public-home-link">{t("homeIntro.business")}<ArrowRight size={16} aria-hidden="true" /></Link>{[["/hosting","hosts"],["/for-communities","communities"],["/for-agencies","agencies"]].map(([href,key]) => <Link key={href} to={href} className="public-home-link">{t(`homeIntro.${key}` as TranslationKey)}<ArrowRight size={16} aria-hidden="true" /></Link>)}</nav>
          </section>}
        </div>
      </div>
    </main>
  );
}
