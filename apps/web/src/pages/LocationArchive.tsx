import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { useMemo, useState } from "react";
import { useParams, Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import SEO from "@/components/SEO";
import { seoText } from "@/i18n/seo-copy";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { PublicContentCard, type PublicContentItem } from "@/components/content/PublicContentCard";
import { buildLocationPath, buildVenuePath, buildMomentPath, deslugifySegment, getSiteUrl } from "@/lib/discovery";
import { ArrowRight, Compass, MapPin, ChevronDown } from "lucide-react";
import { PromorangMap } from "@/components/PromorangMap";
import { useScenes } from "@/hooks/useScenes";
import { useDiscoveries } from "@/hooks/useDiscoveries";
import { generateLocationCollectionSchema } from "@/lib/seo-schemas";
import { getCityMarket, getCountryMarket } from "@promorang/shared";
import { useCityDiscoveryPolls } from "@/hooks/useCityDiscoveryPolls";
import { useI18n } from "@/i18n/I18nContext";
import { BrandImage } from "@/components/media/BrandImage";
import { discoverMomentArtwork } from "@/components/discovery/PublicDiscoverExperience";
import { usableArtwork } from "@/lib/brand-imagery";
import { memberMomentDate, momentLifecycleLabel, type CanonicalMoment } from "@/services/moment-feed";
import { API_BASE_URL } from "@/lib/api";
import type { Offer } from "@/hooks/useOffers";
import { marketLocations, destinationCountry, configuredLocations } from "@/lib/location-destinations";
import { ALL_CITY_HUBS } from "@/lib/city-hubs";
import { locationEditorialCopy } from "@/i18n/location-editorial-copy";
import jamaicaImage from "@/assets/locations/jamaica-blue-mountains.webp";
import "./LocationArchive.css";

type LocalOffer = Offer & { reach?: { availability?: string; city?: string; citySlug?: string; country?: string; countryCode?: string; locationLabel?: string } };
const normalized = (value?: string | null) => (value || "").toLowerCase().trim().replace(/[\s-]+/g, " ");
/** The public offer endpoint also returns global and legacy untagged offers.
 * Display only explicitly local, geographically matching offers on a destination page. */
export function isLocationOffer(offer: LocalOffer, countryLabel: string, countryCode: string, citySlug?: string, cityLabel?: string, now = Date.now()) {
  const reach = offer.reach;
  const start = Date.parse(offer.starts_at), end = offer.ends_at ? Date.parse(offer.ends_at) : Infinity;
  if (offer.status !== "active" || !Number.isFinite(start) || start > now || !(end > now) || reach?.availability !== "local") return false;
  if (!((reach.countryCode && normalized(reach.countryCode) === normalized(countryCode)) || normalized(reach.country) === normalized(countryLabel))) return false;
  if (reach.countryCode && normalized(reach.countryCode) !== normalized(countryCode)) return false;
  if (reach.country && normalized(reach.country) !== normalized(countryLabel)) return false;
  if (citySlug && normalized(reach.citySlug) !== normalized(citySlug) && normalized(reach.city) !== normalized(cityLabel)) return false;
  if (typeof offer.quantity_total === "number" && offer.quantity_total - offer.quantity_reserved - offer.quantity_redeemed <= 0) return false;
  return !!offer.offer_distributions?.some(item => item.channel === "direct" && item.is_active === true && (item.allocation_limit == null || Number(item.allocation_count || 0) < item.allocation_limit));
}

export function isLocationMoment(moment: CanonicalMoment, now = Date.now()) {
  const start = Date.parse(moment.starts_at), end = Date.parse(moment.effective_ends_at);
  return ["live","starting_soon","upcoming"].includes(moment.lifecycle) && Number.isFinite(start) && Number.isFinite(end) && end > now && end > start;
}

const tabs = ["overview","moments","scenes","places","offers","discoveries","polls","stories","map"] as const;
type LocationTab = (typeof tabs)[number];
function parseTab(hash: string): LocationTab {
  const name = hash.slice(1);
  return tabs.includes(name as LocationTab) ? name as LocationTab : "overview";
}

interface PublicMomentDirectoryRow {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  category: string | null;
  city: string | null;
  city_slug: string | null;
  country: string | null;
  country_slug: string | null;
  location: string | null;
  venue_id: string | null;
  venue_name: string | null;
  venue_slug: string | null;
  image_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  reward: string | null;
  host_id: string | null;
  is_active: boolean;
  participant_count: number;
  latitude?: number | null;
  longitude?: number | null;
}

interface PublicVenueDirectoryRow {
  id: string;
  slug: string | null;
  name: string;
  city: string | null;
  city_slug: string | null;
  country: string | null;
  country_slug: string | null;
  venue_type: string | null;
  images?: string[] | null;
}

export default function LocationArchive() {
  const { t, formatNumber, locale } = useI18n();
  const copy = locationEditorialCopy[locale];
  const { hash } = useLocation();
  const activeTab = parseTab(hash);
  const [expanded, setExpanded] = useState<Record<string, number>>({});
  const { countrySlug = "", citySlug } = useParams<{ countrySlug: string; citySlug?: string }>();
  const market = getCountryMarket(countrySlug);
  const destination = destinationCountry(countrySlug);
  const cityMarket = market.slug===countrySlug ? getCityMarket(market, citySlug) : null;
  const countryLabel = destination?.name || deslugifySegment(countrySlug);
  const stateHub = ALL_CITY_HUBS.find(hub => hub.countryCode===destination?.code && hub.scope==="state" && hub.id===citySlug);
  const stateValues = stateHub ? [stateHub.region!,stateHub.stateCode!,stateHub.stateCode!.slice(3)] : [];
  const cityLabel = stateHub?.region || cityMarket?.name || (citySlug ? deslugifySegment(citySlug) : "");
  const pageTitle = cityLabel ? `${cityLabel}, ${countryLabel}` : countryLabel;
  const pagePath = buildLocationPath(countrySlug, citySlug);
  const recognizedMarket = Boolean(destination);

  const momentsQuery = useQuery({
    queryKey: ["location-moments", countrySlug, citySlug],
    queryFn: async () => {
      let query = supabase
        .from("view_public_moment_directory")
        .select("*")
        .eq("country_slug", countrySlug)
        .eq("is_active", true)
        .order("starts_at", { ascending: true });

      if (stateHub) {
        query = query.in("state",stateValues);
      } else if (citySlug) {
        query = query.eq("city_slug", citySlug);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as PublicMomentDirectoryRow[];
    },
    enabled: Boolean(countrySlug),
  });

  const contentQuery = useQuery({
    queryKey: ["location-content", countrySlug, citySlug],
    queryFn: async () => {
      let query = supabase
        .from("view_public_content_directory")
        .select("*")
        .eq("country_slug", countrySlug)
        .order("posted_at", { ascending: false, nullsFirst: false });

      if (citySlug) {
        query = query.eq("city_slug", citySlug);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as PublicContentItem[];
    },
    enabled: Boolean(countrySlug),
  });

  const venuesQuery = useQuery({
    queryKey: ["location-venues", countrySlug, citySlug],
    queryFn: async () => {
      let query = supabase
        .from("view_public_venue_directory")
        .select("*")
        .eq("country_slug", countrySlug)
        .order("name", { ascending: true });

      if (stateHub) {
        query = query.in("state",stateValues);
      } else if (citySlug) {
        query = query.eq("city_slug", citySlug);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []) as PublicVenueDirectoryRow[];
    },
    enabled: Boolean(countrySlug),
  });

  const scenesQuery = useScenes({ city: cityLabel || undefined, country: countryLabel || undefined, limit: 12 });
  const discoveriesQuery = useDiscoveries({ city: cityLabel || undefined, country: countryLabel || undefined, limit: 12 });
  const pollsQuery = useCityDiscoveryPolls(countrySlug, citySlug, 8);

  const offersQuery = useQuery({
    queryKey: ["location-public-offers", countrySlug, citySlug],
    enabled: recognizedMarket,
    queryFn: async () => {
      const params = new URLSearchParams({channel:"direct", country:destination!.code, countryName:countryLabel, limit:"100"});
      if (citySlug || destination!.code === "JM") { params.set("city", citySlug || "all-jamaica"); params.set("cityName", cityLabel || countryLabel); }
      const response = await fetch(`${API_BASE_URL}/offers/public?${params}`);
      const body = await response.json();
      if (!response.ok || !body.success || !Array.isArray(body.data)) throw new Error(copy.unavailable);
      return (body.data as LocalOffer[]).filter(item => isLocationOffer(item,countryLabel,destination!.code,citySlug,cityLabel));
    },
    retry: 1,
    staleTime: 30_000,
  });
  const currentFeed = useCanonicalMomentFeed();
  const moments = useMemo(() => {
    const active = new Map((currentFeed.data?.moments || []).filter(item => isLocationMoment(item)).map(item => [item.id, item]));
    return (momentsQuery.data || []).flatMap(item => {
      const current = active.get(item.id);
      return current ? [{ ...item, current }] : [];
    }).sort((a,b)=>Date.parse(a.current.starts_at)-Date.parse(b.current.starts_at));
  }, [momentsQuery.data, currentFeed.data]);
  const content = stateHub ? [] : contentQuery.data || [];
  const venues = venuesQuery.data || [];
  const scenes = stateHub ? [] : scenesQuery.data || [];
  const discoveries = stateHub ? [] : discoveriesQuery.data || [];
  const polls = stateHub ? [] : pollsQuery.data || [];
  const offers = offersQuery.data || [];
  const mappedMoments = moments.filter(moment => moment.latitude != null && moment.longitude != null && Number.isFinite(Number(moment.latitude)) && Number.isFinite(Number(moment.longitude)) && Math.abs(Number(moment.latitude)) <= 90 && Math.abs(Number(moment.longitude)) <= 180);
  const mapCenter = mappedMoments.length ? {
    lat: mappedMoments.reduce((sum, moment) => sum + Number(moment.latitude), 0) / mappedMoments.length,
    lng: mappedMoments.reduce((sum, moment) => sum + Number(moment.longitude), 0) / mappedMoments.length,
  } : null;

  const siblingCities = useMemo(() => {
    const unique = new Map<string, { city: string; citySlug: string }>();
    for (const moment of [...moments, ...venues]) {
      if (moment.city && moment.city_slug && !unique.has(moment.city_slug)) {
        unique.set(moment.city_slug, { city: moment.city, citySlug: moment.city_slug });
      }
    }
    return Array.from(unique.values()).slice(0, 8);
  }, [moments, venues]);

  const isLoading = currentFeed.isLoading || momentsQuery.isLoading || contentQuery.isLoading || venuesQuery.isLoading || scenesQuery.isLoading || discoveriesQuery.isLoading || pollsQuery.isLoading || offersQuery.isLoading;
  const canonicalUrl = getSiteUrl(pagePath);
  const schemaItems = [
    ...scenes.map((item) => ({ title: item.title, url: getSiteUrl(`/scenes/${item.slug}`) })),
    ...moments.map((item) => ({ title: item.title, url: getSiteUrl(`/moments/${item.slug || item.id}`) })),
    ...discoveries.map((item) => ({ title: item.title, url: getSiteUrl(`/discoveries/${item.slug}`) })),
    ...venues.map((item) => ({ title: item.name, url: getSiteUrl(buildVenuePath(item)) })),
    ...offers.map((item) => ({ title: item.title, url: getSiteUrl(`/offers/${item.id}`) })),
  ];

  const cityLinks = [...new Map([
    ...(destination ? marketLocations(destination) : []),
    ...siblingCities
  ].map(city => [city.citySlug,city])).values()];
  const hasJamaicaPhoto = countrySlug === "jamaica" && !citySlug;
  const section = (name: LocationTab, label: string, query: {isLoading:boolean; isError:boolean}, empty: string, items: React.ReactNode[], preview = 3) => {
    const limit = activeTab === "overview" ? preview : (expanded[pagePath+name] || 12);
    // Preserve every canonical profile and detail URL; no truncated directory dead end.
    return <section className="location-section" id={name} aria-labelledby={`location-${name}-title`}>
      <div className="location-section-head"><h2 id={`location-${name}-title`}>{label}</h2>{activeTab === "overview" && items.length > preview && <Link to={{hash:`#${name}`}}>{copy.viewAll}<ArrowRight size={16}/></Link>}</div>
      {stateHub && (["scenes","discoveries","polls","stories"].includes(name)) ? <p className="location-section-empty">{copy.stateScopeUnavailable}</p> : query.isLoading ? <div className="location-card-grid" aria-busy="true"><Skeleton className="h-48"/><Skeleton className="h-48"/><Skeleton className="h-48"/></div>
      : query.isError ? <p className="location-section-empty" role="status">{copy.unavailable}</p>
      : items.length ? <div className={`location-card-grid location-card-grid--${name}`}>{items.slice(0,limit)}</div>
      : <p className="location-section-empty">{empty}</p>}
      {activeTab !== "overview" && !query.isError && items.length > limit && <button className="location-more" onClick={()=>setExpanded(old=>({...old,[pagePath+name]:limit+12}))}>{copy.showMore}<ChevronDown size={16}/></button>}
    </section>;
  };
  const momentCards = moments.map(({current, ...item}) => {
    const art = usableArtwork(current.image_url) || usableArtwork(item.image_url) || usableArtwork(current.banner_image_url);
    const date = memberMomentDate(current, locale);
    return <Link key={item.id} className="location-card" to={buildMomentPath(item)}>
      <div className="location-card-media location-card-media--moment"><BrandImage src={art} title={item.title} {...discoverMomentArtwork(current)} description={item.description} kind="moment" selectionKey={item.id} alt={item.title}/></div>
      <div className="location-card-content"><span className="location-card-kicker">{date || momentLifecycleLabel(current.lifecycle)}</span><h3>{item.title}</h3><p>{[item.venue_name || item.location,item.city].filter(Boolean).join(" · ")}</p></div>
    </Link>;
  });
  const sceneCards = scenes.map(item=><Link className="location-card" key={item.id} to={`/scenes/${item.slug}`}>
    <div className="location-card-media"><BrandImage src={item.image_url} title={item.title} description={item.description} kind="scene" selectionKey={item.id} alt={item.title}/></div><div className="location-card-content"><h3>{item.title}</h3><p>{item.city || countryLabel}</p></div>
  </Link>);
  const venueCards = venues.map(item=><Link className="location-card location-card--venue" key={item.id} to={buildVenuePath(item)}>
    <div className="location-card-content"><span className="location-card-kicker">{item.venue_type ? deslugifySegment(item.venue_type.replaceAll("_","-")) : t("locationArchivePage.venuesTitle")}</span><h3>{item.name}</h3><p>{[item.city,item.country].filter(Boolean).join(", ")}</p></div><MapPin size={20} aria-hidden/>
  </Link>);
  const discoveryCards = discoveries.map(item=><Link className="location-card" key={item.id} to={`/discoveries/${item.slug}`}>
    <div className="location-card-media"><BrandImage src={item.cover_image} title={item.title} description={item.description} category={item.category} kind="discovery" selectionKey={String(item.id)} alt={item.title}/></div><div className="location-card-content"><h3>{item.title}</h3><p>{item.city || countryLabel}</p></div>
  </Link>);
  const offerCards = offers.map(item=><Link className="location-card" key={item.id} to={`/offers/${item.id}`}>
    <div className="location-card-media"><BrandImage src={item.image_url} title={item.title} description={item.description} kind="offer" selectionKey={item.id} alt={item.title}/></div><div className="location-card-content"><span className="location-card-kicker">{item.reach?.locationLabel || item.reach?.city || countryLabel}</span><h3>{item.title}</h3><p>{copy.offerTerms}</p></div>
  </Link>);
  const pollCards = polls.map(poll=><Link className="location-card" key={poll.id} to={`/discoveries/${poll.id}`}><div className="location-card-content"><span className="location-card-kicker">{copy.poll}</span><h3>{poll.question}</h3><p>{formatNumber(poll.total_votes || 0)} / {formatNumber(poll.threshold_for_moment)} · {copy.votes}</p></div></Link>);
  const show = (name: LocationTab) => activeTab === name || activeTab === "overview";
  const noInventory = !isLoading && !currentFeed.isError && !momentsQuery.isError && !venuesQuery.isError && !scenesQuery.isError && !contentQuery.isError && !discoveriesQuery.isError && !pollsQuery.isError && !offersQuery.isError && !schemaItems.length && !polls.length && !content.length;
  const navItems: Array<[LocationTab,string]> = [["overview",copy.overview],["moments",t("locationArchivePage.tabMoments")],["scenes",t("locationArchivePage.tabScenes")],["places",t("locationArchivePage.tabPlaces")],["offers",copy.offers],["discoveries",t("locationArchivePage.tabDiscoveries")],["polls",t("locationArchivePage.tabCityPolls")],["stories",t("locationArchivePage.storiesTitle")],["map",copy.map]];
  return <main className="location-editorial">
    <SEO title={seoText("locationTitle",pageTitle)} description={seoText("locationDescription",pageTitle)} url={canonicalUrl} noindex={!isLoading && schemaItems.length < 3} schema={generateLocationCollectionSchema(pageTitle,canonicalUrl,schemaItems)}/>
    <header className={`location-hero ${hasJamaicaPhoto?"location-hero--photo":""}`}>
      <div className="location-hero-copy">
        <Link className="location-eyebrow" to="/locations">{copy.directory}<ArrowRight size={12} aria-hidden/></Link>
        <h1>{pageTitle}</h1>
        <p>{copy.hero.replace("{location}",pageTitle)}</p>
        <div className="location-hero-actions"><Link className="location-primary" to={{hash:"#moments"}}>{copy.findMoments}<ArrowRight size={18}/></Link><Link className="location-secondary" to={{hash:"#places"}}>{copy.findPlaces}<ArrowRight size={16}/></Link></div>
        <div className="location-city-links">{citySlug?<Link to={buildLocationPath(countrySlug)}><MapPin size={16}/>{t("locationArchivePage.viewAllOf",{country:countryLabel})}</Link>:cityLinks.slice(0,3).map(city=><Link key={city.citySlug} to={buildLocationPath(countrySlug,city.citySlug)}><MapPin size={16}/>{city.city}</Link>)}</div>
        {!citySlug && cityLinks.length>3 && <details className="location-extra-cities"><summary>{copy.viewAll}</summary><div className="location-city-links">{cityLinks.slice(3).map(city=><Link key={city.citySlug} to={buildLocationPath(countrySlug,city.citySlug)}>{city.city}</Link>)}</div></details>}
      </div>
      {hasJamaicaPhoto?<figure className="location-hero-art"><img src={jamaicaImage} alt={copy.jamaicaPhoto} width={1240} height={827} fetchPriority="high"/><figcaption>{copy.jamaicaPhoto} · <a href="https://commons.wikimedia.org/wiki/File:Blue_and_John_Crow_Mountains.jpg">{copy.photoAuthor}</a> · <a href="https://creativecommons.org/licenses/by/4.0/">{copy.photoLicense}</a> · {copy.resized}</figcaption></figure>
      :<div className="location-hero-art location-hero-art--graphic" aria-hidden="true"><span>{destination?destination.code:countryLabel.slice(0,2).toUpperCase()}</span><Compass strokeWidth={.7}/><div>{cityLabel || countryLabel}</div></div>}
    </header>
    <nav className="location-tabs" aria-label={copy.browse}><span>{copy.browse}</span>{navItems.map(([key,label])=><Link key={key} to={{hash:key==="overview"?"#overview":`#${key}`}} aria-current={activeTab===key?"page":undefined}>{label}</Link>)}</nav>
    <div className="location-content" id="overview" aria-live="polite">
      {noInventory && activeTab==="overview" && <section className="location-invitation"><Compass size={38}/><h2>{copy.emptyHeading}</h2><p>{copy.emptyCopy}</p><Link className="location-primary" to="/city-stewards">{t("locationArchivePage.becomeSteward")}<ArrowRight size={18}/></Link><Link className="location-secondary" to="/explore/moments">{t("locationArchivePage.browseAllMoments")}</Link></section>}
      {(!noInventory || activeTab==="moments") && show("moments") && section("moments",copy.moments,{isLoading:momentsQuery.isLoading||currentFeed.isLoading,isError:momentsQuery.isError||currentFeed.isError},t("locationArchivePage.noMoments"),momentCards,4)}
      {show("scenes") && (activeTab!=="overview" || scenes.length>0 || scenesQuery.isLoading || scenesQuery.isError) && section("scenes",copy.scenes,scenesQuery,t("locationArchivePage.noScenes"),sceneCards)}
      {(!noInventory || activeTab==="places") && show("places") && section("places",copy.places,venuesQuery,t("locationArchivePage.noVenues"),venueCards,4)}
      {show("offers") && (activeTab!=="overview" || offers.length>0 || offersQuery.isLoading || offersQuery.isError) && section("offers",copy.offers,offersQuery,copy.noOffers,offerCards)}
      {show("discoveries") && (activeTab!=="overview" || discoveries.length>0 || discoveriesQuery.isLoading || discoveriesQuery.isError) && section("discoveries",copy.discoveries,discoveriesQuery,t("locationArchivePage.noDiscoveries"),discoveryCards)}
      {show("polls") && (activeTab!=="overview" || polls.length>0) && section("polls",t("locationArchivePage.cityPollsTitle"),pollsQuery,t("locationArchivePage.noPolls"),pollCards,2)}
      {show("stories") && (activeTab!=="overview" || content.length>0) && section("stories",t("locationArchivePage.storiesTitle"),contentQuery,t("locationArchivePage.noStories"),content.map(item=><PublicContentCard key={item.id} item={item}/>),3)}
      {activeTab==="map" && <section className="location-section" id="map"><h2>{t("locationArchivePage.mapHeading",{location:pageTitle})}</h2>{mapCenter && mappedMoments.length > 0?<PromorangMap center={mapCenter} zoom={12} height="380px" markers={mappedMoments.map(m=>({id:m.id,lat:Number(m.latitude),lng:Number(m.longitude),title:m.title,subtitle:m.venue_name||m.location||undefined,category:m.category||undefined}))}/>:<p className="location-section-empty">{copy.noMap}</p>}</section>}
    </div>
    {!(noInventory && activeTab==="overview") && <section className="location-invitation location-invitation--bottom"><div><p className="location-eyebrow">{copy.contribute}</p><h2>{copy.invite.replace("{location}",pageTitle)}</h2><p>{copy.inviteCopy}</p></div><Link className="location-primary" to="/city-stewards">{t("locationArchivePage.becomeSteward")}<ArrowRight size={18}/></Link></section>}
    <details className="location-regions"><summary>{t("locationArchivePage.acrossRegions")}<ChevronDown size={18}/></summary><div>{configuredLocations.map(({country:item})=><Link key={item.code} to={buildLocationPath(item.slug)} aria-current={item.slug===countrySlug?"page":undefined}>{item.name}</Link>)}</div></details>
  </main>;
}
