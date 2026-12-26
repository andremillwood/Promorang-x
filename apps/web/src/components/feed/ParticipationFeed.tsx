import { BrandImage } from "@/components/media/BrandImage";
import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import type { Scene } from "@promorang/shared";
import { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Gift, MessageCircleQuestion, Radio, Rocket, Search, Store } from "lucide-react";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { useContentDrops } from "@/hooks/useContentDistribution";
import { useNearbyBenefits } from "@/hooks/usePeopleExperience";
import { useListingDiscoveryPolls } from "@/hooks/useListingDiscoveryPolls";
import { useScenes } from "@/hooks/useScenes";
import { useAuth } from "@/contexts/AuthContext";
import { useMarket } from "@/contexts/MarketContext";
import { FindOrAskEntry } from "@/components/discovery/FindOrAskEntry";
import { livePerkHref } from "@/components/perks/LivePerkCard";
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
  moment: "promoShare.typeMoment", offer: "findOrAsk.resultOffers", drop: "dashboard.contentDrop", want: "publicDiscover.guideWants", scene: "publicHome.scene", find_or_ask: "findOrAsk.entry",
};
const kindIcon = { moment: CalendarDays, offer: Store, drop: Rocket, want: MessageCircleQuestion, scene: Radio, find_or_ask: Search };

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

function FeedCard({ item }: { item: ParticipantFeedItem }) {
  const { t: webT } = useWebI18n();
  const ref = useCardImpression(item);
  const Icon = kindIcon[item.kind];
  // Flattened feed items lack independent allocation or provenance fields for
  // their counts and timestamps. Keep the real source destination; do not
  // promote legacy count/availability/engagement strings into scarcity claims.
  return (
    <div className="participant-feed-item participation-feed-row">
      <ParticipationLinkRow ref={ref} to={item.primaryAction.href} dataKind={item.kind} title={item.title}
        onClick={() => void trackGrowthEvent({ eventName: "participant_feed_card_open", journey: "participant", stage: "captured", entityType: item.kind, entityId: item.id, properties: { source: item.source, actionState: item.primaryAction.state, score: item.score } })}
        media={item.imageUrl ? <BrandImage selectionKey={item.id} src={item.imageUrl} category={item.category} title={item.title} description={item.subtitle} kind={item.kind} sizes="112px" /> : <span className="participation-feed-mark"><Icon size={28} aria-hidden="true" /></span>}
        metadata={<>{webT(kindLabel[item.kind])}{item.kind === "scene" && item.primaryAction.state === "joined" ? <> · {webT("activity.scene")}</> : null}{item.kind === "offer" && item.primaryAction.state === "claimed" ? <> · {webT("people.claimed")}</> : null}</>}
        context={<>{item.location ? <p>{item.location}</p> : null}{item.subtitle ? <p className="participation-feed-copy">{item.subtitle}</p> : null}{item.kind === "want" && item.optionPreview?.length ? <div className="participation-feed-options">{item.optionPreview.slice(0,2).map(option => <span key={option}>{option}</span>)}</div> : null}</>}
        actionLabel={webT("auth.open")} />
      <div className="participant-card-tools participation-feed-tools"><ParticipantShare title={item.title} href={item.primaryAction.href} /></div>
    </div>
  );
}

function FindOrAskCard({ city }: { city: string }) {
  const { t } = useWebI18n();
  return <article className="participation-feed-search"><Search className="h-5 w-5" aria-hidden="true" /><h3>{t("findOrAsk.entry")}</h3><p>{t("compression.newRequestCopy")}</p><FindOrAskEntry source="home" city={city} compact className="mt-4" /></article>;
}

export function ParticipationFeed({ searchAbove = false, omitMoments = false, showEmpty = true }: { searchAbove?: boolean; omitMoments?: boolean; showEmpty?: boolean } = {}) {
  const { t: webT } = useWebI18n();
  const { user } = useAuth();
  const { city } = useMarket();
  const moments = useCanonicalMomentFeed();
  const drops = useContentDrops("active");
  const nearby = useNearbyBenefits();
  const discoveries = useListingDiscoveryPolls(5);
  const scenes = useScenes({ city: city.id === "all-jamaica" ? undefined : city.name, limit: 6 });
  const feedImpressionSent = useRef(false);
  const sceneMemberships = useQuery<SceneMembershipRow[]>({ queryKey: ["movement-feed-scene-memberships", user?.id], enabled: Boolean(user?.id), queryFn: async () => { const { data, error } = await marketDb.from("scene_memberships").select("scene_id,membership_state,scenes(*)").eq("user_id", user!.id).eq("membership_state", "active"); if (error) throw error; return (data || []) as SceneMembershipRow[]; } });
  const joinedSceneIds = useMemo(() => (sceneMemberships.data || []).map((membership) => membership.scene_id), [sceneMemberships.data]);
  const momentIds = useMemo(() => (moments.data?.moments || []).map((moment) => moment.id).filter(Boolean), [moments.data?.moments]);
  const sceneMomentLinks = useQuery<MomentSceneLinkRow[]>({ queryKey: ["movement-feed-scene-moment-links", joinedSceneIds, momentIds], enabled: Boolean(joinedSceneIds.length && momentIds.length), queryFn: async () => { const { data, error } = await marketDb.from("moment_scene_links").select("moment_id,scene_id").in("scene_id", joinedSceneIds).in("moment_id", momentIds); if (error) throw error; return (data || []) as MomentSceneLinkRow[]; } });
  const joinedMomentIds = useMemo(() => new Set((sceneMomentLinks.data || []).map((link) => String(link.moment_id))), [sceneMomentLinks.data]);
  const membershipIds = useMemo(() => new Set(joinedSceneIds.map(String)), [joinedSceneIds]);
  const cityNeedle = city.name.toLowerCase();

  const feedItems = useMemo<ParticipantFeedItem[]>(() => {
    const momentItems = (omitMoments ? [] : moments.data?.moments || []).filter((moment) => moment.lifecycle !== "recently_ended" && matchesCityHub(moment, city)).slice(0, 6).map((moment) => { const location = moment.venue_name || moment.location || null; const local = !location || location.toLowerCase().includes(cityNeedle); return { id: String(moment.id), kind: "moment" as const, source: "canonical_moment_feed", title: moment.title, category: moment.category, subtitle: moment.description, imageUrl: moment.image_url, location, startsAt: moment.starts_at, primaryAction: { label: webT("auth.open"), href: `/moments/${moment.slug || moment.id}`, state: "available" as const }, signals: { local, joinedScene: joinedMomentIds.has(String(moment.id)), startsAt: moment.starts_at, available: true } }; });
    const offerItems = (nearby.data || []).slice(0, 4).map((perk) => { const remaining = perk.availableQuantity ?? perk.remainingQuantity ?? null; const claimed = Boolean(perk.redemption?.code || perk.redemption?.recorded || perk.fulfillmentState === "redeemed"); return { id: String(perk.id), kind: "offer" as const, source: "promocard_nearby", title: perk.title, category: perk.category, imageUrl: perk.imageUrl || perk.image_url || null, subtitle: perk.detail || perk.description, location: perk.locationLabel || perk.merchantName || perk.issuer?.name, availability: remaining === null ? null : `${remaining} left`, primaryAction: { label: claimed ? "Open card" : "See offer", href: livePerkHref(perk), state: claimed ? "claimed" as const : "available" as const }, signals: { local: perk.availability !== "anywhere", available: !claimed && (remaining === null || remaining > 0), freshAt: perk.expiresAt } }; });
    const wantItems = (discoveries.data || []).slice(0, 5).map((discovery) => ({ id: String(discovery.id), kind: "want" as const, source: "listing_discovery_poll", title: discovery.question, subtitle: discovery.description || "Add your voice to a real signal.", socialProof: `${discovery.totalVotes || 0} recorded response${discovery.totalVotes === 1 ? "" : "s"}`, optionPreview: (discovery.options || []).map((option) => option.text), primaryAction: { label: discovery.userVotedOptionId ? webT("web.view") : webT("findOrAsk.route.answer"), href: discovery.detailUrl || (discovery.slug ? `/discover/${discovery.slug}` : "/discover"), state: discovery.userVotedOptionId ? "completed" as const : "available" as const }, signals: { local: true, socialProof: discovery.totalVotes || 0, available: !discovery.userVotedOptionId } }));
    const dropItems = (drops.data || []).slice(0, 4).map((drop) => ({ id: String(drop.id), kind: "drop" as const, source: "content_distribution", title: drop.title, subtitle: drop.description, imageUrl: drop.content_distribution_assets?.find((asset) => asset.media_url)?.media_url || null, startsAt: drop.starts_at, primaryAction: { label: webT("auth.open"), href: `/content-drops/${drop.id}`, state: "available" as const }, signals: { startsAt: drop.starts_at, available: true, freshAt: drop.starts_at } }));
    const followedScenes = (sceneMemberships.data || []).flatMap((membership) => membership.scenes?.status === "active" ? [membership.scenes] : []);
    const sceneCandidates = [...new Map([...followedScenes, ...(scenes.data || [])].map((scene) => [scene.id, scene])).values()];
    const sceneItems = sceneCandidates.map((scene) => { const joined = membershipIds.has(String(scene.id)); return { id: String(scene.id), kind: "scene" as const, source: "scenes", title: scene.title, subtitle: scene.metadata?.tagline || scene.description || (joined ? "See what your people are moving." : "Join the people shaping what happens next."), imageUrl: scene.image_url, location: [scene.city, scene.country].filter(Boolean).join(", ") || null, primaryAction: { label: joined ? webT("promorangPresentsPage.enter") : "See Scene", href: `/scenes/${scene.slug}`, state: joined ? "joined" as const : "available" as const }, signals: { local: !scene.city || scene.city.toLowerCase().includes(cityNeedle), joinedScene: joined, freshAt: scene.updated_at } }; });
    return rankParticipantFeed([...momentItems, ...offerItems, ...wantItems, ...dropItems, ...sceneItems], { limit: 11 });
  }, [city, cityNeedle, omitMoments, discoveries.data, drops.data, joinedMomentIds, membershipIds, moments.data?.moments, nearby.data, scenes.data, sceneMemberships.data, webT]);

  useEffect(() => { if (!feedItems.length || feedImpressionSent.current) return; feedImpressionSent.current = true; void trackGrowthEvent({ eventName: "participant_feed_impression", journey: "participant", stage: "acquired", entityType: "participant_feed", properties: { city: city.name, itemCount: feedItems.length, composition: feedItems.map((item) => item.kind) } }); }, [city.name, feedItems]);

  const isLoading = moments.isLoading || drops.isLoading || nearby.isLoading || discoveries.isLoading || scenes.isLoading || sceneMemberships.isLoading || sceneMomentLinks.isLoading;
  const hasError = moments.isError || drops.isError || nearby.isError || discoveries.isError || scenes.isError || sceneMemberships.isError || sceneMomentLinks.isError;
  if (!feedItems.length && !isLoading && !hasError && !showEmpty) return null;

  return (
    <section aria-labelledby="movement-feed-title" className="pr-mobile-feed participation-surface participation-feed">
      <header className="participation-feed-heading"><div><p>{webT("lens.today")} · {city.name}</p><h2 id="movement-feed-title">{webT("clarity.seeWhatsMoving", {market:city.name})}</h2></div><Link to="/discover" className="participation-feed-link">{webT("publicHome.navExplore")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></header>
      {hasError ? <p role="status" className="participation-feed-notice">{webT("compression.refreshError")}</p> : null}
      {isLoading && !feedItems.length ? <div role="status" aria-label={webT("common.loading")} className="participation-feed-loading"><span aria-hidden="true" /><span aria-hidden="true" /></div> : null}
      {feedItems.length ? <div className="pr-mobile-feed-stream participation-feed-list">{feedItems.flatMap((item, index) => {
        const card = <div key={`${item.kind}-${item.id}`} className="min-w-0"><FeedCard item={item} /></div>;
        return index === 3 && !searchAbove ? [card, <FindOrAskCard key="find-or-ask" city={city.name} />] : [card];
      })}{feedItems.length < 4 && !searchAbove ? <FindOrAskCard city={city.name} /> : null}</div> : !isLoading && !hasError ? <div className="participation-feed-empty" role="status"><h3>{webT("release.82")}</h3><p>{webT("compression.newRequestCopy")}</p><div>{searchAbove ? <Link to="/discover" className="participation-feed-link">{webT("publicHome.browseDiscoveries")}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link> : <FindOrAskEntry source="home" city={city.name} compact className="max-w-xl" />}</div></div> : null}
      <div className="participation-feed-footer"><Link to="/card" className="participation-feed-link"><Gift className="h-4 w-4" aria-hidden="true" />{webT("card.eyebrow")}</Link><Link to="/earn" className="participation-feed-link"><Rocket className="h-4 w-4" aria-hidden="true" />{webT("common.earn")}</Link></div>
    </section>
  );
}
