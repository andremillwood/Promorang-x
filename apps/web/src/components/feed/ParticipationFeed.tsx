import { CommercePhoto } from "@/components/commerce/CommercePhoto";
import { offerArtwork } from "@/lib/offer-artwork";
import { BrandImage } from "@/components/media/BrandImage";
import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import type { Scene } from "@promorang/shared";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CalendarDays, Film, Gift, MessageCircleQuestion, Radio, Rocket, Search, Store } from "lucide-react";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { useContentDrops } from "@/hooks/useContentDistribution";
import { usePublicContentDirectory } from "@/hooks/usePublicContentDirectory";
import { OrganicContentPreview } from "@/components/content/OrganicContentPreview";
import { organicContentMarket, publicContentDate, publicContentHref, isPublicDatedContent, safeOrganicPreview } from "@/lib/public-content-directory";
import { usePublicOffers, type Offer } from "@/hooks/useOffers";
import { SaveButton } from "@/components/SaveButton";
import { isCurrentLocalMoment, memberMomentDate, momentLifecycleLabel } from "@/services/moment-feed";
import { isUnclaimedImportedMoment } from "@/lib/imported-listing-claims";
import { useListingDiscoveryPolls } from "@/hooks/useListingDiscoveryPolls";
import { useScenes } from "@/hooks/useScenes";
import { useAuth } from "@/contexts/AuthContext";
import { useMarket } from "@/contexts/MarketContext";
import { FindOrAskEntry } from "@/components/discovery/FindOrAskEntry";
import { supabase } from "@/integrations/supabase/client";
import { trackGrowthEvent } from "@/lib/marketing-attribution";
import { matchesCityHub } from "@/lib/city-hubs";
import { rankParticipantFeed, type ParticipantFeedItem, type ParticipantFeedKind } from "@/lib/participant-feed";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import type { TranslationKey } from "@/i18n/translations";
import "./ParticipationFeed.css";

type SceneMembershipRow = { scene_id: string; membership_state: string; scenes: Scene | null };
type MomentSceneLinkRow = { moment_id: string; scene_id: string };
// The generated client types lag these already-migrated market-construction tables.
const marketDb = supabase as any;

const kindLabel: Record<ParticipantFeedKind, TranslationKey> = {
  moment: "promoShare.typeMoment", offer: "findOrAsk.resultOffers", drop: "dashboard.contentDrop", content: "feed.filterContent", want: "feed.filterQuestions", scene: "publicHome.scene", find_or_ask: "findOrAsk.entry",
};
const kindIcon = { moment: CalendarDays, offer: Store, drop: Rocket, content: Film, want: MessageCircleQuestion, scene: Radio, find_or_ask: Search };

function useCardImpression(item: ParticipantFeedItem) {
  const ref = useRef<HTMLAnchorElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || sent.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || sent.current) return;
      sent.current = true;
      void trackGrowthEvent({ eventName: "participant_feed_card_impression", journey: "participant", stage: "acquired", entityType: item.kind, entityId: item.id, properties: { source: item.source, score: item.score } });
      observer.disconnect();
    }, { threshold: 0.35 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [item.id, item.kind, item.score, item.source]);
  return ref;
}

function FeedCard({ item, unifiedHome }: { item: ParticipantFeedItem; unifiedHome?: boolean }) {
  const { t: webT } = useWebI18n();
  const ref = useCardImpression(item);
  const Icon = kindIcon[item.kind];
  const artwork = item.kind === "moment" || ((item.kind === "content" || item.kind === "drop" || item.kind === "offer") && Boolean(item.imageUrl));
  // Flattened feed items lack independent allocation or provenance fields for
  // their counts and timestamps. Keep the real source destination; do not
  // promote legacy count/availability/engagement strings into scarcity claims.
  return (
    <div className={"participant-feed-item participation-feed-row" + (artwork ? " participation-feed-artwork" : "")}>
      <ParticipationLinkRow ref={ref} to={item.primaryAction.href} dataKind={item.kind} title={item.title} lead={unifiedHome} artwork={artwork}
        onClick={() => void trackGrowthEvent({ eventName: "participant_feed_card_open", journey: "participant", stage: "captured", entityType: item.kind, entityId: item.id, properties: { source: item.source, actionState: item.primaryAction.state, score: item.score } })}
        media={item.kind === "offer" && item.imageUrl ? <CommercePhoto src={item.imageUrl} name={item.title} /> : item.kind === "content" ? <OrganicContentPreview mediaUrl={item.imageUrl} title={item.title} /> : item.imageUrl || item.kind === "moment" ? <BrandImage selectionKey={item.id} src={item.imageUrl} category={item.category} title={item.title} description={item.subtitle} kind={item.kind} sizes={artwork ? "(max-width: 767px) 92vw, 32vw" : unifiedHome ? "(max-width: 767px) 48vw, 30vw" : "112px"} /> : <span className="participation-feed-mark"><Icon size={28} aria-hidden="true" /></span>}
        metadata={<>{webT(kindLabel[item.kind])}{item.sourceLabel ? <> · {item.sourceLabel}</> : null}{item.lifecycleLabel ? <> · {item.lifecycleLabel}</> : null}{item.dateLabel ? <> · {item.dateLabel}</> : null}{item.kind === "scene" && item.primaryAction.state === "joined" ? <> · {webT("activity.scene")}</> : null}</>}
        context={<>{item.location ? <p>{item.location}</p> : null}{item.externalListing ? <p>{webT("publicDiscover.guideExternalListing")}</p> : null}{item.subtitle && (!unifiedHome || item.kind !== "moment") ? <p className="participation-feed-copy">{item.subtitle}</p> : null}{item.kind === "want" && item.optionPreview?.length && !unifiedHome ? <div className="participation-feed-options">{item.optionPreview.slice(0,2).map(option => <span key={option}>{option}</span>)}</div> : null}</>}
        actionLabel={artwork ? (item.kind === "moment" ? webT("momentCard.viewDetails") : item.kind === "offer" ? webT("homeOpportunity.viewOffer") : webT("auth.open")) : unifiedHome ? undefined : webT("auth.open")} />
      <div className="participant-card-tools participation-feed-tools">{item.kind === "moment" ? <SaveButton momentId={item.id} className="participant-save" /> : null}<ParticipantShare title={item.title} href={item.primaryAction.href} inviteKind={item.kind === "moment" || item.kind === "offer" || item.kind === "content" || item.kind === "scene" ? item.kind : undefined} /></div>
    </div>
  );
}

function FindOrAskCard({ city }: { city: string }) {
  const { t } = useWebI18n();
  return <article className="participation-feed-search"><Search className="h-5 w-5" aria-hidden="true" /><h3>{t("findOrAsk.entry")}</h3><p>{t("compression.newRequestCopy")}</p><FindOrAskEntry source="home" city={city} compact className="mt-4" /></article>;
}

const filters = ["all", "moment", "content", "drop", "offer", "scene", "want"] as const;
type FeedFilter = typeof filters[number];
const filterLabel: Record<FeedFilter, TranslationKey> = {all:"feed.filterAll",moment:"home.shortcutMoments",offer:"feed.filterOffers",drop:"feed.filterDrops",scene:"feed.filterScenes",want:"feed.filterQuestions",content:"feed.filterContent"};
function FeedTypeControls({ selected, onChange }: { selected: FeedFilter; onChange: (value: FeedFilter) => void }) {
  const { t, locale } = useWebI18n();
  const rail = useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = useState({ overflow: true, atEnd: false });
  const measure = () => {
    const node = rail.current;
    if (!node) return;
    const next = {overflow: node.scrollWidth > node.clientWidth + 1, atEnd: node.scrollLeft + node.clientWidth >= node.scrollWidth - 2};
    setScroll(previous => previous.overflow === next.overflow && previous.atEnd === next.atEnd ? previous : next);
  };
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(node);
    window.addEventListener("resize", measure);
    return () => { observer?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);
  useEffect(() => {
    const node = rail.current;
    const active = node?.querySelector<HTMLElement>(`[data-feed-filter="${selected}"]`);
    if (!node || !active) return;
    const bounds = node.getBoundingClientRect();
    const button = active.getBoundingClientRect();
    if (button.right > bounds.right) node.scrollLeft += button.right - bounds.right + 4;
    else if (button.left < bounds.left) node.scrollLeft -= bounds.left - button.left + 4;
    measure();
  }, [selected, locale]);
  return <div className="participation-feed-filter-wrap">
    <div ref={rail} className="participation-feed-filters" role="group" aria-label={t("feed.filters")} onScroll={measure}>
      {filters.map(filter => <button type="button" key={filter} data-feed-filter={filter} aria-pressed={selected === filter} onClick={() => onChange(filter)}>{t(filterLabel[filter])}</button>)}
    </div>
    <button className="participation-feed-filter-more" type="button" aria-label={t(scroll.atEnd ? "feed.previousFilters" : "feed.moreFilters")} disabled={!scroll.overflow} onClick={() => {
      const node = rail.current;
      if (!node) return;
      node.scrollLeft = scroll.atEnd ? 0 : Math.min(node.scrollWidth - node.clientWidth, node.scrollLeft + Math.max(80, node.clientWidth * .75));
      measure();
    }}>{scroll.atEnd ? <ArrowLeft size={18} aria-hidden="true" /> : <ArrowRight size={18} aria-hidden="true" />}</button>
  </div>;
}

const isCurrentWindow = (starts?: string | null, ends?: string | null, now = Date.now()) =>
  (!starts || (Number.isFinite(Date.parse(starts)) && Date.parse(starts) <= now)) &&
  (!ends || (Number.isFinite(Date.parse(ends)) && Date.parse(ends) > now));
// A null limit is the explicit unbounded contract; missing counts/limits are
// unknown, not zero or unlimited. No UI here claims that the viewer qualifies.
const nonnegative = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value) && value >= 0;
function directOfferEvidence(offer: Offer, now: number): "available" | "unavailable" | "unknown" {
  if (offer.status !== "active" || !offer.id || !offer.title?.trim()) return "unavailable";
  if (!offer.starts_at || !Number.isFinite(Date.parse(offer.starts_at)) || (offer.ends_at != null && !Number.isFinite(Date.parse(offer.ends_at)))) return "unknown";
  if (!isCurrentWindow(offer.starts_at, offer.ends_at, now)) return "unavailable";
  if (offer.quantity_total !== null) {
    if (!nonnegative(offer.quantity_total) || !nonnegative(offer.quantity_reserved) || !nonnegative(offer.quantity_redeemed)) return "unknown";
    if (offer.quantity_total <= offer.quantity_reserved + offer.quantity_redeemed) return "unavailable";
  }
  if (!Array.isArray(offer.offer_distributions)) return "unknown";
  const direct = offer.offer_distributions.filter(distribution => distribution.channel === "direct");
  if (direct.some(distribution => distribution.is_active === true && (distribution.allocation_limit === null ||
    (nonnegative(distribution.allocation_limit) && nonnegative(distribution.allocation_count) && distribution.allocation_limit > distribution.allocation_count)))) return "available";
  return direct.some(distribution => distribution.is_active == null || (distribution.is_active === true &&
    distribution.allocation_limit !== null && (!nonnegative(distribution.allocation_limit) || !nonnegative(distribution.allocation_count)))) ? "unknown" : "unavailable";
}

export function ParticipationFeed({ searchAbove = false, showEmpty = true, unifiedHome = false, afterInitial }: { searchAbove?: boolean; showEmpty?: boolean; unifiedHome?: boolean; afterInitial?: ReactNode } = {}) {
  const { t: webT, locale } = useWebI18n();
  const { user } = useAuth();
  const { city, country } = useMarket();
  const [params, setParams] = useSearchParams();
  const requested = params.get("feed");
  const selected: FeedFilter = unifiedHome && filters.includes(requested as FeedFilter) ? requested as FeedFilter : "all";
  const setFilter = (value: FeedFilter) => { const next = new URLSearchParams(params); if (value === "all") next.delete("feed"); else next.set("feed", value); setParams(next, { replace: true }); };
  const moments = useCanonicalMomentFeed();
  const drops = useContentDrops("active");
  const organic = usePublicContentDirectory();
  const offers = usePublicOffers();
  const discoveries = useListingDiscoveryPolls(5);
  const scenes = useScenes({ city: city.id === "all-jamaica" ? undefined : city.name, country: country?.slug, limit: 6 });
  const feedImpressionSent = useRef(false);
  const sceneMemberships = useQuery<SceneMembershipRow[]>({ queryKey: ["movement-feed-scene-memberships", user?.id], enabled: Boolean(user?.id), queryFn: async () => { const { data, error } = await marketDb.from("scene_memberships").select("scene_id,membership_state,scenes(*)").eq("user_id", user!.id).eq("membership_state", "active"); if (error) throw error; return (data || []) as SceneMembershipRow[]; } });
  const joinedSceneIds = useMemo(() => (sceneMemberships.isError || sceneMemberships.isLoading ? [] : sceneMemberships.data || []).map((membership) => membership.scene_id), [sceneMemberships.data, sceneMemberships.isError, sceneMemberships.isLoading]);
  const momentIds = useMemo(() => (moments.isError || moments.isLoading ? [] : moments.data?.moments || []).map((moment) => moment.id).filter(Boolean), [moments.data?.moments, moments.isError, moments.isLoading]);
  const sceneMomentLinks = useQuery<MomentSceneLinkRow[]>({ queryKey: ["movement-feed-scene-moment-links", joinedSceneIds, momentIds], enabled: Boolean(joinedSceneIds.length && momentIds.length), queryFn: async () => { const { data, error } = await marketDb.from("moment_scene_links").select("moment_id,scene_id").in("scene_id", joinedSceneIds).in("moment_id", momentIds); if (error) throw error; return (data || []) as MomentSceneLinkRow[]; } });
  const joinedMomentIds = useMemo(() => new Set((sceneMomentLinks.isError || sceneMomentLinks.isLoading ? [] : sceneMomentLinks.data || []).map((link) => String(link.moment_id))), [sceneMomentLinks.data, sceneMomentLinks.isError, sceneMomentLinks.isLoading]);
  const membershipIds = useMemo(() => new Set(joinedSceneIds.map(String)), [joinedSceneIds]);

  const candidates = useMemo<ParticipantFeedItem[]>(() => {
    const now = Date.now();
    const localMoments = (moments.isError || moments.isLoading ? [] : moments.data?.moments || []).filter(moment => isCurrentLocalMoment(moment, city, now));
    const momentItems = localMoments.slice(0, 12).map(moment => {
      const date = memberMomentDate(moment, locale);
      return { id: String(moment.id), kind: "moment" as const, source: "canonical_moment_feed", title: moment.title, category: moment.category, subtitle: moment.description, imageUrl: moment.image_url, location: moment.venue_name || moment.location || webT("web.locationOnMoment"), startsAt: moment.starts_at, dateLabel: date, lifecycleLabel: moment.lifecycle === "upcoming" && date ? null : momentLifecycleLabel(moment.lifecycle), externalListing: isUnclaimedImportedMoment(moment), primaryAction: { label: webT("auth.open"), href: `/moments/${encodeURIComponent(moment.slug || moment.id)}`, state: "available" as const }, signals: { local: true, live: moment.lifecycle === "live", joinedScene: joinedMomentIds.has(String(moment.id)), startsAt: moment.starts_at, available: true } };
    });
    // Only the market-scoped canonical public offer endpoint supplies discoverable offers.
    // Personal access and claimed benefits remain on PromoCard / MemberJourneyGuide.
    const offerItems = (offers.isError || offers.isLoading ? [] : offers.data || []).filter(offer => directOfferEvidence(offer, now) === "available").map(offer => ({
      id: String(offer.id), kind: "offer" as const, source: "canonical_public_offers", title: offer.title, subtitle: offer.description, imageUrl: offerArtwork(offer.image_url), primaryAction: { label: webT("auth.open"), href: `/offers/${encodeURIComponent(offer.id)}`, state: "available" as const }, signals: { local: true, available: true, freshAt: offer.starts_at }
    }));
    const wantItems = (discoveries.isError || discoveries.isLoading ? [] : discoveries.data || []).filter(discovery => discovery.id && discovery.question?.trim()).map(discovery => ({
      id: String(discovery.id), kind: "want" as const, source: "listing_discovery_poll", title: discovery.question, subtitle: discovery.description, optionPreview: (discovery.options || []).map(option => option.text), primaryAction: { label: discovery.userVotedOptionId ? webT("web.view") : webT("findOrAsk.route.answer"), href: discovery.detailUrl || (discovery.slug ? `/discover/${encodeURIComponent(discovery.slug)}` : "/discover"), state: discovery.userVotedOptionId ? "completed" as const : "available" as const }, signals: { available: !discovery.userVotedOptionId }
    }));
    const dropItems = (drops.isError || drops.isLoading ? [] : drops.data || []).filter(drop => drop.id && drop.title?.trim() && drop.status === "active" && isCurrentWindow(drop.starts_at, drop.ends_at, now) && (!drop.linked_moment_id || localMoments.some(moment => moment.id === drop.linked_moment_id))).map(drop => ({
      id: String(drop.id), kind: "drop" as const, source: "content_distribution", title: drop.title, subtitle: drop.description, imageUrl: drop.content_distribution_assets?.find(asset => asset.status === "active" && asset.media_url)?.media_url || null, primaryAction: { label: webT("auth.open"), href: `/content-drops/${encodeURIComponent(drop.id)}`, state: "available" as const }, signals: { available: true, freshAt: drop.starts_at }
    }));
    // Protected public directory only. Unknown geography is browseable organic
    // discovery, never local inventory; explicitly remote tagged rows stay out.
    const contentItems = (organic.isError || organic.isLoading ? [] : organic.data || []).flatMap(item => {
      if (!isPublicDatedContent(item,now)) return [];
      const reach = organicContentMarket(item,city);
      if (reach === "remote") return [];
      return [{id:item.id,kind:"content" as const,source:"protected_public_content_directory",title:item.title,subtitle:item.description,imageUrl:safeOrganicPreview(item.media_url),category:item.category,sourceLabel:item.platform?.trim() || null,dateLabel:publicContentDate(item,locale),location:reach === "unlocated" ? webT("feed.contentLocationUnrecorded") : [item.city,item.country].filter(Boolean).join(", ") || item.location || null,primaryAction:{label:webT("auth.open"),href:publicContentHref(item.id),state:"available" as const},signals:{local:reach === "local",available:true,freshAt:item.posted_at}}];
    });
    const followedScenes = (sceneMemberships.isError || sceneMemberships.isLoading ? [] : sceneMemberships.data || []).flatMap(membership => membership.scenes?.status === "active" ? [membership.scenes] : []);
    const publicScenes = (scenes.isError || scenes.isLoading ? [] : scenes.data || []).filter(scene => scene.status === "active" && scene.visibility === "public" && matchesCityHub(scene, city));
    const sceneCandidates = [...new Map([...followedScenes, ...publicScenes].map(scene => [scene.id, scene])).values()];
    const sceneItems = sceneCandidates.filter(scene => scene.id && scene.slug && scene.title?.trim()).map(scene => {
      const joined = membershipIds.has(String(scene.id));
      return { id: String(scene.id), kind: "scene" as const, source: "scenes", title: scene.title, subtitle: scene.metadata?.tagline || scene.description, imageUrl: scene.image_url, location: [scene.city, scene.country].filter(Boolean).join(", ") || null, primaryAction: { label: joined ? webT("promorangPresentsPage.enter") : webT("auth.open"), href: `/scenes/${encodeURIComponent(scene.slug)}`, state: joined ? "joined" as const : "available" as const }, signals: { local: matchesCityHub(scene, city), joinedScene: joined, freshAt: scene.updated_at } };
    });
    return [...new Map([...momentItems, ...offerItems, ...wantItems, ...dropItems, ...sceneItems, ...contentItems].map(item => [`${item.kind}:${item.id}`, item])).values()];
  }, [city, discoveries.data, discoveries.isError, discoveries.isLoading, drops.data, drops.isError, drops.isLoading, joinedMomentIds, membershipIds, moments.data?.moments, moments.isError, moments.isLoading, offers.data, offers.isError, offers.isLoading, organic.data, organic.isError, organic.isLoading, scenes.data, scenes.isError, scenes.isLoading, sceneMemberships.data, sceneMemberships.isError, sceneMemberships.isLoading, locale, webT]);

  const feedItems = useMemo(() => rankParticipantFeed(candidates.filter(item => selected === "all" || item.kind === selected), { limit: 12, maxConsecutive: unifiedHome ? 1 : 2 }), [candidates, selected, unifiedHome]);
  useEffect(() => { if (!feedItems.length || feedImpressionSent.current) return; feedImpressionSent.current = true; void trackGrowthEvent({ eventName: "participant_feed_impression", journey: "participant", stage: "acquired", entityType: "participant_feed", properties: { city: city.name, itemCount: feedItems.length, composition: feedItems.map(item => item.kind) } }); }, [city.name, feedItems]);

  // Source state belongs to the selected category, not the whole feed. A failed
  // source cannot supply stale candidates or falsely turn successful siblings empty.
  const relevant = selected === "all" ? [moments, offers, drops, organic, discoveries, scenes, sceneMemberships, sceneMomentLinks] :
    selected === "moment" ? [moments] : selected === "offer" ? [offers] : selected === "drop" ? [drops, moments] : selected === "scene" ? [scenes, sceneMemberships] : selected === "want" ? [discoveries] : selected === "content" ? [organic] : [];
  const isLoading = relevant.some(query => query.isLoading);
  const hasError = relevant.some(query => query.isError);
  const offerUnknown = (selected === "all" || selected === "offer") && !offers.isError && !offers.isLoading &&
    (offers.data || []).some(offer => directOfferEvidence(offer, Date.now()) === "unknown");
  const failed = relevant.filter(query => query.isError);
  const retrying = failed.some(query => query.isFetching);
  if (!feedItems.length && !isLoading && !hasError && !showEmpty) return null;
  const sourceNotice = hasError || offerUnknown ? <p role="status" className="participation-feed-notice">{webT(hasError ? selected === "content" ? "feed.contentReadError" : unifiedHome ? "feed.sourceUnavailable" : "compression.refreshError" : "feed.offerUnknown")} {unifiedHome && hasError ? <button type="button" disabled={retrying} onClick={() => failed.forEach(query => void query.refetch?.())}>{webT(retrying ? "common.tryingAgain" : "feed.retry")}</button> : null}</p> : null;

  return (
    <section aria-labelledby="movement-feed-title" className={`pr-mobile-feed participation-surface participation-feed${unifiedHome ? " participation-feed--unified" : ""}`}>
      <header className="participation-feed-heading"><div>{!unifiedHome ? <p>{webT("lens.today")} · {city.name}</p> : null}<h2 id="movement-feed-title">{unifiedHome ? webT("feed.heading") : webT("clarity.seeWhatsMoving", {market:city.name})}</h2></div><Link to="/discover" className="participation-feed-link">{webT("publicHome.navExplore")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></header>
      {unifiedHome ? <FeedTypeControls selected={selected} onChange={setFilter} /> : null}
      {!unifiedHome || !feedItems.length ? sourceNotice : null}
      {isLoading && !feedItems.length ? <div role="status" aria-label={webT("common.loading")} className="participation-feed-loading"><span aria-hidden="true" /><span aria-hidden="true" /></div> : null}
      {feedItems.length ? <div className="pr-mobile-feed-stream participation-feed-list">{feedItems.flatMap((item, index) => {
        const card = <div key={`${item.kind}-${item.id}`} className={"min-w-0" + (item.kind === "moment" || ((item.kind === "content" || item.kind === "drop" || item.kind === "offer") && Boolean(item.imageUrl)) ? " participation-feed-artwork-cell" : "")}><FeedCard item={item} unifiedHome={unifiedHome} /></div>;
        return unifiedHome && (afterInitial || sourceNotice) && index === Math.min(1,feedItems.length-1) ? [card, <div key="member-next" className="participation-feed-next">{sourceNotice}{afterInitial}</div>] : index === 3 && !searchAbove ? [card, <FindOrAskCard key="find-or-ask" city={city.name} />] : [card];
      })}{feedItems.length < 4 && !searchAbove ? <FindOrAskCard city={city.name} /> : null}</div> : !isLoading && !hasError && !offerUnknown ? <div className="participation-feed-empty" role="status"><h3>{webT(selected === "all" ? "release.82" : "feed.emptyType")}</h3>{selected === "all" ? <p>{webT("compression.newRequestCopy")}</p> : null}<div>{searchAbove ? <Link to="/discover" className="participation-feed-link">{webT("publicHome.browseDiscoveries")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link> : <FindOrAskEntry source="home" city={city.name} compact className="max-w-xl" />}</div></div> : null}
      {!feedItems.length && afterInitial ? <div className="participation-feed-next">{afterInitial}</div> : null}
      <div className="participation-feed-footer"><Link to="/card" className="participation-feed-link"><Gift className="h-4 w-4" aria-hidden="true" />{webT("card.eyebrow")}</Link><Link to="/earn" className="participation-feed-link"><Rocket className="h-4 w-4" aria-hidden="true" />{webT("common.earn")}</Link></div>
    </section>
  );
}
