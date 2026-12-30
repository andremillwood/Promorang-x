import { DiscoveryShortcuts } from "@/components/discovery/DiscoveryShortcuts";
import { useLocalizedText } from "@/i18n/I18nContext";
import { MemberJourneyGuide } from "@/components/people/MemberJourneyGuide";
import { OperatorToday } from "@/components/people/OperatorToday";
import artwork from "@/assets/public-home-nightlife-hero.jpg";
import { Archive, ArrowRight, Radio } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  firstGivenName,
  getStakeholderLens,
  resolveWorldInvitation,
} from "@promorang/shared";
import { useI18n } from "@/i18n/I18nContext";
import { localizeLens, localizedGreeting } from "@/i18n/localize";
import { useMarket } from "@/contexts/MarketContext";
import { isCurrentLocalMoment } from "@/services/moment-feed";
import "./PeopleHome.css";
import { useAuth } from "@/contexts/AuthContext";
import { useExperienceHome } from "@/hooks/usePeopleExperience";
import { ExperienceShell, WorldInvitationCard } from "@/components/people/ExperienceShell";
import { ConsequenceReceipt } from "@/components/promorang/ConsequenceReceipt";
import { ParticipationFeed } from "@/components/feed/ParticipationFeed";
import { FindOrAskDemandRail } from "@/components/discovery/FindOrAskDemandRail";
import { FindOrAskEntry } from "@/components/discovery/FindOrAskEntry";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";

export { memberMomentDate } from "@/services/moment-feed";

const PREVIEW_ROLES = ["participant", "creator", "host", "merchant", "brand", "agency", "promoter", "marketing"] as const;

export default function PeopleHome() {
  const localizedText = useLocalizedText();
  const { t } = useI18n();
  const { user, profile, activeRole, roles } = useAuth();
  const workspaceRoles = (roles || []).filter((role) => ["host", "creator", "merchant", "brand", "agency", "admin"].includes(role));
  const { city } = useMarket();
  const home = useExperienceHome();
  const momentFeed = useCanonicalMomentFeed();
  const location = useLocation();
  const [params] = useSearchParams();
  const isPreview = location.pathname.startsWith("/app-preview");
  const previewRole = isPreview ? params.get("role") : null;
  const isExplicitPeople = location.pathname === "/dashboard" && params.get("view") === "people";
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
  const lensRole = isExplicitPeople ? "participant" : previewRole || activeRole || role;
  const lens = localizeLens(getStakeholderLens(lensRole), t);
  const isMemberWorkspace = lens.role === "participant";
  const greeting = localizedGreeting(givenName, t);
  const description = lens.promise;
  if (isMemberWorkspace) {
    const localCity = city.name;
    const localMoments = momentFeed.isError || momentFeed.isLoading ? [] : (momentFeed.data?.moments || []).filter((moment) => isCurrentLocalMoment(moment, city));
    const liveMoments = localMoments.slice(0, 2);
    const firstScene = data?.communities?.[0];
    const moveHref = String(world?.currentMove?.href || "");
    const moveTitleNeedle = String(world?.currentMove?.title || "").trim().toLowerCase();
    const matchedMoment = localMoments.find((moment) =>
      (moveHref && (moveHref.includes(String(moment.id)) || (moment.slug && moveHref.includes(String(moment.slug)))))
      || (moveTitleNeedle && String(moment.title || "").trim().toLowerCase() === moveTitleNeedle)
    ) || null;
    // The world suggestion may be generated from partial sources; only
    // recommend an event if it is still present in the successful local feed.
    const suggestedMoment = !momentFeed.isError && !momentFeed.isLoading
      ? matchedMoment || liveMoments[0] || null
      : null;

    return (
      <ExperienceShell
        className="dashboard-home reference-participant participation-surface"
        title={greeting}
        seoTitle={t("people.homeSeo")}
        description={description}
        hero={(
          <div className="member-cover">
            <img src={artwork} alt="" fetchPriority="high" />
            <h1>{greeting}</h1>
            <Link to="/discover/moments">{t("publicHome.browseMoments")} <ArrowRight size={18} aria-hidden /></Link>
          </div>
        )}
      >
        <FindOrAskEntry source="home" city={localCity} compact className="member-search" />

        <DiscoveryShortcuts />

        {isPreview ? (
          <nav aria-label={t("people.previewRoles")} className="pr-world-strip">
            {PREVIEW_ROLES.map((item) => <Link key={item} to={`/app-preview?role=${item}`} data-active={lens.role === item} className="pr-world-chip">{item}</Link>)}
          </nav>
        ) : null}

        <div className="member-movement"><ParticipationFeed searchAbove unifiedHome afterInitial={<MemberJourneyGuide moment={suggestedMoment ? {
          title: suggestedMoment.title,
          href: `/moments/${encodeURIComponent(suggestedMoment.slug || suggestedMoment.id)}`,
        } : null} preview={isPreview} />} /></div>
        {home.isError ? <p role="status" className="text-sm member-home-notice">{t("compression.refreshError")}</p> : null}


        <section className="participant-wants member-legacy-region" aria-labelledby="participant-wants-title"><div className="dashboard-section-heading flex items-center justify-between gap-4"><h2 id="participant-wants-title">{localCity}{" "}{localizedText("reliability.wants.325bd6d")}</h2><Link to="/demand" className="pr-world-link">{localizedText("event.seeAll")}{" "}<ArrowRight size={16} /></Link></div><p className="participant-section-copy">{localizedText("reliability.help-make-it-happen-add.c14f0ac")}</p><FindOrAskDemandRail city={localCity} showEmpty /></section>

        <section className="member-kept member-legacy-region">
          <div className="pr-world-object-grid mt-4">
            {firstScene ? (
              <Link to={`/scenes/${firstScene.slug}`} className="pr-world-panel pr-world-panel--signal pr-world-object--wide group p-6 sm:p-8">
                <Radio className="h-5 w-5 text-[#ff5a1f]" /><p className="mt-8 text-[10px] font-black uppercase tracking-[.18em] text-white/35">{t("publicHome.scene")}</p><h3 className="mt-2 max-w-lg font-sans text-4xl font-bold leading-[.92] tracking-[-.04em]">{firstScene.title}</h3><p className="mt-3 max-w-lg text-sm leading-6 text-white/45">{t("compression.followCopy")}</p><span className="pr-world-link mt-6 inline-flex items-center gap-1">{t("publicHome.enterScene")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
              </Link>
            ) : null}

            <Link to="/vault" className="member-saved-route group">
              <Archive className="h-5 w-5 text-purple-300" /><p className="mt-8 text-[10px] font-black uppercase tracking-[.18em] text-white/35">{t("compression.saved")}</p><h3 className="mt-2 font-sans text-3xl font-bold leading-none tracking-[-.04em]">{t("compression.saved")}</h3><p className="mt-3 text-sm leading-6 text-white/45">{t("compression.savedCopy")}</p><span className="pr-world-link mt-6 inline-flex items-center gap-1">{t("compression.openSaved")} <ArrowRight className="h-4 w-4" /></span>
            </Link>
          </div>
        </section>

        {world?.latestReturn ? <section className="member-legacy-region"><p className="pr-world-kicker">{t("compression.latest")}</p><div className="mt-4"><ConsequenceReceipt receipt={world.latestReturn} /></div></section> : null}

        {!world?.identity?.line ? <details className="rounded-sm p-5 member-legacy-region">
          <summary className="min-h-11 cursor-pointer text-sm font-bold">{t("compression.optional")}</summary>
          <WorldInvitationCard invitation={invitation} />
        </details> : null}

        {workspaceRoles.length ? (
          <section className="border-t border-white/10 pt-6 member-legacy-region">
            <div className="flex flex-wrap items-center justify-between gap-4"><div><p className="pr-world-kicker">You also operate</p><p className="mt-2 text-sm leading-6 text-white/45">Your participant home stays personal. Work happens in the operator workspace.</p></div><Link to="/dashboard?view=studio" className="pr-world-chip">Open workspace <ArrowRight className="h-3.5 w-3.5" /></Link></div>
          </section>
        ) : null}
      </ExperienceShell>
    );
  }

  return <ExperienceShell className="operator-experience" title={lens.workspaceLabel} seoTitle={t("people.homeSeo")} description={description}
    hero={<OperatorToday role={lens.role} workspace={lens.workspaceLabel} greeting={greeting} preview={isPreview}
      status={home.isLoading ? "loading" : home.isError ? "error" : "ready"} retry={() => void home.refetch()} retrying={home.isFetching} />}>
    {isPreview ? <nav aria-label={t("people.previewRoles")} className="pr-world-strip">{PREVIEW_ROLES.map(item => <Link key={item} to={`/app-preview?role=${item}`} data-active={lens.role === item} className="pr-world-chip">{item}</Link>)}</nav> : null}
  </ExperienceShell>;
}
