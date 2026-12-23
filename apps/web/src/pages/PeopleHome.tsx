import { useLocalizedText } from "@/i18n/I18nContext";
import { PromoCardActivity } from "@/components/promocard/PromoCardPresence";
import { BrandImage } from "@/components/media/BrandImage";
import { SaveButton } from "@/components/SaveButton";
import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { currentUiLocale } from "@/i18n/geo-locale";
import { useState } from "react";
import type { TranslationKey } from "@/i18n/translations";
import { Archive, ArrowRight, CalendarDays, Dumbbell, MapPin, MoonStar, Music2, Palette, Radio, ShieldCheck, UtensilsCrossed, Users } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  firstGivenName,
  getStakeholderLens,
  resolvePromoCardFace,
  resolveStakeholderHomeMove,
  resolveWorldInvitation,
} from "@promorang/shared";
import { useI18n } from "@/i18n/I18nContext";
import { localizeLens, localizedGreeting } from "@/i18n/localize";
import { useMarket } from "@/contexts/MarketContext";
import { matchesCityHub } from "@/lib/city-hubs";
import "./PeopleHome.css";
import { useAuth } from "@/contexts/AuthContext";
import { useExperienceHome } from "@/hooks/usePeopleExperience";
import { useExperiencePath } from "@/hooks/useExperiencePath";
import { ExperienceShell, ExperienceLoading, QuietEmpty, WorldInvitationCard } from "@/components/people/ExperienceShell";
import { StakeholderPutInPass, StakeholderSetupPlaybook } from "@/components/people/StakeholderLoop";
import { PaperReceipt, PromoCardFace, TicketPass } from "@/components/promorang/SignatureObjects";
import { ParticipationEconomy } from "@/components/promorang/ParticipationEconomy";
import { ConsequenceReceipt } from "@/components/promorang/ConsequenceReceipt";
import { DiscoveryDemandInbox } from "@/components/discovery/DiscoveryDemandInbox";
import { resolveDemandRole } from "@/lib/discovery-demand";
import { LiveLoopActions } from "@/components/promocard/LiveLoopActions";
import { LiveReleaseSignal } from "@/components/content/LiveReleaseSignal";
import { ParticipationFeed } from "@/components/feed/ParticipationFeed";
import { FindOrAskDemandRail } from "@/components/discovery/FindOrAskDemandRail";
import { FindOrAskEntry } from "@/components/discovery/FindOrAskEntry";
import { useContentDrops } from "@/hooks/useContentDistribution";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { momentLifecycleLabel } from "@/services/moment-feed";
import { completedStakeholderActionIds } from "@/lib/stakeholder-action-progress";
import participantCityHero from "@/assets/public-home-nightlife-hero.jpg";
import heroMoments from "@/assets/hero-moments.jpg";
import jazzNight from "@/assets/moments/jazz-night.jpg";
import cookingClass from "@/assets/moments/cooking-class.jpg";
import streetArt from "@/assets/moments/street-art.jpg";
import hiking from "@/assets/moments/hiking.jpg";
import boardGames from "@/assets/moments/board-games.jpg";
import openMic from "@/assets/moments/open-mic.jpg";
import coffeeCode from "@/assets/moments/coffee-code.jpg";
import concert from "@/assets/moment-concert.jpg";

const money = (value: number) => value ? `J$${Math.round(value).toLocaleString(currentUiLocale())}` : "J$0";
const OPERATOR_GUIDE_OPEN_KEY = "promorang.operator-guide-open";
const operatorGuideStartsOpen = () => {
  try {
    return typeof window !== "undefined" && window.localStorage.getItem(OPERATOR_GUIDE_OPEN_KEY) === "1";
  } catch {
    return false;
  }
};
const PREVIEW_ROLES = ["participant", "creator", "host", "merchant", "brand"] as const;
const vibeTracks = [
  { key: "music", label: "Music", icon: Music2, image: jazzNight, href: "/discover?tab=moments&category=music" },
  { key: "nightlife", label: "Nightlife", icon: MoonStar, image: heroMoments, href: "/discover?tab=moments&category=nightlife" },
  { key: "food", label: "Food", icon: UtensilsCrossed, image: cookingClass, href: "/discover?tab=moments&category=food" },
  { key: "creative", label: "Creative", icon: Palette, image: streetArt, href: "/discover?tab=content" },
  { key: "wellness", label: "Fitness", icon: Dumbbell, image: hiking, href: "/discover?tab=moments&category=wellness" },
  { key: "social", label: "Social", icon: Users, image: boardGames, href: "/discover?tab=moments&category=social" },
];

const stakeholderStages: Record<string, { kicker: string; title: string; cardLine: string; image: string }> = {
  creator: {
    kicker: "Release → movement → attributed consequence",
    title: "Turn a release into a real move.",
    cardLine: "The card your distribution helps fill",
    image: openMic,
  },
  host: {
    kicker: "Moment → arrival → verified room",
    title: "Make the room worth showing up for.",
    cardLine: "The pass your guests carry to the door",
    image: jazzNight,
  },
  merchant: {
    kicker: "Inventory → PromoCard → validated use",
    title: "Put something real on the card.",
    cardLine: "The card customers present at your counter",
    image: coffeeCode,
  },
  brand: {
    kicker: "Funding → action → evidence",
    title: "Fund action you can prove.",
    cardLine: "The member face of the value you funded",
    image: concert,
  },
};

const imageForMoment = (moment: { image_url?: string | null; image?: string | null; banner_image_url?: string | null } | null) => moment?.image_url || moment?.image || moment?.banner_image_url || null;

export default function PeopleHome() {
  const localizedText = useLocalizedText();
  const { t: webT } = useI18n();
  const [operatorGuideOpen, setOperatorGuideOpen] = useState(operatorGuideStartsOpen);
  const { t, locale } = useI18n();
  const { user, profile, activeRole, roles } = useAuth();
  const workspaceRoles = (roles || []).filter((role) => ["host", "creator", "merchant", "brand", "agency", "admin"].includes(role));
  const { city } = useMarket();
  const home = useExperienceHome();
  const momentFeed = useCanonicalMomentFeed();
  const contentDrops = useContentDrops("active");
  const releaseDrops = contentDrops.data || [];
  const to = useExperiencePath();
  const location = useLocation();
  const [params] = useSearchParams();
  const previewRole = params.get("role");
  const data = home.data;
  const world = data?.world;
  const invitation = world?.invitation || world?.worldSystem?.invitation || resolveWorldInvitation({
    identityLine: world?.identity?.line,
    hasLiveMoment: Boolean(world?.currentMove?.href && String(world.currentMove.href).includes("/moments/")),
    nextHref: world?.currentMove?.href || "/discover",
  });
  const givenName = firstGivenName({
    displayName: data?.givenName || data?.name,
    fullName: profile?.full_name || profile?.display_name || user?.user_metadata?.full_name || user?.user_metadata?.name,
    username: profile?.username || user?.user_metadata?.user_name || user?.user_metadata?.preferred_username,
    email: user?.email,
    fallback: "there",
  });
  const role = data?.role || (["creator", "host", "promoter", "merchant", "brand"].includes(String(activeRole)) ? "contributor" : "member");
  const lensRole = previewRole || activeRole || role;
  const lens = localizeLens(getStakeholderLens(lensRole), t);
  const isMemberWorkspace = lens.role === "participant";
  const isPreview = location.pathname.startsWith("/app-preview");
  const greeting = localizedGreeting(givenName, t);
  const description = lens.promise;
  const perksGiven = Number(data?.outcomes?.ledger?.perksGiven || 0);
  const nextMove = resolveStakeholderHomeMove(lensRole, {
    perksGiven,
    communities: data?.communities?.length || 0,
    cardPerks: Number(data?.outcomes?.ledger?.cardPerks || data?.card?.perks?.length || 0),
    hasInventory: Boolean(data?.outcomes?.suppliesInventory),
  });
  const hasMovement = Boolean(Number(data?.people || 0) || Number(data?.happening || 0) || Number(data?.earned || 0) || perksGiven || Number(data?.outcomes?.ledger?.perksClaimed || 0));
  const evidenceMatchesLens = !isPreview || getStakeholderLens(activeRole).role === lens.role;
  const evidencedActionIds = completedStakeholderActionIds(lens.role, {
    evidenceMatchesRole: evidenceMatchesLens,
    suppliesInventory: Boolean(data?.outcomes?.suppliesInventory),
    perksGiven,
    cardPerks: Number(data?.outcomes?.ledger?.cardPerks || 0),
    verifiedActions: Number(data?.happening || 0),
  });
  const ticker = lens.role !== "participant" && Number(data?.happening || 0)
    ? t(Number(data?.happening || 0) === 1 ? "people.showedWeekOne" : "people.showedWeekMany", { count: data?.happening || 0 })
    : Number(data?.peopleThisMonth || 0)
      ? t("people.peopleThisMonth", { count: data.peopleThisMonth })
      : lens.ticker;

  if (home.isLoading) {
    return <ExperienceShell title={greeting} seoTitle={t("people.homeSeo")} description={description}><ExperienceLoading label={t("people.homeLoad")} /></ExperienceShell>;
  }

  if (!data && home.isError) {
    return (
      <ExperienceShell title={t("people.homeFallbackTitle")} eyebrow="PROMORANG">
        <QuietEmpty title={t("people.homeErrorTitle")} copy={t("people.homeErrorCopy")} action={<button type="button" disabled={home.isFetching} onClick={() => void home.refetch()} className="pr-world-primary disabled:opacity-50">{home.isFetching ? t("common.tryingAgain") : t("common.tryAgain")}</button>} />
      </ExperienceShell>
    );
  }

  const cardFace = resolvePromoCardFace({
    holder: givenName === "there" ? t("people.yourCard") : givenName,
    useThis: data?.card?.useThis,
    nearbyCount: data?.card?.nearby?.length || 0,
    nextBenefitTitle: data?.card?.nextBenefit?.title,
    latestReturn: world?.latestReturn?.heading,
    latestReturnAt: world?.latestMemory?.issuedAt ? new Date(world.latestMemory.issuedAt).toLocaleDateString(currentUiLocale()) : undefined,
    sceneMark: world?.promoCard?.sceneMark,
    crewMark: world?.promoCard?.crewMark,
    recordedUse: Boolean(data?.card?.useThis?.redemption?.recorded),
  });


  if (isMemberWorkspace) {
    const localCity = city.name;
    const localMoments = momentFeed.data?.moments?.filter((moment) =>
      moment.lifecycle !== "recently_ended" && matchesCityHub(moment, city)
    ) || [];
    const liveMoments = localMoments.slice(0, 2);
    const firstScene = data?.communities?.[0];
    const moveHref = String(world?.currentMove?.href || "");
    const moveTitleNeedle = String(world?.currentMove?.title || "").trim().toLowerCase();
    const matchedMoment = localMoments.find((moment) =>
      (moveHref && (moveHref.includes(String(moment.id)) || (moment.slug && moveHref.includes(String(moment.slug)))))
      || (moveTitleNeedle && String(moment.title || "").trim().toLowerCase() === moveTitleNeedle)
    ) || null;
    const currentMoveIsRemoteMoment = moveHref.includes("/moments/") && !matchedMoment;
    const heroImage = imageForMoment(matchedMoment) || participantCityHero;
    const moveTitle = currentMoveIsRemoteMoment ? t("publicHome.browseDiscoveries") : world?.currentMove?.title || matchedMoment?.title || t("publicHome.browseDiscoveries");
    const moveCopy = currentMoveIsRemoteMoment ? t("publicHome.copy", { market: localCity }) : world?.currentMove?.why || matchedMoment?.description || world?.slice?.currentLine || t("compression.interestsCopy");
    const moveTarget = to(currentMoveIsRemoteMoment ? "/discover" : world?.currentMove?.href || (matchedMoment ? `/moments/${matchedMoment.slug || matchedMoment.id}` : invitation.nextHref || "/discover"));

    return (
      <ExperienceShell
        className="dashboard-home reference-participant"
        title={greeting}
        seoTitle={t("people.homeSeo")}
        description={description}
        hero={(
          <div className="member-arrival">
            <section className="member-welcome">
              <img src={heroImage} alt="" className="member-welcome-photo" loading="eager" />
              <div className="member-welcome-copy">
                <p className="member-market">{t("publicHome.rightNow", { market: localCity })}</p>
                <p className="member-greeting">{greeting}</p>
                <h1 data-pm="hero">{t("publicHome.title")}</h1>
                <FindOrAskEntry source="home" city={localCity} compact className="member-search" />
              </div>
            </section>
            <Link to={moveTarget} className="member-next-move"><span><span className="member-next-label">{t("compression.usefulNow")}</span><strong>{moveTitle}</strong><span className="member-next-copy">{moveCopy}</span></span><ArrowRight size={20} aria-hidden="true" /></Link>
          </div>
        )}
      >
        <PromoCardActivity />
        <nav className="participant-category-rail" aria-label={localizedText("reliability.explore-by-interest.bcf4d61")}>{vibeTracks.map(({ key, label, icon: Icon, href }) => <Link key={key} to={href}><span><Icon size={24} aria-hidden="true" /></span>{t(`publicHome.category.${key}` as TranslationKey) || label}</Link>)}</nav>
        {home.isError ? <p role="status" className="text-sm text-amber-200">{t("compression.refreshError")}</p> : null}
        {isPreview ? (
          <nav aria-label={t("people.previewRoles")} className="pr-world-strip">
            {PREVIEW_ROLES.map((item) => <Link key={item} to={`/app-preview?role=${item}`} data-active={lens.role === item} className="pr-world-chip">{item}</Link>)}
          </nav>
        ) : null}

        {(liveMoments.length > 0 || momentFeed.isLoading || momentFeed.isError) ? <section aria-labelledby="now-next-title" className="member-calendar">
          <div className="dashboard-section-heading flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div><p className="pr-world-kicker">{t("publicHome.lifecycleSoon")}</p><h2 id="now-next-title" className="mt-2 font-serif text-4xl font-bold tracking-[-.04em]">{t("publicHome.happening")}</h2></div>
            <Link to="/discover?tab=moments" className="pr-world-link">{t("publicHome.browseMoments")}</Link>
          </div>
          <div className="mt-5">
            {momentFeed.isLoading ? <div role="status" aria-label={t("people.homeLoad")} className="h-48 motion-safe:animate-pulse rounded-sm  bg-white/[.03]" /> : momentFeed.isError ? <QuietEmpty title={t("people.homeErrorTitle")} copy={t("people.homeErrorCopy")} action={<button type="button" disabled={momentFeed.isFetching} onClick={() => void momentFeed.refetch()} className="pr-world-primary disabled:opacity-50">{momentFeed.isFetching ? t("common.tryingAgain") : t("common.tryAgain")}</button>} /> : liveMoments.length ? (
              <div className="grid gap-4 sm:grid-cols-2">{liveMoments.map((moment) => (
                <div key={moment.id} className="participant-moment-item"><Link to={`/moments/${moment.slug || moment.id}`} className="dashboard-moment pr-world-object group flex flex-col overflow-hidden rounded-sm">
                  <div className="relative flex flex-1 flex-col justify-end pt-36">
                    <BrandImage selectionKey={moment.id} src={moment.image_url} category={moment.category} title={moment.title} description={moment.description} kind="moment" className="dashboard-image absolute inset-0 h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/35 to-transparent" />
                    <div className="relative p-5 sm:p-6"><p className={`text-[9px] font-black uppercase tracking-[.18em] ${moment.lifecycle === "live" ? "text-emerald-300" : "text-[#ff8a57]"}`}>{momentLifecycleLabel(moment.lifecycle)}</p><h3 className="mt-2 font-serif text-3xl font-bold leading-[.95] tracking-[-.04em] text-white">{moment.title}</h3><div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-white/45"><span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{new Date(moment.starts_at).toLocaleString(locale, { timeZone: "America/Jamaica", weekday: "short", hour: "numeric", minute: "2-digit" })}</span><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{moment.venue_name || moment.location}</span></div><span className="participant-context-action">{localizedText("reliability.see-moment.c55ad4d")}{" "}<ArrowRight size={16} aria-hidden="true" /></span></div>
                  </div>
                </Link><div className="participant-card-tools"><SaveButton momentId={moment.id} className="participant-save" /><ParticipantShare title={moment.title} href={`/moments/${moment.slug || moment.id}`} /></div></div>
              ))}</div>
            ) : <QuietEmpty title={t("release.82")} copy={t("compression.interestsCopy")} />}
          </div>
        </section> : null}

        <div className="member-movement"><ParticipationFeed searchAbove omitMoments showEmpty={liveMoments.length === 0} /></div>

        <section className="participant-wants" aria-labelledby="participant-wants-title"><div className="dashboard-section-heading flex items-center justify-between gap-4"><h2 id="participant-wants-title">{localCity}{" "}{localizedText("reliability.wants.325bd6d")}</h2><Link to="/demand" className="pr-world-link">{localizedText("event.seeAll")}{" "}<ArrowRight size={16} /></Link></div><p className="participant-section-copy">{localizedText("reliability.help-make-it-happen-add.c14f0ac")}</p><FindOrAskDemandRail city={localCity} showEmpty /></section>

        <section className="member-kept">
          <div className="pr-world-object-grid mt-4">
            {firstScene ? (
              <Link to={`/scenes/${firstScene.slug}`} className="pr-world-panel pr-world-panel--signal pr-world-object--wide group p-6 sm:p-8">
                <Radio className="h-5 w-5 text-[#ff5a1f]" /><p className="mt-8 text-[10px] font-black uppercase tracking-[.18em] text-white/35">{t("publicHome.scene")}</p><h3 className="mt-2 max-w-lg font-serif text-4xl font-bold leading-[.92] tracking-[-.04em]">{firstScene.title}</h3><p className="mt-3 max-w-lg text-sm leading-6 text-white/45">{t("compression.followCopy")}</p><span className="pr-world-link mt-6 inline-flex items-center gap-1">{t("publicHome.enterScene")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ) : null}

            <Link to="/vault" className="member-saved-route group">
              <Archive className="h-5 w-5 text-purple-300" /><p className="mt-8 text-[10px] font-black uppercase tracking-[.18em] text-white/35">{t("compression.saved")}</p><h3 className="mt-2 font-serif text-3xl font-bold leading-none tracking-[-.04em]">{t("compression.saved")}</h3><p className="mt-3 text-sm leading-6 text-white/45">{t("compression.savedCopy")}</p><span className="pr-world-link mt-6 inline-flex items-center gap-1">{t("compression.openSaved")} <ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
        </section>

        {world?.latestReturn ? <section><p className="pr-world-kicker">{t("compression.latest")}</p><div className="mt-4"><ConsequenceReceipt receipt={world.latestReturn} /></div></section> : null}

        <details className="rounded-sm  p-5">
          <summary className="min-h-11 cursor-pointer text-sm font-bold">{t("compression.optional")}</summary>
          <LiveReleaseSignal drops={releaseDrops} />
          {!world?.identity?.line ? <WorldInvitationCard invitation={invitation} /> : null}
        </details>

        {workspaceRoles.length ? (
          <section className="border-t border-white/10 pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="pr-world-kicker">You also operate</p><p className="mt-2 text-sm leading-6 text-white/45">Your participant home stays personal. Work happens in the operator workspace.</p></div><Link to="/dashboard?view=studio" className="pr-world-chip">Open workspace <ArrowRight className="h-3.5 w-3.5" /></Link></div>
          </section>
        ) : null}
      </ExperienceShell>
    );
  }

  const stage = stakeholderStages[String(lens.role)] || stakeholderStages.brand;
  const claimed = Number(data?.outcomes?.ledger?.perksClaimed || 0);
  const verified = Number(data?.happening || 0);
  const primaryScene = data?.communities?.[0];

  return (
    <ExperienceShell
      title={greeting}
      seoTitle={t("people.homeSeo")}
      description={description}
      hero={(
        <section className="group relative min-h-[600px] overflow-hidden rounded-sm  bg-black">
          <img src={stage.image} alt="" className="absolute inset-0 h-full w-full object-cover opacity-65 transition duration-1000 group-hover:scale-[1.015]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,.97)_0%,rgba(0,0,0,.80)_48%,rgba(0,0,0,.30)_78%),linear-gradient(0deg,rgba(0,0,0,.94),transparent_62%)]" />
          <div className="relative z-10 flex min-h-[600px] max-w-[760px] flex-col justify-between p-6 pb-[285px] sm:p-10 sm:pb-[300px] lg:max-w-[64%] lg:p-12">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[.22em] text-[#ff7a35]">{lens.workspaceLabel} · {stage.kicker}</p>
              <p className="mt-3 text-sm font-semibold text-white/60">{greeting}</p>
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[.22em] text-white/65">Your next operating move</p>
              <h1 className="mt-3 font-['Anton'] text-[3.45rem] font-normal uppercase leading-[.88] tracking-[-.035em] text-white sm:text-[4.7rem] lg:text-[5.1rem]">{stage.title}</h1>
              <p className="mt-5 max-w-xl text-sm leading-6 text-white/68 sm:text-base"><strong className="font-black text-white">{nextMove.label}</strong><br />{lens.promise}</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link to={to(nextMove.href)} className="inline-flex min-h-12 items-center gap-8 rounded-sm bg-[#ff6500] px-5 text-sm font-black text-black transition hover:bg-[#ff7a20]">{nextMove.label} <ArrowRight className="h-4 w-4" /></Link>
                <Link to={to("/card")} className="inline-flex min-h-12 items-center gap-8 rounded-sm border border-[#d8ad54]/60 bg-black/35 px-5 text-sm font-black text-[#f2c761] backdrop-blur transition hover:bg-[#d8ad54]/10">{webT("web.openPromoCard")} <ArrowRight className="h-4 w-4" /></Link>
              </div>
            </div>
          </div>
          <Link to={to("/card")} aria-label={t("people.openCardAria")} className="absolute bottom-5 left-5 right-5 z-20 block sm:bottom-8 sm:left-auto sm:right-8 sm:w-[360px] lg:bottom-10 lg:right-10 lg:w-[390px]">
            <p className="mb-2 text-[9px] font-black uppercase tracking-[.2em] text-[#f2c761]">{stage.cardLine}</p>
            <PromoCardFace className="max-w-full shadow-[0_24px_70px_rgba(0,0,0,.62)] transition duration-500 hover:-translate-y-1" interactive={false} model={cardFace} compact />
          </Link>
        </section>
      )}
    >
      {isPreview ? <nav aria-label={t("people.previewRoles")} className="pr-world-strip">{PREVIEW_ROLES.map((item) => <Link key={item} to={`/app-preview?role=${item}`} data-active={lens.role === item} className="pr-world-chip">{item}</Link>)}</nav> : null}

      <LiveLoopActions role={lensRole} title="What to do next" completedActionIds={evidencedActionIds} />

      <details className="rounded-sm  bg-white/[.02] p-5 sm:p-6">
        <summary className="cursor-pointer list-none text-sm font-black text-white/70">Need a walkthrough for this role?</summary>
        <div className="mt-6"><StakeholderSetupPlaybook role={lensRole} /></div>
      </details>

      <section aria-labelledby="objects-in-play">
        <div className="dashboard-section-heading flex flex-wrap items-end justify-between gap-x-4 gap-y-3"><div><p className="pr-world-kicker">Working context</p><h2 id="objects-in-play" className="mt-2 font-serif text-4xl font-bold tracking-[-.04em]">Your work right now.</h2></div><p className="hidden max-w-xs text-xs leading-5 text-white/40 sm:block">What you can put in, what has been recorded, and where your work can create movement.</p></div>
        <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_.8fr_.8fr]">
          <StakeholderPutInPass role={lensRole} />
          {hasMovement ? <PaperReceipt heading={t("people.inPlay")} lines={[{ label: t("people.people"), value: String(data?.people || 0) }, { label: t("people.verifiedActivity"), value: money(Number(data?.earned || 0)) }, { label: t("people.given"), value: String(perksGiven) }, { label: t("people.onCardsNow"), value: String(claimed), strong: true }]} footer={ticker} /> : <div className="rounded-sm border border-dashed border-white/15 bg-white/[.025] p-6"><ShieldCheck className="h-5 w-5 text-white/35" /><p className="mt-8 pr-world-kicker">{webT("commercial.evidence.78")}</p><h3 className="mt-2 font-serif text-2xl font-bold">Nothing verified yet.</h3><p className="mt-3 text-sm leading-6 text-white/45">Your receipt appears only after recorded activity. Empty remains empty.</p></div>}
          <Link to={primaryScene ? `/scenes/${primaryScene.slug}` : "/discover"} className="group relative min-h-[245px] overflow-hidden rounded-sm  bg-black">
            <img src={streetArt} alt="" className="absolute inset-0 h-full w-full object-cover opacity-45 transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-transparent" /><div className="absolute inset-x-0 bottom-0 p-5"><p className="pr-world-kicker">World context</p><h3 className="mt-2 font-serif text-2xl font-bold">{primaryScene?.title || "Find the Scene this work should move."}</h3><p className="mt-2 text-xs leading-5 text-white/45">{lens.world.meaning}</p></div>
          </Link>
        </div>
      </section>

      <section aria-labelledby="live-signals"><p className="pr-world-kicker">Results so far</p><h2 data-pm="feedback" id="live-signals" className="mt-2 font-serif text-4xl font-bold tracking-[-.04em]">What your work has moved.</h2><div className="mt-5 grid gap-px overflow-hidden rounded-sm  bg-white/10 sm:grid-cols-3">{[["People reached", Number(data?.people || 0)], ["On PromoCards", claimed], ["Verified actions", verified]].map(([label, value]) => <div key={String(label)} className="bg-[#0d0d0e] p-6"><p className="font-['Anton'] text-5xl text-white">{value}</p><p className="mt-2 text-[10px] font-black uppercase tracking-[.18em] text-[#ff7a35]">{label}</p></div>)}</div></section>
      <section className="space-y-4"><div className="flex items-center justify-between"><div><p className="pr-world-kicker">{webT("lens.demand")}</p><h2 className="mt-2 font-serif text-3xl font-bold">{t("people.whatTheyAsked")}</h2></div><Users className="h-5 w-5 text-[#ff5a1f]" /></div><DiscoveryDemandInbox role={resolveDemandRole(activeRole)} variant="peek" /></section>

      {data?.perks?.length ? <section className="space-y-3"><p className="pr-world-kicker">Live inventory</p><h2 className="font-serif text-3xl font-bold">{t("people.perksYouCanGive")}</h2><div className="grid gap-3 md:grid-cols-2">{data.perks.slice(0, 3).map((perk: { id: string; source?: string; title: string; remaining?: number }) => <Link key={perk.id} to={to("/give")}><TicketPass kicker={perk.source === "yours" ? t("people.yours") : t("people.available")} title={perk.title} detail={perk.remaining != null ? t("people.remainingCount", { count: perk.remaining }) : t("people.readyToDrop")} stub="DROP" stubLabel="Perk" /></Link>)}</div></section> : null}

      <details
        open={operatorGuideOpen}
        onToggle={(event) => {
          setOperatorGuideOpen(event.currentTarget.open);
          try {
            window.localStorage.setItem(OPERATOR_GUIDE_OPEN_KEY, event.currentTarget.open ? "1" : "0");
          } catch {
            /* Preference persistence is optional. */
          }
        }}
        className="group rounded-sm  bg-white/[.02] p-5 sm:p-6"
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-sm font-black text-white/70 marker:content-none">
          <span><span className="block text-[10px] uppercase tracking-[.18em] text-[#ff7a35]">Optional guide</span><span className="mt-1 block">How PROMORANG turns this work into value</span></span>
          <span aria-hidden="true" className="text-xl font-normal text-white/35 transition group-open:rotate-45">+</span>
        </summary>
        <ParticipationEconomy variant="operator" className="mt-6 border-t border-white/10 pt-8" />
      </details>
      <Link to="/dashboard?view=studio" className="block text-center text-xs text-white/30">{t("people.olderStudio")}</Link>
    </ExperienceShell>
  );
}
