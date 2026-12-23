import { useLocalizedText } from "@/i18n/I18nContext";
import { useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ExternalLink,
  Link2,
  MousePointerClick,
  Play,
  RadioTower,
  Share2,
  Sparkles,
  Ticket,
  Trophy,
  MapPin,
  ShoppingBag,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getSafeMediaUrl } from "@/lib/utils";

import {
  useContentDrop,
  useContentDropLeaderboard,
  useContentDropContext,
  useRecordContentDropAction,
  ContentDistributionRequestError,
} from "@/hooks/useContentDistribution";
import { useAuth } from "@/contexts/AuthContext";
import {
  ContributionReceipt,
} from "@/components/promorang/ExperiencePrimitives";
import { OpportunityTerms } from "@/components/economy/OpportunityTerms";
import { ProofReceipt, type RewardItem } from "@/components/value/ValueJourney";
import { useState } from "react";
import { recordJourneyEvent } from "@/lib/value-journey";
import { useI18n } from "@/i18n/I18nContext";
import { RELEASE_KIND_META, releaseConsequenceHrefs, releaseFromDrop, releasePaysForAction } from "@promorang/shared";

export default function ContentDropDetail() {
  const localizedText = useLocalizedText();
  const { t: webT } = useI18n();
  const { t, formatNumber } = useI18n();
  const { id } = useParams();
  const { session } = useAuth();
  const dropQuery = useContentDrop(id);
  const leaderboardQuery = useContentDropLeaderboard(id);
  const contextQuery = useContentDropContext(id);
  const recordAction = useRecordContentDropAction(id);
  const [receipt, setReceipt] = useState<{ action: string; items: RewardItem[] } | null>(null);

  const drop = dropQuery.data;
  const assets = drop?.content_distribution_assets || [];
  const primary = assets[0];
  const pointsPerAction = Number(drop?.reward_config?.base_points || 0);
  const entriesPerAction = Number(drop?.promoshare_config?.entries_per_action ?? 0);
  const fundedGems = Math.max(...Object.values(drop?.reward_config?.gems_by_action || {}).map(Number), 0);
  const leaderboard = useMemo(() => leaderboardQuery.data || [], [leaderboardQuery.data]);
  const leaderboardReady = !leaderboardQuery.isLoading && !leaderboardQuery.error;
  const context = contextQuery.data;
  const release = drop ? releaseFromDrop(drop) : null;
  const kindMeta = release ? RELEASE_KIND_META[release.kind] : null;
  const consequences = release ? releaseConsequenceHrefs(release) : [];

  const totals = useMemo(() => ({
    shares: leaderboard.reduce((sum, row) => sum + Number(row.shares_count || 0), 0),
    clicks: leaderboard.reduce((sum, row) => sum + Number(row.clicks_count || 0), 0),
    entries: leaderboard.reduce((sum, row) => sum + Number(row.promoshare_entries_earned || 0), 0),
    score: leaderboard.reduce((sum, row) => sum + Number(row.distribution_score || 0), 0),
  }), [leaderboard]);

  const record = (actionType: string) => {
    if (recordAction.isPending) return;
    recordAction.mutate({
      action_type: actionType,
      asset_id: primary?.id,
      destination_url: primary?.target_url,
      metadata: {
        source: "content_drop_detail",
      },
    }, {
      onSuccess: (payload: unknown) => {
        const action = ((payload as { data?: { points_awarded?: number; promoshare_entries_awarded?: number } })?.data || {});
        const pays = releasePaysForAction(actionType);
        const items: RewardItem[] = [
          { label: "Opened", value: "Original opened with attribution", kind: "status" },
          {
            label: pays ? "Counts" : "Does not pay",
            value: pays
              ? `+${Number(action.points_awarded ?? 0)} contribution value`
              : "Distribution recorded; this action has no configured payout",
            kind: "points",
          },
        ];
        if (pays && fundedGems > 0) items.push({ label: "Funded reward", value: `Up to ${fundedGems} Gems after claim or RSVP`, kind: "gems", pending: true });
        setReceipt({ action: actionType, items });
        recordJourneyEvent(session?.access_token, {
          event_name: "content_contribution_recorded",
          journey_stage: "first_value",
          object_type: "content_drop",
          object_id: id,
          metadata: { action_type: actionType, points: Number(action.points_awarded ?? 0) },
        });
      },
    });
  };

  if (dropQuery.isLoading) {
    return <div className="p-8 text-muted-foreground">{t("dropDetail.loading")}</div>;
  }

  if (dropQuery.error) {
    const notFound = dropQuery.error instanceof ContentDistributionRequestError && dropQuery.error.status === 404;
    if (notFound) {
      return (
        <div className="mx-auto max-w-3xl p-8">
          <Button asChild variant="ghost" className="mb-4">
            <Link to="/content-drops"><ArrowLeft className="mr-2 h-4 w-4" />{t("dropDetail.back")}</Link>
          </Button>
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">{t("dropDetail.notFound")}</CardContent>
          </Card>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-3xl p-8">
        <Button asChild variant="ghost" className="mb-4">
          <Link to="/content-drops"><ArrowLeft className="mr-2 h-4 w-4" />{t("dropDetail.back")}</Link>
        </Button>
        <Card className="border-red-500/20 bg-red-500/5">
          <CardContent className="p-8 text-center">
            <p className="text-xl font-black">Release source unavailable.</p>
            <p className="mt-2 text-sm text-muted-foreground">PROMORANG could not verify this release record, so it is not substituting a seeded example.</p>
            <Button type="button" variant="outline" className="mt-5" onClick={() => dropQuery.refetch()}>Retry release source</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!drop) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <Button asChild variant="ghost" className="mb-4">
          <Link to="/content-drops"><ArrowLeft className="mr-2 h-4 w-4" />{t("dropDetail.back")}</Link>
        </Button>
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">{t("dropDetail.notFound")}</CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070707] text-white">
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8">
        {receipt ? (
          <div className="mb-6">
            <ProofReceipt
              title={t("dropDetail.receiptTitle")}
              description={t("dropDetail.receiptCopy", { action: receipt.action })}
              items={receipt.items}
              nextHref="/content-drops"
              nextLabel={t("dropDetail.another")}
              secondaryHref="/wallet"
              secondaryLabel={t("dropDetail.kept")}
            />
          </div>
        ) : null}
        <Button asChild variant="ghost" className="mb-5 text-white/65 hover:bg-white/10 hover:text-white">
          <Link to="/content-drops"><ArrowLeft className="mr-2 h-4 w-4" />{t("drops.browse")}</Link>
        </Button>

        <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
          <section className="grid gap-5">
            <div className="relative min-h-[620px] overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl">
                {primary?.media_url ? (
                  <img src={getSafeMediaUrl(primary.media_url)!} alt="" className="absolute inset-0 h-full w-full object-cover opacity-75" />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[linear-gradient(135deg,#0f172a,#f97316_58%,#fde047)]">
                    <RadioTower className="h-16 w-16 text-white" />
                  </div>
                )}
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/65 to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black/25" />
              <div className="relative flex min-h-[620px] flex-col justify-between p-6 sm:p-8">
                <div className="flex flex-wrap gap-2">
                  <span className="rounded-full bg-primary px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-primary-foreground">{kindMeta?.label || drop.objective_type.replace("_", " ")}</span>
                  <span className="rounded-full border border-white/20 bg-black/45 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em]">{drop.status}</span>
                </div>
                <div>
                  <span className="mb-5 grid h-14 w-14 place-items-center rounded-full border border-white/35 bg-black/45"><Play className="h-5 w-5 fill-white" /></span>
                  <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary">{t("drops.signal")}</p>
                  <h1 className="mt-3 max-w-4xl font-sans text-5xl font-black uppercase leading-[0.86] tracking-[-0.065em] sm:text-7xl">{drop.title}</h1>
                  <p className="mt-5 max-w-2xl text-base leading-7 text-white/60">{drop.description || t("dropDetail.defaultCopy")}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: t("dropDetail.clicks"), value: totals.clicks, icon: MousePointerClick },
                { label: t("dropDetail.shares"), value: totals.shares, icon: Share2 },
                { label: t("dropDetail.rewards"), value: totals.entries, icon: Ticket },
                { label: t("dropDetail.score"), value: totals.score, icon: Trophy },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.045] p-4">
                  <item.icon className="h-4 w-4 text-primary" /><p className="mt-4 text-2xl font-black">{leaderboardReady ? formatNumber(item.value) : "—"}</p><p className="mt-1 text-xs text-white/40">{item.label}</p>
                </div>
              ))}
            </div>

            <section className="overflow-hidden rounded-3xl border border-white/10 bg-white/[.045]">
              <div className="border-b border-white/10 p-5 sm:p-6"><p className="text-[10px] font-black uppercase tracking-[.24em] text-primary">{t("dropDetail.context")}</p><h2 className="mt-2 font-serif text-3xl font-semibold">{t("dropDetail.contextTitle")}</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">{t("dropDetail.contextCopy")}</p>{contextQuery.error ? <Button type="button" variant="outline" className="mt-4 border-white/15 bg-black/20 text-white hover:bg-white/10" onClick={() => contextQuery.refetch()}>Retry context</Button> : null}</div>
              <div className="grid gap-px bg-white/10 sm:grid-cols-2">
                <div className="bg-[#0d0d0d] p-5">
                  <div className="flex items-center gap-2 text-primary"><MapPin className="h-4 w-4"/><span className="text-[10px] font-black uppercase tracking-[.2em]">{t("dropDetail.associatedMoment")}</span></div>
                  {contextQuery.isLoading ? <p className="mt-4 text-sm text-white/40">Loading context…</p> : contextQuery.error ? <p className="mt-4 text-sm text-red-200/70">Moment context unavailable.</p> : context?.moment ? <Link to={`/moments/${context.moment.id}`} className="group mt-4 block"><h3 className="text-xl font-black">{context.moment.title}</h3><p className="mt-1 text-sm text-white/45">{context.moment.location || t("dropDetail.openMoment")}</p><p className="mt-4 text-xs font-black text-primary">{t("dropDetail.fullMoment")}</p></Link> : <p className="mt-4 text-sm text-white/40">{t("dropDetail.noMoment")}</p>}
                </div>
                <div className="bg-[#0d0d0d] p-5">
                  <div className="flex items-center gap-2 text-primary"><Users className="h-4 w-4"/><span className="text-[10px] font-black uppercase tracking-[.2em]">{t("dropDetail.stakeholders")}</span></div>
                  {contextQuery.isLoading ? <p className="mt-4 text-sm text-white/40">{webT("web.loadingContext")}</p> : contextQuery.error ? <p className="mt-4 text-sm text-red-200/70">Stakeholder context unavailable.</p> : context?.stakeholders.length ? <div className="mt-4 space-y-3">{context.stakeholders.map(person=><div key={`${person.role}-${person.id}`} className="flex items-center justify-between gap-3"><span className="font-bold">{person.name}</span><span className="rounded-full border border-white/10 px-2 py-1 text-[9px] font-black uppercase text-white/45">{person.role}</span></div>)}</div> : <p className="mt-4 text-sm text-white/40">{t("dropDetail.noStakeholders")}</p>}
                </div>
                <div className="bg-[#0d0d0d] p-5">
                  <div className="flex items-center gap-2 text-primary"><ShoppingBag className="h-4 w-4"/><span className="text-[10px] font-black uppercase tracking-[.2em]">{t("dropDetail.commerce")}</span></div>
                  {contextQuery.isLoading ? <p className="mt-4 text-sm text-white/40">{webT("web.loadingContext")}</p> : contextQuery.error ? <p className="mt-4 text-sm text-red-200/70">Commerce context unavailable.</p> : context?.commerce.length ? <div className="mt-4 space-y-3">{context.commerce.slice(0,3).map(item=><Link key={item.id} to={`/shop/${item.id}`} className="flex items-center justify-between gap-3 border-b border-white/10 pb-3"><span className="font-bold">{item.name}</span><span className="text-xs font-black text-primary">{item.price == null ? t("rewards.open") : `${item.currency || "USD"} ${item.price}`}</span></Link>)}</div> : <p className="mt-4 text-sm text-white/40">{t("dropDetail.noCommerce")}</p>}
                </div>
                <div className="bg-[#0d0d0d] p-5">
                  <div className="flex items-center gap-2 text-primary"><TrendingUp className="h-4 w-4"/><span className="text-[10px] font-black uppercase tracking-[.2em]">{t("dropDetail.piece")}</span></div>
                  {contextQuery.isLoading ? <p className="mt-4 text-sm text-white/40">{webT("web.loadingContext")}</p> : contextQuery.error ? <p className="mt-4 text-sm text-red-200/70">Piece context unavailable.</p> : context?.piece && context.content_id ? <Link to={`/pieces/content/${context.content_id}`} className="mt-4 flex items-end justify-between gap-4"><div><p className="text-2xl font-black">{t("dropDetail.owned", { count: formatNumber(context.piece.user_quantity || 0) })}</p><p className="mt-1 text-xs text-white/40">{t("dropDetail.ownership")}</p></div><div className="text-right"><p className="text-lg font-black text-primary">{context.piece.current_price == null ? t("rewards.open") : `$${Number(context.piece.current_price).toFixed(2)}`}</p>{context.piece.change_24h != null ? <p className="text-xs text-white/45">{Number(context.piece.change_24h) >= 0 ? "+" : ""}{Number(context.piece.change_24h).toFixed(1)}%</p> : null}</div></Link> : <p className="mt-4 text-sm text-white/40">{t("dropDetail.noPiece")}</p>}
                </div>
              </div>
            </section>
          </section>

          <aside className="grid gap-5">
            <Card className="border-primary/35 bg-[radial-gradient(circle_at_top_right,rgba(255,106,0,.18),transparent_45%),rgba(255,255,255,.045)] text-white">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  {t("dropDetail.move")}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                <OpportunityTerms
                  dark
                  className="mb-2"
                  cost="Free"
                  reward={[pointsPerAction > 0 ? `${pointsPerAction} configured contribution value` : null, entriesPerAction > 0 ? `${entriesPerAction} possible reward entr${entriesPerAction === 1 ? "y" : "ies"}` : null, fundedGems > 0 ? `up to ${fundedGems} Gems after an eligible consequence` : null].filter(Boolean).join(" + ") || "No configured reward"}
                  funding={drop?.linked_moment_id ? "Linked Moment pool" : "Activation allocation"}
                  proof="Attributed contribution"
                  settlement="After review"
                />
                <div className="mb-2 grid grid-cols-3 gap-2">
                  {[
                    [kindMeta?.verb || "Open", "The original"],
                    ["Catch", "Room or perk"],
                    ["Earn", "After that consequence"],
                  ].map(([label, detail], index) => (
                    <div key={label} className="rounded-xl bg-black/30 p-3">
                      <p className="text-[9px] font-black text-primary">0{index + 1}</p>
                      <p className="mt-2 text-sm font-bold">{label}</p>
                      <p className="text-[9px] text-white/35">{detail}</p>
                    </div>
                  ))}
                </div>
                {recordAction.isError ? <p role="alert" className="text-sm text-red-200">{localizedText("reliability.the-original-opened-but-your.5503220")}</p> : null}
                {recordAction.isPending ? <p role="status" className="text-sm text-white/60">{localizedText("reliability.recording-contribution.6c34712")}</p> : null}
                {primary?.target_url && (
                  <Button asChild className="justify-between">
                    <a href={primary.target_url} target="_blank" rel="noreferrer" onClick={() => session?.access_token && record("click")}>
                      {kindMeta ? kindMeta.openLabel : t("dropDetail.openOriginal")}
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </Button>
                )}
                {consequences.map((item) => (
                  <Button key={item.id} asChild variant="outline" className="justify-between border-white/15 bg-black/25 text-white hover:bg-white/10 hover:text-white">
                    <Link to={item.href}>
                      {item.label}
                      <ArrowLeft className="h-4 w-4 rotate-180" />
                    </Link>
                  </Button>
                ))}
                {!session?.access_token ? (
                  <p className="rounded-xl border border-white/10 bg-black/25 p-4 text-sm text-white/50">
                    {t("dropDetail.signIn")}
                  </p>
                ) : (
                  <p className="text-xs leading-5 text-white/40">Distribution can still matter even when it does not pay. This Drop only awards value for the actions its terms explicitly configure; opening, sharing, referral and the final consequence remain separate records.</p>
                )}
              </CardContent>
            </Card>

            {leaderboardQuery.isLoading ? (
              <Card className="border-white/10 bg-white/[0.045] text-white"><CardContent className="p-4 text-sm text-white/50">Loading contribution activity…</CardContent></Card>
            ) : leaderboardQuery.error ? (
              <Card className="border-red-500/20 bg-red-500/5 text-white">
                <CardContent className="p-4 text-sm text-white/60">
                  <p className="font-bold text-white">Contribution activity unavailable.</p>
                  <p className="mt-1">We couldn’t load leaderboard activity right now.</p>
                  <Button type="button" variant="outline" className="mt-4 border-white/15 bg-black/20 text-white hover:bg-white/10" onClick={() => leaderboardQuery.refetch()}>Retry contribution source</Button>
                </CardContent>
              </Card>
            ) : leaderboard.length ? (
              <ContributionReceipt
                title={t("dropDetail.leaderboard")}
                items={leaderboard.map((row) => ({
                  label: `#${row.rank_position} ${row.user?.display_name || row.user?.username || "Contributor"}`,
                  detail: `${row.shares_count} shares · ${row.points_earned} contribution value`,
                  value: `${row.promoshare_entries_earned} possible rewards`,
                }))}
              />
            ) : (
              <Card className="border-white/10 bg-white/[0.045] text-white">
                <CardContent className="p-4 text-sm text-white/50">
                  {t("dropDetail.noContributors")}
                </CardContent>
              </Card>
            )}

            {primary?.target_url && (
              <Card className="border-white/10 bg-white/[0.045] text-white">
                <CardContent className="flex items-center gap-3 p-4 text-sm text-white/50">
                  <Link2 className="h-4 w-4 shrink-0 text-primary" />
                  <span className="truncate">{primary.target_url}</span>
                </CardContent>
              </Card>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
