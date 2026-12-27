import { MomentPieceAllocation } from "@/components/participation/PieceAllocationEvidence";
import { MomentActions } from "@/pages/Growth";
import { BrandImage } from "@/components/media/BrandImage";
import { currentUiLocale } from "@/i18n/geo-locale";
import { translate, useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useState } from "react";
import { SaveButton } from "@/components/SaveButton";
import { externalEventPlanCopy } from "@/i18n/external-event-plan-copy";
import { isUnclaimedImportedMoment } from "@/lib/imported-listing-claims";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, CalendarDays, Clock, Gift, MapPin, Share2, Users, WalletCards } from "lucide-react";
import SEO from "@/components/SEO";
import { seoText } from "@/i18n/seo-copy";
import { generateEventSchema } from "@/lib/seo-schemas";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { CurrentArc } from "@/components/marketing/MarketingPhysics";
import { momentLifecycleLabel, type CanonicalMoment } from "@/services/moment-feed";
import { DEFAULT_SITE_URL, getSiteUrl } from "@/lib/discovery";
import { ImportedMomentClaim } from "./ImportedMomentClaim";
import { ImportedEventSource } from "./ImportedEventSource";
import { importedListingCopy } from "@/i18n/imported-listing-copy";
import { getPublicMomentDetail } from "@/services/public-moment-detail";

function formatDate(value?: string | null, timezone?: string | null, dateOnly = false) {
  if (!value) return translate("web.timeOnMoment");
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return translate("web.timeOnMoment");
  return new Intl.DateTimeFormat(currentUiLocale(), { weekday: "short", month: "short", day: "numeric", ...(dateOnly ? {} : { hour: "numeric", minute: "2-digit", timeZoneName: "short" }), timeZone: timezone || undefined }).format(date);
}

function MomentCard({ moment }: { moment: CanonicalMoment }) {
  const { t: webT, formatNumber } = useWebI18n();
  return <Link to={`/moments/${moment.slug || moment.id}`} className="public-object-related group">
    <div className="public-object-related__media"><BrandImage selectionKey={moment.id} src={moment.image_url} category={moment.category} title={moment.title} description={moment.description} kind="moment" /><span>{momentLifecycleLabel(moment.lifecycle)}</span></div>
    <div className="p-4"><p className="text-[9px] font-black uppercase tracking-[.14em] text-orange-300">{moment.category || webT("promoShare.typeMoment")}</p><h3 className="mt-2 text-xl font-black leading-tight">{moment.title}</h3><p className="mt-2 flex items-start gap-1.5 text-[11px] text-white/45"><MapPin className="mt-0.5 h-3 w-3 shrink-0 text-orange-400" />{moment.venue_name || moment.location || webT("web.locationOnMoment")}</p></div>
  </Link>;
}

export function PublicMomentDetail({ signedIn = false }: { signedIn?: boolean } = {}) {
  const { t: webT, formatNumber, locale } = useWebI18n();
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "manual">("idle");
  const { id } = useParams<{ id: string }>();
  const query = useCanonicalMomentFeed();
  const moments = query.data?.moments || [];
  const feedMoment = moments.find((item) => item.id === id || item.slug === id) || null;
  const detail = useQuery({ queryKey: ["public-moment-detail", id], queryFn: () => getPublicMomentDetail(id!), enabled: Boolean(id && !feedMoment && !query.isLoading), retry: 1 });
  const moment = feedMoment || detail.data || null;

  if (query.isLoading || (!feedMoment && detail.isLoading)) return <main className="grid min-h-screen place-items-center bg-[#050505] text-white"><div className="h-9 w-9 animate-spin rounded-full border-2 border-orange-500 border-t-transparent" /></main>;
  if (!moment) return <main className="grid min-h-screen place-items-center bg-[#050505] px-6 text-center text-white"><SEO title={seoText("momentUnavailable")} description={seoText("browseCurrent")} noindex /><div className="max-w-xl"><CalendarDays className="mx-auto h-9 w-9 text-orange-400" /><h1 className="mt-5 text-4xl font-black">{(query.isError || detail.isError) ? webT("web.momentUnavailable") : webT("web.notCurrentMoment")}</h1><p className="mt-3 text-sm leading-6 text-white/50">{(query.isError || detail.isError) ? webT("web.momentLoadError") : webT("web.momentLinkError")}</p><Link to="/discover/moments" className="mt-6 inline-flex items-center gap-2 font-black text-orange-300"><ArrowLeft className="h-4 w-4" />{webT("momentRecord.browseMoments")}</Link></div></main>;


  const href = `/moments/${moment.slug || moment.id}`;
  const authHref = `/auth?mode=signup&next=${encodeURIComponent(href)}`;
  const planAuthHref = `/auth?mode=login&next=${encodeURIComponent(href)}`;
  const related = moments.filter((item) => item.id !== moment.id && (item.category === moment.category || (item.location && item.location === moment.location) || (item.venue_name && item.venue_name === moment.venue_name))).slice(0, 4);
  const more = moments.filter((item) => item.id !== moment.id && !related.some((r) => r.id === item.id)).slice(0, 4);
  const hostId = moment.host_id || moment.organizer_id || null;
  const isImportedListing = moment.content_origin === "imported" || moment.content_origin === "scraped";
  const isExternalPlan = isUnclaimedImportedMoment(moment);
  const planCopy = externalEventPlanCopy[locale];
  const linkedBrands = (moment.associated_brands || []).filter((brand) => brand.slug);
  const linkedOffers = moment.associated_offers || [];
  const primaryOffer = linkedOffers[0] || null;
  const hasRelationships = Boolean(moment.venue_slug || moment.scene_slug || hostId || (!isExternalPlan && (linkedBrands.length || linkedOffers.length)));
  const shareUrl = DEFAULT_SITE_URL + href;
  const copyLink = async () => {
    try {
      if (!navigator.clipboard?.writeText) { setShareStatus("manual"); return; }
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus("copied");
    } catch { setShareStatus("manual"); }
  };
  const share = async () => {
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ title: moment.title, text: moment.description || undefined, url: shareUrl }); }
    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) await copyLink(); }
  };

  return <main className={`marketing-cinematic public-object-page public-moment-type min-h-screen bg-[#050505] text-white ${isExternalPlan ? "public-moment-entry--external" : ""}`}>
    <SEO title={moment.title} description={moment.description || webT("web.momentSeo", { title: moment.title })} image={moment.image_url || undefined} url={getSiteUrl(href)} noindex={moment.lifecycle === "recently_ended"} schema={moment.lifecycle === "recently_ended" ? undefined : generateEventSchema(moment)} />

    <section className="public-object-hero border-b border-white/10 px-4 pb-7 pt-5 sm:px-6 md:pb-10 md:pt-9">
      {!isExternalPlan && <CurrentArc variant="hero" className="marketing-hero-current" />}
      <div className="relative mx-auto max-w-[1440px]">
        <div className="moment-entry-toolbar mb-5 flex items-center justify-between"><Link to="/discover/moments" className="inline-flex min-h-12 items-center gap-2 text-xs font-semibold text-white/70 hover:text-white"><ArrowLeft className="h-4 w-4" />{webT("web.allMoments")}</Link><button type="button" aria-label={webT("web.shareMoment")} onClick={() => void share()} className="grid h-12 w-12 place-items-center text-white/70 hover:text-white"><Share2 className="h-4 w-4" /></button></div>
        <div className="moment-entry-layout">
          <div className="public-object-hero__media moment-entry-media"><BrandImage selectionKey={moment.id} src={moment.image_url} category={moment.category} title={moment.title} description={moment.description} kind="moment" loading="eager" />{!isExternalPlan && <span className="public-object-hero__state">{momentLifecycleLabel(moment.lifecycle)}</span>}</div>
          <div className="moment-entry-facts">
            <p className="editorial-category text-orange-300">{moment.category || webT("promoShare.typeMoment")}{isExternalPlan && moment.lifecycle !== "upcoming" ? <span> · {momentLifecycleLabel(moment.lifecycle)}</span> : null}</p>
            <h1 className="editorial-moment-title moment-entry-title mt-2 font-bold">{moment.title}</h1>
            <div className="mt-4 grid gap-2 text-sm font-medium tabular-nums text-white/75">
              <span className="flex items-start gap-2"><CalendarDays className="mt-0.5 h-4 w-4 text-orange-400" />{formatDate(moment.starts_at, moment.recurrence_timezone || moment.timezone, moment.schedule_precision === "date")}</span>
              <span className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-orange-400" />{moment.venue_name || moment.location || webT("web.locationOnMoment")}</span>
              {!isExternalPlan && moment.participant_count > 0 ? <span className="flex items-center gap-2"><Users className="h-4 w-4 text-orange-400" />{webT(moment.participant_count === 1 ? "web.participantOne" : "web.participantCount", { count: formatNumber(moment.participant_count) })}</span> : null}
            </div>
            <MomentPieceAllocation moment={moment} />
          </div>
          <aside className="moment-entry-action">
            {isImportedListing ? <><ImportedEventSource sourceUrl={moment.external_source_url} compact={isExternalPlan} />
              {isExternalPlan ? <section className="editorial-plan mt-4 space-y-2" aria-label={planCopy.plan}>
                <p className="editorial-support text-white/75">{planCopy.sourceStatus}</p>
                {signedIn ? <><SaveButton momentId={moment.id} variant="full" labels={{ save: planCopy.plan, saved: planCopy.saved }} /><Link to="/saved" className="block min-h-11 text-xs font-bold text-orange-300 underline">{planCopy.seePlans}</Link></> : <Link to={planAuthHref} className="inline-flex min-h-11 items-center text-sm font-semibold text-orange-300 underline">{planCopy.saveSignIn}</Link>}
                <p className="editorial-support text-white/75">{planCopy.planNotice}</p>
                <button type="button" onClick={() => void copyLink()} className="min-h-11 text-sm font-semibold text-orange-300 underline">{planCopy.copyLink}</button>
                {shareStatus === "copied" ? <p role="status" className="text-xs text-white/65">{planCopy.copied}</p> : shareStatus === "manual" ? <label className="block text-xs text-white/65">{planCopy.copyFallback}<input readOnly value={shareUrl} className="mt-2 w-full border border-white/25 bg-black px-2 py-2" onFocus={e => e.currentTarget.select()} /></label> : null}
              </section> : <Link to={authHref} className="mt-4 inline-flex min-h-11 items-center text-xs font-bold text-orange-300 underline">{importedListingCopy[locale].signIn}</Link>}
            </> : <>
            <p className="editorial-category text-orange-300">{webT("event.getIn")}</p>
            <h2 className="mt-3 text-2xl font-black">{primaryOffer?.title || webT("web.keepPlace")}</h2>
            {moment.reward ? <div className="mt-5 border border-orange-400/25 bg-orange-500/[.08] p-4"><p className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[.14em] text-orange-300"><Gift className="h-3.5 w-3.5" />{webT("web.accessPerk")}</p><p className="mt-2 text-sm font-bold text-white/78">{moment.reward}</p></div> : null}
            <MomentActions id={moment.id} fallback={primaryOffer ? <Link to={`/offers/${primaryOffer.id}`} className="mt-5 inline-flex min-h-12 w-full items-center justify-between bg-orange-500 px-5 text-xs font-black uppercase tracking-[.08em] text-black">{webT("web.openOffer")} <ArrowRight className="h-4 w-4" /></Link> : null} />
            <Link to={authHref} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-300 underline">{webT("web.keepOnCard")} <ArrowRight className="h-4 w-4" /></Link>
            <p className="mt-3 text-[10px] leading-5 text-white/35">{webT("web.keepExplanation")}</p>
            </>}
            <ImportedMomentClaim moment={moment} />
          </aside>
        </div>
      </div>
    </section>

    <nav className="public-object-tabs border-b border-white/10 bg-black/92 px-5 sm:px-6"><div className="mx-auto flex max-w-[1440px] gap-6 overflow-x-auto py-2 text-sm font-medium text-white/75 [&>a]:inline-flex [&>a]:min-h-11 [&>a]:shrink-0 [&>a]:items-center"><a href="#about" className="text-orange-300">{webT("launch.about")}</a>{!isExternalPlan && moment.reward ? <a href="#access">{webT("web.access")}</a> : null}<a href="#place">{webT("launch.place")}</a>{hasRelationships ? <a href="#around">{webT("web.around")}</a> : null}{related.length ? <a href="#related">{webT("web.related")}</a> : null}<a href="#more">{webT("web.moreMoments")}</a></div></nav>

    <section id="about" className="px-5 py-14 sm:px-6 md:py-20"><div className="mx-auto grid max-w-[1180px] gap-10 lg:grid-cols-[1fr_.75fr]">
      <div><p className="marketing-kicker">{webT("launch.about")}</p><h2 className="mt-3 text-4xl font-black">{webT("web.whatToKnow")}</h2><p className="editorial-reading mt-3 text-white/75">{moment.description || webT("web.checkMomentDetails")}</p>{!isExternalPlan && moment.associated_brand_names?.length ? <p className="mt-5 text-xs text-white/42">{webT("web.associated")} {moment.associated_brand_names.join(" · ")}</p> : null}</div>
      {moment.venue_slug ? <Link id="place" to={`/venues/${moment.venue_slug}`} className="group border border-white/10 bg-white/[.025] p-6 transition hover:border-orange-400/35"><p className="text-[9px] font-black uppercase tracking-[.15em] text-orange-300">{webT("web.happeningHere")}</p><div className="mt-3 flex items-center justify-between gap-4"><h3 className="text-2xl font-black">{moment.venue_name || moment.location || webT("web.locationOnMoment")}</h3><ArrowRight className="h-5 w-5 text-white/30 transition group-hover:text-orange-300" /></div><p className="mt-4 flex items-center gap-2 text-sm text-white/55"><Clock className="h-4 w-4 text-orange-400" />{formatDate(moment.starts_at, moment.recurrence_timezone || moment.timezone, moment.schedule_precision === "date")}</p>{moment.ends_at ? <p className="mt-2 text-sm tabular-nums text-white/70">{webT("offerStudio.endsLabel")} {formatDate(moment.ends_at, moment.recurrence_timezone || moment.timezone, moment.schedule_precision === "date")}</p> : null}</Link> : <div id="place" className="border border-white/10 bg-white/[.025] p-6"><p className="text-[9px] font-black uppercase tracking-[.15em] text-orange-300">{webT("web.placeTime")}</p><h3 className="mt-3 text-2xl font-black">{moment.venue_name || moment.location || webT("web.locationOnMoment")}</h3><p className="mt-4 flex items-center gap-2 text-sm text-white/55"><Clock className="h-4 w-4 text-orange-400" />{formatDate(moment.starts_at, moment.recurrence_timezone || moment.timezone, moment.schedule_precision === "date")}</p>{moment.ends_at ? <p className="mt-2 text-sm tabular-nums text-white/70">{webT("offerStudio.endsLabel")} {formatDate(moment.ends_at, moment.recurrence_timezone || moment.timezone, moment.schedule_precision === "date")}</p> : null}</div>}
    </div></section>

    {!isExternalPlan && (moment.reward || primaryOffer) ? <section id="access" className="border-y border-white/10 bg-[#090909] px-5 py-14 sm:px-6"><div className="mx-auto max-w-[1180px]"><p className="marketing-kicker"><Gift className="h-3.5 w-3.5" /> {webT("web.access")}</p><div className="mt-5 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center"><div><h2 className="text-3xl font-black">{primaryOffer?.title || moment.reward}</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-white/48">{primaryOffer?.description || webT("web.openOfferDetails")}</p></div><MomentActions id={moment.id} fallback={<Link to={primaryOffer ? `/offers/${primaryOffer.id}` : authHref} className="inline-flex min-h-12 items-center gap-2 bg-orange-500 px-5 text-xs font-black uppercase tracking-[.08em] text-black">{primaryOffer ? webT("web.openOffer") : webT("momentDetail.signInToReserve")} <ArrowRight className="h-4 w-4" /></Link>} /></div></div></section> : null}

    {hasRelationships ? <section id="around" className="border-b border-white/10 px-5 py-14 sm:px-6 md:py-18"><div className="mx-auto max-w-[1180px]"><div className="marketing-section-head"><div><p className="marketing-kicker">{webT("web.aroundMoment")}</p><h2 className="mt-3 text-4xl font-black">{webT("web.exploreConnections")}</h2></div></div><div className="grid gap-3 md:grid-cols-3">{moment.venue_slug ? <Link to={`/venues/${moment.venue_slug}`} className="group border border-white/10 p-5 transition hover:border-orange-400/35"><p className="text-[9px] font-black uppercase tracking-[.14em] text-orange-300">{webT("web.happeningHere")}</p><h3 className="mt-3 text-xl font-black">{moment.venue_name || webT("web.openPlace")}</h3><div className="mt-5 flex items-center justify-between text-xs text-white/42"><span>{webT("launch.place")}</span><ArrowRight className="h-4 w-4 transition group-hover:text-orange-300" /></div></Link> : null}{moment.scene_slug ? <Link to={`/scenes/${moment.scene_slug}`} className="group border border-white/10 p-5 transition hover:border-orange-400/35"><p className="text-[9px] font-black uppercase tracking-[.14em] text-orange-300">{webT("web.inScene")}</p><h3 className="mt-3 text-xl font-black">{moment.scene_title || webT("web.openScene")}</h3><div className="mt-5 flex items-center justify-between text-xs text-white/42"><span>{webT("promoCardMoment.communityLabel")}</span><ArrowRight className="h-4 w-4 transition group-hover:text-orange-300" /></div></Link> : null}{hostId ? <Link to={`/profile/${hostId}`} className="group border border-white/10 p-5 transition hover:border-orange-400/35"><p className="text-[9px] font-black uppercase tracking-[.14em] text-orange-300">{webT("web.moreFromHost")}</p><h3 className="mt-3 text-xl font-black">{webT("web.openHost")}</h3><div className="mt-5 flex items-center justify-between text-xs text-white/42"><span>{webT("web.person")}</span><ArrowRight className="h-4 w-4 transition group-hover:text-orange-300" /></div></Link> : null}{!isExternalPlan && linkedOffers.map((offer) => <Link key={offer.id} to={`/offers/${offer.id}`} className="group border border-white/10 p-5 transition hover:border-orange-400/35"><p className="text-[9px] font-black uppercase tracking-[.14em] text-orange-300">{webT("web.availableWithMoment")}</p><h3 className="mt-3 text-xl font-black">{offer.title}</h3><div className="mt-5 flex items-center justify-between text-xs text-white/42"><span>{webT("coupon.offer")}</span><ArrowRight className="h-4 w-4 transition group-hover:text-orange-300" /></div></Link>)}{!isExternalPlan && linkedBrands.map((brand) => <Link key={brand.slug} to={`/brands/${brand.slug}`} className="group border border-white/10 p-5 transition hover:border-orange-400/35"><p className="text-[9px] font-black uppercase tracking-[.14em] text-orange-300">{webT("web.madePossible")}</p><h3 className="mt-3 text-xl font-black">{brand.name}</h3><div className="mt-5 flex items-center justify-between text-xs text-white/42"><span>{webT("lens.brand.workspace")}</span><ArrowRight className="h-4 w-4 transition group-hover:text-orange-300" /></div></Link>)}</div></div></section> : null}

    {related.length ? <section id="related" className="px-5 py-14 sm:px-6 md:py-20"><div className="mx-auto max-w-[1440px]"><div className="marketing-section-head"><div><p className="marketing-kicker">{webT("web.related")}</p><h2 className="mt-3 text-4xl font-black">{webT("web.moreAroundMoment")}</h2></div></div><div className="public-object-related-grid">{related.map((item) => <MomentCard key={item.id} moment={item} />)}</div></div></section> : null}

    <section id="more" className="border-t border-white/10 px-5 py-14 sm:px-6 md:py-20"><div className="mx-auto max-w-[1440px]"><div className="marketing-section-head"><div><p className="marketing-kicker">{webT("web.keepExploring")}</p><h2 className="mt-3 text-4xl font-black">{webT("web.otherMoments")}</h2></div><Link to="/discover/moments" className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.1em] text-orange-300">{webT("web.allMoments")} <ArrowRight className="h-4 w-4" /></Link></div>{more.length ? <div className="public-object-related-grid">{more.map((item) => <MomentCard key={item.id} moment={item} />)}</div> : <p className="text-sm text-white/45">{webT("web.noMoreMoments")}</p>}</div></section>

    {!isExternalPlan && <section className="border-t border-white/10 bg-[#090909] px-5 py-10 sm:px-6"><div className="mx-auto flex max-w-[1180px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[.15em] text-orange-300"><WalletCards className="h-3.5 w-3.5" />{webT("card.eyebrow")}</p><h2 className="mt-2 text-2xl font-black">{webT("web.rememberThis")}</h2><p className="mt-2 text-xs text-white/42">{webT("web.keepRelationship")}</p></div><Link to={authHref} className="inline-flex min-h-11 items-center gap-2 border border-orange-400/40 px-5 text-xs font-black uppercase tracking-[.08em] text-orange-300">{webT("web.keepMoment")} <ArrowRight className="h-4 w-4" /></Link></div></section>}
  </main>;
}
