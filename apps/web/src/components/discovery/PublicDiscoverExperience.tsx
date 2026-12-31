import { pickBrandImageCategory, usableArtwork, type BrandImageContext } from "@/lib/brand-imagery";
import { BrandImage } from "@/components/media/BrandImage";
import { useAuth } from "@/contexts/AuthContext";
import { FindOrAskEntry } from "@/components/discovery/FindOrAskEntry";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, CalendarDays, Compass, Gift, Search, Users, WalletCards, X, ChevronDown, ChevronLeft, ChevronRight, MapPin, Music, Radio, SlidersHorizontal } from "lucide-react";
import SEO from "@/components/SEO";
import { useMarket } from "@/contexts/MarketContext";
import { useDiscoveries } from "@/hooks/useDiscoveries";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { matchesCityHub } from "@/lib/city-hubs";
import { usePublicOffers } from "@/hooks/useOffers";
import { discoveryLocation, formatDiscoveryCategory } from "@promorang/shared";
import { discoverPathHref } from "@/lib/discovery-path";
import { DemandSignalObject } from "@/components/promorang/DemandSignalObject";
import { FindOrAskQuestionRail } from "@/components/discovery/FindOrAskQuestionRail";
import { FindOrAskDemandRail } from "@/components/discovery/FindOrAskDemandRail";
import { useFindOrAskDiscoveries } from "@/hooks/useFindOrAsk";
import { useI18n } from "@/i18n/I18nContext";
import { TasteCalibration } from "@/components/promorang/TasteCalibration";

import { momentLifecycleLabel, type CanonicalMoment } from "@/services/moment-feed";
import { getSiteUrl } from "@/lib/discovery";
import { isUnclaimedImportedMoment } from "@/lib/imported-listing-claims";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import "./PublicDiscoverExperience.css";

function offerAvailability(t: ReturnType<typeof useI18n>["t"], formatNumber: ReturnType<typeof useI18n>["formatNumber"], quantityTotal?: number | null, quantityReserved = 0, quantityRedeemed = 0) {
  if (typeof quantityTotal !== "number") return t("web.operatorAvailability");
  return t("web.availableCount", { count: formatNumber(Math.max(0, quantityTotal - quantityReserved - quantityRedeemed)) });
}

function signalState(votesRemaining: number, closeness: "unlocking" | "warming" | "early") {
  if (votesRemaining === 0) return "threshold_met" as const;
  if (closeness === "unlocking") return "near_threshold" as const;
  return closeness;
}

type ResultType = "all" | "discoveries" | "moments" | "offers" | "questions" | "wants";
type InterestFilter = "all" | "food" | "music" | "culture" | "outdoors" | "nightlife" | "wellness" | "cars" | "social";

const interestFilters: Array<{ id: InterestFilter; labelKey: string; terms: string[] }> = [
  { id: "all", labelKey: "publicDiscover.interest.everything", terms: [] },
  { id: "food", labelKey: "publicDiscover.interest.food", terms: ["food", "drink", "restaurant", "dining", "cuisine", "dish", "menu", "cafe", "coffee", "brunch", "lunch", "dinner", "chinese", "rice"] },
  { id: "music", labelKey: "publicDiscover.interest.music", terms: ["music", "concert", "party", "dance", "dj", "live", "nightlife", "club"] },
  { id: "culture", labelKey: "publicDiscover.interest.culture", terms: ["art", "culture", "gallery", "theatre", "theater", "film", "craft", "heritage", "museum"] },
  { id: "nightlife", labelKey: "publicHome.category.nightlife", terms: ["nightlife", "club", "party", "dj", "dance"] },
  { id: "wellness", labelKey: "publicHome.category.wellness", terms: ["wellness", "fitness", "yoga", "health", "spa"] },
  { id: "cars", labelKey: "publicHome.category.cars", terms: ["car", "auto", "motor", "vehicle"] },
  { id: "social", labelKey: "publicHome.category.social", terms: ["social", "meetup", "community", "gathering", "games"] },
  { id: "outdoors", labelKey: "publicDiscover.interest.outdoors", terms: ["outdoor", "hike", "beach", "nature", "garden", "trail", "adventure", "wellness"] },
];

function searchableText(values: unknown[]) {
  return values.filter(Boolean).join(" ").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ");
}

function matchesDiscoverySearch(values: unknown[], query: string, interest: InterestFilter) {
  const haystack = searchableText(values);
  const tokens = searchableText([query]).split(" ").filter(Boolean);
  const aliases: Record<string, string[]> = {
    food: interestFilters.find((item) => item.id === "food")?.terms || [],
    restaurant: ["restaurant", "dining", "cuisine", "food", "cafe", "eatery"],
    event: ["event", "moment", "party", "concert", "show", "gathering"],
  };
  const matchesQuery = tokens.length === 0 || tokens.every((token) =>
    haystack.includes(token) || Boolean(aliases[token]?.some((alias) => haystack.includes(alias))),
  );
  const filter = interestFilters.find((item) => item.id === interest);
  const matchesInterest = interest === "all" || Boolean(filter?.terms.some((term) => haystack.includes(term)));
  return matchesQuery && matchesInterest;
}

/** Approved PROMORANG category artwork only. A narrow, explicit semantic match
 * can select a relevant subset of the existing scenes without changing the
 * shared default or claiming the pictured scene is this actual event. */
export function discoverMomentArtwork(moment: Pick<CanonicalMoment, "category" | "title" | "description">): Pick<BrandImageContext, "category" | "preferredVariants"> {
  const category = moment.category || "";
  const text = `${moment.title} ${moment.description || ""}`.toLowerCase();
  if (/\bfamily\b/i.test(category)) return { category: "community", preferredVariants: [3, 8] };
  if (/\b(gospel|worship|choir|praise fest)\b/.test(text)) return { category: "nightlife", preferredVariants: [6] };
  if (/\b(open[- ]water|swim|swimming|aquatic)\b/.test(text)) return { category: "outdoors", preferredVariants: [2, 8, 10] };
  if (/\b(talent hunt|performing arts|visual arts|dance showcase)\b/.test(text)) return { category: "arts", preferredVariants: [3, 5, 7, 8] };
  const resolved = pickBrandImageCategory({category, title: moment.title, description: moment.description, kind:"moment"});
  if ((resolved === "nightlife" || resolved === "community" || /^entertainment$/i.test(category)) && /\b(dancehall|soca|dj|party|fete|fête|all-inclusive celebration|concert|music festival)\b/.test(text)) return { category: "nightlife", preferredVariants: [1, 2, 3, 5, 6, 7, 9] };
  return resolved === "nightlife" ? { category: resolved, preferredVariants: [1, 2, 3, 5, 6, 7, 9] } : { category: resolved };
}

export function PublicDiscoverExperience() {
  const { t: webT } = useI18n();
  const { user } = useAuth();
  const { city, country } = useMarket();
  const { t, formatNumber, formatDate } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  // Persist explicit filter choices in navigation, but never write every
  // typed search keystroke into URLs/history. Enter explicitly commits a query.
  const urlQuery = searchParams.get("q") || "";
  const [query, setQuery] = useState(urlQuery);
  const [tasteOpened, setTasteOpened] = useState(false);
  useEffect(() => setQuery(urlQuery), [urlQuery]);
  const tab = searchParams.get("tab");
  const resultType: ResultType = tab === "perks" ? "offers" : ["discoveries", "moments", "offers", "questions", "wants"].includes(tab || "") ? tab as ResultType : "all";
  const category = searchParams.get("category");
  const interest = category === "outdoor" ? "outdoors" : interestFilters.find((item) => item.id === category)?.id || "all";
  const updateParam = (key: "tab" | "category" | "q", value: string, replace = false) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    if (next.toString() !== searchParams.toString()) setSearchParams(next, { replace });
  };
  const setResultType = (value: ResultType) => updateParam("tab", value === "all" ? "" : value === "offers" ? "perks" : value);
  const setInterest = (value: InterestFilter) => updateParam("category", value === "all" ? "" : value);
  const clearSearch = () => { setQuery(""); updateParam("q", "", true); };
  const cityFilter = city.id === "all-jamaica" ? undefined : city.name;

  const discoveriesQuery = useDiscoveries({ city: cityFilter, limit: 24 });
  const demand = useDiscoveryDemand(city.name, country.slug || "jamaica", city.id === "all-jamaica" ? undefined : city.id);
  const findOrAskQuery = useFindOrAskDiscoveries(city.name);
  const momentsQuery = useCanonicalMomentFeed();
  const offersQuery = usePublicOffers();

  const discoveries = useMemo(() => discoveriesQuery.data || [], [discoveriesQuery.data]);
  const moments = useMemo(() => (momentsQuery.data?.moments || []).filter((moment) =>
    ["live", "starting_soon", "upcoming"].includes(moment.lifecycle) && matchesCityHub(moment, city),
  ), [momentsQuery.data?.moments, city]);
  const offers = useMemo(() => (offersQuery.data || []).filter((offer) =>
    ["active", "published", "live"].includes(offer.status),
  ), [offersQuery.data]);

  const normalizedQuery = query.trim();
  const filteredDiscoveries = useMemo(
    () =>
      discoveries.filter((item) => matchesDiscoverySearch(
        [item.title, item.description, item.category, item.city, item.country], normalizedQuery, interest,
      )),
    [discoveries, normalizedQuery, interest],
  );

  const filteredMoments = useMemo(
    () =>
      moments.filter((item) => matchesDiscoverySearch(
        [item.title, item.description, item.category, item.location, item.venue_name, (item.content_origin !== "imported" && item.content_origin !== "scraped") ? item.reward : undefined], normalizedQuery, interest,
      )),
    [moments, normalizedQuery, interest],
  );

  const filteredOffers = useMemo(
    () =>
      offers.filter((offer) => matchesDiscoverySearch(
        [offer.title, offer.description, offer.reward_type, offer.fulfillment_type], normalizedQuery, interest,
      )),
    [offers, normalizedQuery, interest],
  );

  const filteredSignals = useMemo(
    () =>
      demand.inbox.questions.filter((signal) => matchesDiscoverySearch(
        [signal.poll.question, signal.poll.description, ...signal.poll.options.map((option) => option.text)], normalizedQuery, interest,
      )),
    [demand.inbox.questions, normalizedQuery, interest],
  );

  const matchRequest = (row: { question: string; city?: string | null }) => matchesDiscoverySearch([row.question, row.city], normalizedQuery, interest);
  const explicitDemands = (findOrAskQuery.data || []).filter((row) => row.semantic_kind === "demand" && matchRequest(row));
  const hasFilters = Boolean(normalizedQuery) || interest !== "all" || resultType !== "all";
  const clearFilters = () => {
    setQuery(""); const next = new URLSearchParams(searchParams);
    next.delete("q"); next.delete("tab"); next.delete("category");
    if (next.toString() !== searchParams.toString()) setSearchParams(next);
  };
  const resultTypes: Array<[ResultType, string]> = [
    ["all", t("publicDiscover.guideAll")], ["moments", t("search.moments")], ["discoveries", t("findOrAsk.resultDiscoveries")],
    ["offers", t("findOrAsk.resultOffers")], ["questions", t("common.questions")], ["wants", t("publicDiscover.guideWants")],
  ];
  const typesRail = useRef<HTMLDivElement>(null);
  const [railState, setRailState] = useState({ overflow: false, atEnd: false });
  const measureRail = () => {
    const el = typesRail.current;
    if (el) {
      const next = { overflow: el.scrollWidth > el.clientWidth + 2, atEnd: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 };
      setRailState(previous => previous.overflow === next.overflow && previous.atEnd === next.atEnd ? previous : next);
    }
  };
  useEffect(() => {
    const el = typesRail.current;
    if (!el) return;
    measureRail();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measureRail) : null;
    observer?.observe(el); window.addEventListener("resize", measureRail);
    let mounted = true;
    document.fonts?.ready.then(() => { if (mounted) measureRail(); });
    return () => { mounted = false; observer?.disconnect(); window.removeEventListener("resize", measureRail); };
  }, [t]);
  // A shared/back-navigation filter must reveal its selected label, even if
  // the initial viewport cannot display every type at once.
  useEffect(() => {
    const el = typesRail.current;
    const active = el?.querySelector<HTMLButtonElement>('button[aria-pressed="true"]');
    if (!el || !active || typeof el.scrollTo !== "function") return;
    const railBox = el.getBoundingClientRect(), activeBox = active.getBoundingClientRect();
    if (activeBox.left < railBox.left || activeBox.right > railBox.right) {
      el.scrollTo({ left: el.scrollLeft + activeBox.left - railBox.left, behavior: "auto" });
    }
    measureRail();
  }, [resultType, railState.overflow]);
  const revealTypes = () => {
    const el = typesRail.current;
    if (!el) return;
    const edge = el.getBoundingClientRect().right;
    const next = Array.from(el.querySelectorAll("button")).find(button => button.getBoundingClientRect().right > edge + 2);
    const left = railState.atEnd ? 0 : next ? el.scrollLeft + next.getBoundingClientRect().left - el.getBoundingClientRect().left : el.scrollWidth;
    el.scrollTo({ left, behavior: "auto" });
  };
  const eventCard = (moment: CanonicalMoment, lead = false) => {
    const imported = moment.content_origin === "imported" || moment.content_origin === "scraped";
    const exactTime = Boolean(moment.timezone && moment.schedule_precision !== "date" && (!imported || moment.schedule_precision === "exact"));
    const date = moment.starts_at ? formatDate(moment.starts_at, { month: "short", day: "numeric", ...(exactTime ? { hour: "numeric", minute: "2-digit", timeZoneName: "short" } : {}), timeZone: moment.timezone || "UTC" }) : "";
    const externalListing = isUnclaimedImportedMoment(moment);
    const lifecycle = moment.lifecycle === "upcoming" && date ? null : momentLifecycleLabel(moment.lifecycle);
    const artwork = usableArtwork(moment.image_url) || usableArtwork(moment.banner_image_url);
    const illustration = discoverMomentArtwork(moment);
    return <Link to={`/moments/${moment.slug || moment.id}`} key={moment.id}
      className={`discover-event ${lead ? "discover-event--lead" : ""}`}>
      <div className="discover-event-art"><BrandImage selectionKey={moment.id} src={artwork} {...illustration} title={moment.title} description={moment.description} kind="moment" sizes={lead ? "(max-width: 767px) 100vw, 48vw" : "144px"} /></div>
      <div className="discover-event-body">
        <p className="discover-event-date">{lifecycle}{lifecycle && date ? " · " : null}{date}</p>
        <h3>{moment.title}</h3>
        <p className="discover-event-context">{moment.venue_name || moment.location || webT("web.locationOnMoment")}</p>
        {externalListing ? <p className="discover-event-source">{t("publicDiscover.guideExternalListing")}</p> : null}
        {!imported && moment.reward ? <p className="discover-event-source">{moment.reward}</p> : null}
      </div>
      <ArrowRight aria-hidden="true" className="discover-event-arrow" size={19} />
    </Link>;
  };
  const liveSignals = filteredSignals.slice(0, 4);
  const explicitQuestions = (findOrAskQuery.data || []).filter(row =>
    row.semantic_kind === "question" && matchRequest(row),
  );
  const showSection = (type: ResultType, hasContent: boolean, pending: boolean) =>
    resultType === type || (resultType === "all" && (hasContent || pending));
  const showMoments = showSection("moments", filteredMoments.length > 0, momentsQuery.isLoading || momentsQuery.isError);
  const showPlaces = showSection("discoveries", filteredDiscoveries.length > 0, discoveriesQuery.isLoading || discoveriesQuery.isError);
  const showOffers = showSection("offers", filteredOffers.length > 0, offersQuery.isLoading || offersQuery.isError);
  const showQuestions = showSection("questions", explicitQuestions.length > 0, findOrAskQuery.isLoading || findOrAskQuery.isError);
  const showWants = showSection("wants", liveSignals.length > 0 || explicitDemands.length > 0, demand.isLoading || demand.isError || findOrAskQuery.isLoading || findOrAskQuery.isError);
  const browseLinks = [
    { to: "/discover/moments", icon: CalendarDays, label: t("publicHome.browseMoments"), alreadyShown: showMoments },
    { to: "/discover/venues", icon: MapPin, label: t("search.places"), alreadyShown: showPlaces },
    { to: "/music", icon: Music, label: t("publicHome.category.music") },
    { to: "/scenes", icon: Radio, label: t("publicHome.filterScenes") },
    { to: "/discover/rewards#offers", icon: Gift, label: webT("web.explorePerks"), alreadyShown: showOffers },
  ].filter(item => !item.alreadyShown);

  return (
    <main className="public-discover-world min-h-screen">
      <SEO
        title={webT("web.discoverSeoTitle")}
        description={t("compression.interestsCopy")}
        url={getSiteUrl("/discover")}
      />

      <section className="discover-guide-controls" aria-label={t("publicDiscover.filtersLabel")}>
        <div className="discover-guide-inner">
          <div className="discover-guide-masthead"><h1 className="discover-guide-title">{t("publicNav.discover")}</h1></div>
          <div className="discover-guide-filterbar">
            <div className="discover-guide-search-row">
            <label htmlFor="public-discover-search" className="sr-only">{webT("web.searchPromorang")}</label>
            <form className="discover-guide-search" role="search" onSubmit={(event) => { event.preventDefault(); updateParam("q", query.trim(), true); }}>
              <Search aria-hidden="true" className="h-5 w-5 shrink-0 discover-guide-muted" />
              <input id="public-discover-search" type="search" enterKeyHint="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("search.button")} />
              {query ? <button type="button" onClick={clearSearch} aria-label={t("publicDiscover.clearSearch")} className="grid h-12 w-12 shrink-0 place-items-center discover-guide-muted"><X aria-hidden="true" className="h-4 w-4" /></button> : null}
            </form>
            </div>
            <div className="discover-guide-category">
              <label htmlFor="public-discover-category">{t("publicDiscover.guideCategory")}</label>
              <div className="discover-guide-select"><span aria-hidden="true">{t((interestFilters.find(item => item.id === interest) || interestFilters[0]).labelKey as any)}</span><ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0" /><select id="public-discover-category" value={interest} onChange={(event) => setInterest(event.target.value as InterestFilter)}>{interestFilters.map((item) => <option key={item.id} value={item.id}>{t(item.labelKey as any)}</option>)}</select></div>
            </div>
          </div>
          <div className="discover-guide-types-wrap">
            <div ref={typesRail} onScroll={measureRail} className="discover-guide-types" role="group" aria-label={t("publicDiscover.show")}>
              {resultTypes.map(([id,label]) => <button key={id} type="button" onClick={() => setResultType(id)} aria-pressed={resultType === id}>{label}</button>)}
            </div>
            {railState.overflow ? <button type="button" className="discover-guide-rail-arrow" onClick={revealTypes} aria-label={t(railState.atEnd ? "publicDiscover.guidePrevious" : "publicDiscover.guideMore")}>{railState.atEnd ? <ChevronLeft aria-hidden="true" size={18} /> : <ChevronRight aria-hidden="true" size={18} />}</button> : null}
          </div>
          {hasFilters ? <div className="discover-guide-filter-tools"><button type="button" onClick={clearFilters} className="inline-flex min-h-12 items-center gap-2 text-sm font-semibold discover-guide-muted"><X aria-hidden="true" className="h-4 w-4" />{t("publicDiscover.reset")}</button></div> : null}
        </div>
      </section>

      {showMoments && <section className="participation-surface discover-guide-section discover-guide-events">
        <div className="discover-guide-inner">
          <div className="discover-guide-section-head"><h2>{t("publicDiscover.guideEvents")}</h2><Link to="/discover/moments">{t("publicHome.browseMoments")} <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" /></Link></div>

          {momentsQuery.isLoading ? (
            <div className="discover-guide-editorial" aria-busy="true" aria-label={t("common.loading")}><div className="discover-guide-row discover-guide-lead discover-guide-skeleton"><span /><span /></div><div className="discover-guide-followups">{[0,1,2].map((item) => <div key={item} className="discover-guide-row discover-guide-skeleton"><span /><span /></div>)}</div></div>
          ) : momentsQuery.isError ? (
            <div role="status" className="discover-guide-state"><p>{t("release.58")}</p><button type="button" onClick={() => momentsQuery.refetch()} className="min-h-12 discover-guide-action underline">{t("release.18")}</button></div>
          ) : filteredMoments.length ? (
            <div className={`discover-guide-editorial ${resultType === "moments" || normalizedQuery || interest !== "all" ? "discover-guide-editorial--results" : ""}`}>
              {resultType === "moments" || normalizedQuery || interest !== "all"
                ? filteredMoments.map(moment => eventCard(moment))
                : <>{eventCard(filteredMoments[0], true)}
                  {filteredMoments.length > 1 ? <div className="discover-guide-followups">{filteredMoments.slice(1,5).map(moment => eventCard(moment))}</div> : null}</>}
            </div>
          ) : (
            <div className="discover-guide-state" role="status"><p>{webT("web.noMomentsInView")}</p><p className="text-sm discover-guide-muted">{webT("web.tryMomentFilter")}</p></div>
          )}
        </div>
      </section>}

      {showPlaces && <section className="participation-surface discover-guide-section">
        <div className="discover-guide-inner">
          <div className="discover-guide-section-head"><h2>{t("findOrAsk.resultDiscoveries")}</h2><Link to="/discover/venues">{t("search.places")} <ArrowRight aria-hidden="true" size={16} /></Link></div>

          {discoveriesQuery.isLoading ? (
            <div className="discover-guide-grid" aria-busy="true" aria-label={t("common.loading")}>{[0,1,2,3].map((item) => <div key={item} className="discover-guide-row discover-guide-skeleton"><span /><span /></div>)}</div>
          ) : discoveriesQuery.isError ? (
            <div role="status" className="discover-guide-state"><p>{t("release.58")}</p><button type="button" onClick={() => discoveriesQuery.refetch()} className="min-h-12 discover-guide-action underline">{t("release.18")}</button></div>
          ) : filteredDiscoveries.length ? (
            <div className="discover-guide-grid">
              {(resultType === "discoveries" || normalizedQuery || interest !== "all" ? filteredDiscoveries : filteredDiscoveries.slice(0, 6)).map((item) => (
                <ParticipationLinkRow key={item.id} to={`/discoveries/${item.slug}`} title={item.title}
                  media={item.cover_image ? <img src={item.cover_image} alt="" loading="lazy" /> : <div className="grid h-full place-items-center"><Compass aria-hidden="true" className="h-7 w-7 discover-guide-muted" /></div>}
                  metadata={formatDiscoveryCategory(item.category)} context={discoveryLocation(item)}
                />
              ))}
            </div>
          ) : (
            <div className="discover-guide-state" role="status"><p>{t("compression.noMatches")}</p></div>
          )}
        </div>
      </section>}

      {showOffers && <section className="discover-guide-section discover-guide-offers">
        <div className="discover-guide-inner">
          <div className="discover-guide-section-head">
            <div>
              <h2 >{t("findOrAsk.resultOffers")}</h2>
            </div>
            <Link to="/discover/rewards#offers" >{webT("web.explorePerks")} <ArrowRight className="h-4 w-4" /></Link>
          </div>

          {offersQuery.isLoading ? (
            <div className="marketing-offer-rail">{[0,1,2,3].map((item) => <div key={item} className="marketing-offer-card animate-pulse bg-white/[0.04]" />)}</div>
          ) : offersQuery.isError ? (
            <div role="status" className="discover-guide-state"><Gift className="h-5 w-5 text-orange-400" /><div><p className="text-sm font-black">{webT("web.loadPerksError")}</p><p className="mt-1 text-xs leading-5 discover-guide-muted">{webT("release.58")}</p><button type="button" onClick={() => offersQuery.refetch()} className="min-h-11 text-orange-300 underline">{t("release.18")}</button></div></div>
          ) : filteredOffers.length ? (
            <div className="marketing-offer-rail">
              {(resultType === "offers" || normalizedQuery || interest !== "all" ? filteredOffers : filteredOffers.slice(0,4)).map((offer) => (
                <article key={offer.id} className="marketing-offer-card">
                  <div className="marketing-offer-card__mark"><Gift className="h-5 w-5" /></div>
                  <p className="mt-4 text-[9px] font-black uppercase tracking-[0.14em] text-orange-300">{offer.reward_type.replace(/_/g, " ")}</p>
                  <h3>{offer.title}</h3>
                  {offer.description ? <p className="marketing-offer-card__copy">{offer.description}</p> : null}
                  <div className="marketing-offer-card__facts"><span>{offerAvailability(t, formatNumber, offer.quantity_total, offer.quantity_reserved, offer.quantity_redeemed)}</span><span>{offer.fulfillment_type.replace(/_/g, " ")}</span></div>
                </article>
              ))}
            </div>
          ) : (
            <div className="discover-guide-state" role="status">
              <Gift className="h-5 w-5 text-orange-400" />
              <div><p className="text-sm font-black">{webT("web.noDirectOffers")}</p><p className="mt-1 text-xs leading-5 discover-guide-muted">{t("compression.interestsCopy")}</p></div>
            </div>
          )}
        </div>
      </section>}

      

      {showQuestions && <section className="discover-guide-section discover-guide-community">
        <div className="discover-guide-inner">
          <div className="discover-guide-section-head">
            <div>
              <h2 >{t("common.questions")}</h2>
              <p className="discover-guide-muted text-sm mt-1">{t("findOrAsk.questionsCopy")}</p>
            </div>
          </div>
          <FindOrAskQuestionRail city={city.name} query={normalizedQuery} matches={matchRequest} />
          {!findOrAskQuery.isLoading && !findOrAskQuery.isError && !explicitQuestions.length ? <p role="status" className="discover-guide-state">{t("compression.noMatches")}</p> : null}
        </div>
      </section>}

      {showWants && <section className="discover-guide-section discover-guide-community">
        <div className="discover-guide-inner">
          <div className="discover-guide-section-head">
            <div>
              <h2 >{t("publicDiscover.wantsTitle", { city: city.name })}</h2>
              <p className="discover-guide-muted text-sm mt-1">{t("publicDiscover.wantsCopy")}</p>
            </div>
            <div className="w-full max-w-xl"><p className="mb-2 text-sm font-bold">{t("compression.newRequest")}</p><FindOrAskEntry source="discover" city={city.name} compact /><p className="mt-2 text-xs discover-guide-muted">{t("compression.newRequestCopy")}</p></div>
          </div>

          {(demand.isLoading || findOrAskQuery.isLoading) && !liveSignals.length && !explicitDemands.length ? <p className="text-sm discover-guide-muted">{t("publicDiscover.loadingWants")}</p> : null}
          <FindOrAskDemandRail city={city.name} query={normalizedQuery} matches={matchRequest} />
          {liveSignals.length ? (
            <div className="marketing-demand-rail">
              {liveSignals.map((signal) => {
                const response = demand.responsesByDemand.get(signal.poll.id);
                return (
                  <DemandSignalObject
                    key={signal.poll.id}
                    city={demand.inbox.city}
                    title={signal.poll.question}
                    leadingOption={signal.leading?.text}
                    demandCount={signal.poll.totalVotes || 0}
                    threshold={signal.poll.thresholdForMoment}
                    responseLabel={response?.response_summary || signal.poll.targetUnlockPerk}
                    answered={Boolean(response)}
                    href={response?.route || (user ? discoverPathHref(signal.poll.question) : `/auth?mode=login&role=participant&next=${encodeURIComponent(discoverPathHref(signal.poll.question))}`)}
                    shareHref={discoverPathHref(signal.poll.question)}
                    state={signalState(signal.votesRemaining, signal.closeness)}
                    actionLabel={response ? t("clarity.openResponse") : t("clarity.wantAction")}
                  />
                );
              })}
            </div>
          ) : demand.isError || findOrAskQuery.isError ? (
            <div role="status" className="discover-guide-state"><p>{t("release.58")}</p>{findOrAskQuery.isError ? <button type="button" onClick={() => findOrAskQuery.refetch()}>{t("release.18")}</button> : null}</div>
          ) : !demand.isLoading && !findOrAskQuery.isLoading && !explicitDemands.length ? (
            <div className="discover-guide-state" role="status">
              <Users className="h-5 w-5 text-orange-400" />
              <div><p className="text-sm font-black">{t("publicDiscover.noWantsTitle")}</p><p className="mt-1 text-xs leading-5 discover-guide-muted">{t("publicDiscover.noWantsCopy")}</p></div>
            </div>
          ) : null}
        </div>
      </section>}

      {resultType === "all" && !showMoments && !showPlaces && !showOffers && !showQuestions && !showWants ? (
        <section className="discover-guide-section"><div className="discover-guide-inner discover-guide-state" role="status">
          <p>{t("compression.noMatches")}</p>
          {hasFilters ? <button type="button" onClick={clearFilters} className="discover-guide-action">{t("publicDiscover.reset")}</button> : null}
        </div></section>
      ) : null}

      {!hasFilters && <section className="discover-guide-section discover-guide-browse">
        <div className="discover-guide-inner">
          <h2 className="discover-browse-title">{t("publicHome.categoryNavigation")}</h2>
          <nav className="discover-browse-links" aria-label={t("publicHome.categoryNavigation")}>
            {browseLinks.map(({to, icon: Icon, label}) => <Link key={to} to={to}><Icon aria-hidden="true" size={23} /><span>{label}</span><ArrowRight aria-hidden="true" size={15} /></Link>)}
          </nav>
          <div className="discover-guide-actions">
            <button type="button" onClick={() => setResultType("wants")}><Users aria-hidden="true" size={20} /><span>{t("compression.newRequest")}</span><ArrowRight aria-hidden="true" size={16} /></button>
            <Link to={user ? "/card" : "/auth?mode=signup&role=participant&next=/card"}><WalletCards aria-hidden="true" size={20} /><span>{t("clarity.getMyCard")}</span><ArrowRight aria-hidden="true" size={16} /></Link>
          </div>
          <details className="discover-taste" onToggle={event => { if (event.currentTarget.open) setTasteOpened(true); }}><summary><SlidersHorizontal size={18} aria-hidden="true" /><span>{t("publicDiscover.adjustTaste")}</span><ChevronDown size={17} aria-hidden="true" /></summary>{tasteOpened ? <TasteCalibration marketLabel={city.name} compact /> : null}</details>
        </div>
      </section>}

    </main>
  );
}
