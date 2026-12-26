import { currentUiLocale } from "@/i18n/geo-locale";
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import SEO from '@/components/SEO';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { GuidanceDisclosure } from '@/components/guidance/GuidanceDisclosure';
import { SponsoredPoolBanner } from '@/components/featured/SponsoredBadge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { promoshareCopy } from '@/i18n/promoshare-presentation-copy';
import './PromoShareV8.css';
import {
  Trophy,
  Ticket,
  Zap,
  Clock,
  Gift,
  CheckCircle2,
  ChevronRight,
  History,
  Activity,
  Share2
} from 'lucide-react';
import { API_BASE_URL } from '@/lib/api';
import { PromoShareTicketDrawModal } from '@/components/promoshare/PromoShareTicketDrawModal';
import { PromoShareHero } from '@/components/promoshare/PromoShareHero';
import { useI18n } from '@/i18n/I18nContext';

interface CycleStats {
  cycle_id: string;
  cycle_type: string;
  cycle_name: string;
  eligible: boolean;
  status: string;
  weight: number;
  total_entries: number;
  verified_moves: number;
  moments_joined: number;
  referrals: number;
  entries_breakdown: Record<string, number>;
  progress_to_qualify: {
    moves: { current: number; required: number; complete: boolean };
    moments: { current: number; required: number; complete: boolean };
    referrals: { current: number; required: number; complete: boolean };
  };
  sponsor_config?: {
    sponsor_name?: string;
    sponsor_logo_url?: string;
    prize_pool?: number;
    distribution_type?: string;
  };
}

interface Entry {
  id: string;
  source_type: string;
  source_action: string;
  entry_count: number;
  weight_value: number;
  created_at: string;
  cycles?: { cycle_type: string; cycle_name: string };
}

interface PromoShareData {
  draws: Array<{
    id: string;
    cycle_type: string;
    end_at: string;
    jackpot_amount: number;
    userTickets: number;
    totalTickets: number;
    poolItems: Array<{ id: string; reward_type: string; amount: number; description: string }>;
  }>;
  user_stats_by_cycle: CycleStats[];
  recent_entries: Entry[];
  history: Array<{
    id: string;
    prize_description: string;
    selection_bucket: string;
    claimed: boolean;
    created_at: string;
    cycles?: { cycle_type: string; cycle_name: string };
  }>;
}

interface SponsorPool {
  id: string;
  cycle_name: string;
  status: string;
  metrics?: {
    qualified_users?: number;
  };
  sponsor_config?: {
    prize_pool?: number;
  };
}

interface FeaturedPoolPlacement {
  id: string;
  entity_id: string;
  end_date?: string;
  user?: {
    display_name?: string;
    profile_image?: string;
  };
  entity_data?: {
    title?: string;
    description?: string;
    prize_pool?: number;
    participant_count?: number;
  };
}

const PromoShare = () => {
  const { t: webT } = useI18n();
  const { t, locale, formatNumber } = useI18n();
  const copy = promoshareCopy[locale] || promoshareCopy.en;
  const formatRecorded = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? formatNumber(value) : copy.unknown;
  const { user, session, activeRole } = useAuth();
  const [record, setRecord] = useState<{owner:string;data:PromoShareData | null} | null>(null);
  const owner = user?.id || null;
  const data = record && record.owner===owner && session?.access_token ? record.data : null;
  const [loading, setLoading] = useState(true);
  const [retryVersion, setRetryVersion] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [featuredPools, setFeaturedPools] = useState<FeaturedPoolPlacement[]>([]);
  const [sponsorPools, setSponsorPools] = useState<SponsorPool[] | null>(null);

  useEffect(() => {
    fetchFeaturedPools();
  }, []);

  useEffect(() => {
    if (!session?.access_token || !owner) {
      setLoading(false);
      setRecord(null);
      setSponsorPools(null);
      return;
    }

    const controller = new AbortController();
    setRecord(null);
    setLoading(true);
    if (owner) void fetchPromoShareData(session.access_token, owner, controller.signal);
    else setLoading(false);
    return () => controller.abort();
  }, [session?.access_token, owner, retryVersion]);

  useEffect(() => {
    setSponsorPools(null);
    if (!session?.access_token || !['brand','agency','merchant'].includes(activeRole || '')) return;
    const controller = new AbortController();
    void fetchSponsorPools(session.access_token,controller.signal);
    return ()=>controller.abort();
  }, [session?.access_token, activeRole]);

  const fetchFeaturedPools = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/featured-marketplace/active?placement_type=promoshare_homepage_banner&limit=3`);
      if (!response.ok) {
        throw new Error(`Featured pools request failed with ${response.status}`);
      }

      const data = await response.json();
      if (data.success) {
        setFeaturedPools(Array.isArray(data.placements) ? data.placements : []);
      }
    } catch (error) {
      console.error('Error fetching featured pools:', error);
    }
  };

  const fetchPromoShareData = async (accessToken: string, ownerId: string, signal?: AbortSignal) => {
    try {
      const response = await fetch(`${API_BASE_URL}/promoshare/dashboard`, {
        signal,
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`PromoShare dashboard request failed with ${response.status}`);
      }

      const result = await response.json();
      if (!signal?.aborted) {
        setRecord({owner:ownerId,data:result.success && result.data ? result.data : null});
      }
    } catch (error) {
      if (!signal?.aborted) {
        console.error('Error fetching PromoShare data:', error);
        setRecord(null);
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  const fetchSponsorPools = async (accessToken: string, signal?: AbortSignal) => {
    try {
      const response = await fetch(`${API_BASE_URL}/promoshare/sponsors/pools`, {
        signal,
        headers: {
          'Authorization': `Bearer ${accessToken}`
        }
      });

      if (!response.ok) return;
      const result = await response.json();
      if (result.success && !signal?.aborted) {
        setSponsorPools(Array.isArray(result.data) ? result.data : null);
      }
    } catch (error) {
      if (!signal?.aborted) console.error('Error fetching sponsor pools:', error);
    }
  };

  const getStatusColor = (_status: string) => 'promoshare-v8-status';

  const getStatusLabel = (status: string) => ({
    winner: copy.winner, qualified: copy.qualified, boosted: copy.boosted, not_qualified: copy.notQualified,
    disqualified: copy.disqualified, in_progress: copy.inProgress,
  }[status] || copy.statusUnknown);

  const formatTimeRemaining = (endAt: string) => {
    const end = new Date(endAt);
    const now = new Date();
    const diff = end.getTime() - now.getTime();

    if (!Number.isFinite(diff)) return copy.unknown;
    if (diff <= 0) return copy.ended;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    if (days > 0) return `${days}d ${hours}h remaining`;
    return `${hours}h remaining`;
  };

  if (loading) return <main className="promoshare-v8"><div className="promoshare-v8-wrap">
    <div className="promoshare-v8-state" role="status"><p>{copy.loading}</p></div>
  </div></main>;

  if (!data) return <main className="promoshare-v8"><div className="promoshare-v8-wrap">
    <SEO title="PromoShare - Verified Distribution" description="PromoShare attributes the visits, joins, referrals, and actions that content and sharing help generate." />
    <PromoShareHero totalTickets={null}/>
    <section className="promoshare-v8-state" aria-live="polite">
      <h2>{user?copy.unavailableTitle:copy.signIn}</h2><p>{user?copy.unavailableCopy:copy.signInCopy}</p>
      {user&&session?.access_token?<Button type="button" onClick={()=>setRetryVersion(version=>version+1)}>{copy.retry}</Button>:<Button asChild><Link to="/auth?mode=login&next=/promoshare">{webT("publicNav.signIn")}</Link></Button>}
    </section>
  </div></main>;

  const cycleRows = Array.isArray(data.user_stats_by_cycle) ? data.user_stats_by_cycle : null;
  const primaryCycle = cycleRows?.[0];
  const sumRecorded = (key: 'weight'|'total_entries') => cycleRows && cycleRows.every(row=>typeof row[key]==='number'&&Number.isFinite(row[key])&&row[key]>=0)
    ? cycleRows.reduce((total,row)=>total+row[key],0) : null;
  const totalWeight = sumRecorded('weight');
  const totalEntries = sumRecorded('total_entries');
  const isSponsorView = ['brand', 'agency', 'merchant'].includes(activeRole || '');
  const isHostView = activeRole === 'host';
  const activeSponsorPools = sponsorPools?.filter(pool=>pool.status==='active') ?? null;
  const entryRows = Array.isArray(data.recent_entries) ? data.recent_entries : null;
  const historyRows = Array.isArray(data.history) ? data.history : null;
  const drawRows = Array.isArray(data.draws) ? data.draws : null;
  const dateLabel = (value:string) => Number.isFinite(Date.parse(value)) ? new Date(value).toLocaleDateString(currentUiLocale()) : copy.unknown;

  return (
    <main className="promoshare-v8"><div className="promoshare-v8-wrap">
      <SEO
        title="PromoShare - Verified Distribution"
        description="Track how content and sharing generate verified participation and attributable outcomes across Promorang."
      />
      <PromoShareHero totalTickets={totalEntries}
        eligibility={primaryCycle?.eligible===true?'qualified':primaryCycle?.status==='not_qualified'?'not_qualified':primaryCycle?.status==='in_progress'?'in_progress':null}
        onViewEntries={()=>setActiveTab('activity')} />
      <div className="promoshare-v8-content">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="promoshare-v8-tabs">
        <TabsList className="promoshare-v8-tablist">
          <TabsTrigger value="overview">{copy.overview}</TabsTrigger>
          <TabsTrigger value="activity">{copy.entries}</TabsTrigger>
          <TabsTrigger value="cycles">{copy.cycles}</TabsTrigger>
          <TabsTrigger value="history">{copy.history}</TabsTrigger>
        </TabsList>

        {/* OVERVIEW TAB */}
        <TabsContent value="overview" className="space-y-6">
          <dl className="promoshare-v8-metrics">
            <div><dt>{copy.cycleEntries}</dt><dd>{formatRecorded(totalEntries)}</dd></div>
            <div><dt>{copy.cycleWeight}</dt><dd>{formatRecorded(totalWeight)}</dd></div>
            <div><dt>{copy.cycles}</dt><dd>{formatRecorded(drawRows?.length)}</dd></div>
            <div><dt>{copy.recordedResults}</dt><dd>{formatRecorded(historyRows?.length)}</dd></div>
          </dl>

          {/* Primary Cycle Status */}
          {primaryCycle && (
            <Card className="border-primary/20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xl">
                      {primaryCycle.cycle_name || `${primaryCycle.cycle_type} PromoShare`}
                    </CardTitle>
                    <CardDescription>
                      {copy.cycleDetail}
                    </CardDescription>
                  </div>
                  <Badge className={getStatusColor(primaryCycle.status)}>
                    {getStatusLabel(primaryCycle.status)}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="promoshare-v8-row"><span>{copy.weight}</span><strong>{formatRecorded(primaryCycle.weight)}</strong></div>

                {/* Progress to Qualification */}
                {!primaryCycle.eligible && (
                  <div className="space-y-3">
                    <p className="text-sm font-medium">{copy.qualification}</p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          primaryCycle.progress_to_qualify?.moves?.complete ? 'bg-green-500/20 text-green-600' : 'bg-muted text-muted-foreground'
                        }`}>
                          {primaryCycle.progress_to_qualify?.moves?.complete ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Activity className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{webT("promoPushCreatorPage.statVerifiedActions")}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatRecorded(primaryCycle.progress_to_qualify?.moves?.current)} / {formatRecorded(primaryCycle.progress_to_qualify?.moves?.required)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          primaryCycle.progress_to_qualify?.moments?.complete ? 'bg-green-500/20 text-green-600' : 'bg-muted text-muted-foreground'
                        }`}>
                          {primaryCycle.progress_to_qualify?.moments?.complete ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Zap className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{webT("web.joinMomentsTitle")}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatRecorded(primaryCycle.progress_to_qualify?.moments?.current)} / {formatRecorded(primaryCycle.progress_to_qualify?.moments?.required)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          primaryCycle.progress_to_qualify?.referrals?.complete ? 'bg-green-500/20 text-green-600' : 'bg-muted text-muted-foreground'
                        }`}>
                          {primaryCycle.progress_to_qualify?.referrals?.complete ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : (
                            <Share2 className="w-4 h-4" />
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-medium">Refer Friends</p>
                          <p className="text-xs text-muted-foreground">
                            {formatRecorded(primaryCycle.progress_to_qualify?.referrals?.current)} / {formatRecorded(primaryCycle.progress_to_qualify?.referrals?.required)}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {primaryCycle.eligible && (
                  <div className="flex items-center gap-3 p-4 rounded-lg bg-green-500/10 border border-green-500/20">
                    <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                    <div>
                      <p className="font-medium text-green-800 dark:text-green-300">{copy.qualified}</p>
                      <p className="text-sm text-green-700 dark:text-green-400">
                        {copy.weight}: {formatRecorded(primaryCycle.weight)}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {(isSponsorView || isHostView) && (
        <div className="mb-8 grid gap-4 lg:grid-cols-2">
          {isSponsorView && (
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle>{t("promoshare.fundOutcome")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <GuidanceDisclosure
                  id="promoshare:sponsor-outcome"
                  title="How sponsored outcomes work"
                  summary="Brands and merchants define the action, fund delivery or rewards, and measure what actually happened."
                  className="mt-0"
                >
                  <p className="text-sm leading-7 text-muted-foreground">
                    Brands and merchants power content and Moments by defining the action, funding delivery or rewards, and measuring what actually happened.
                  </p>
                </GuidanceDisclosure>
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">{webT("tradingMarketplace.activePools")}</p>
                    <p className="mt-1 text-2xl font-bold">{activeSponsorPools ? formatNumber(activeSponsorPools.length) : copy.unknown}</p>
                  </div>
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">Total Pools</p>
                    <p className="mt-1 text-2xl font-bold">{sponsorPools ? formatNumber(sponsorPools.length) : copy.unknown}</p>
                  </div>
                </div>
                <p className="text-sm leading-7 text-muted-foreground">
                  Connect funding to a Moment, creator prompt, merchant offer, or campaign. PromoShare then attributes qualified visits, check-ins, content, referrals, and sales instead of reporting vague exposure.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to="/sponsor-dashboard">Manage Pools</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/dashboard">Open Brand Dashboard</Link>
                  </Button>
                </div>
                {sponsorPools && sponsorPools.length > 0 && (
                  <div className="space-y-2 pt-2">
                    {sponsorPools.slice(0, 2).map((pool) => (
                      <div key={pool.id} className="rounded-lg border p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium">{pool.cycle_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {formatRecorded(pool.sponsor_config?.prize_pool)} prize pool • {formatRecorded(pool.metrics?.qualified_users)} qualified users
                            </p>
                          </div>
                          <Badge variant="secondary">{pool.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {isHostView && (
            <Card className="border-primary/20">
              <CardHeader>
                <CardTitle>{t("promoshare.hostLayer")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <GuidanceDisclosure
                  id="promoshare:host-layer"
                  title="How your Moments feed PromoShare"
                  summary="Your Moments can build recurring qualification instead of one-off check-ins."
                  className="mt-0"
                >
                  <p className="text-sm leading-7 text-muted-foreground">
                    Hosts influence PromoShare by creating moments that produce verified joins, proof-approved movement, repeat attendance, and credible referral loops. PromoShare should help you see whether your programming is generating durable relevance.
                  </p>
                </GuidanceDisclosure>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-sm font-medium">{webT("web.joinMomentsTitle")}</p>
                    <p className="mt-1 text-xs text-muted-foreground">First-time joins now count into qualification.</p>
                  </div>
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-sm font-medium">Verify Proof</p>
                    <p className="mt-1 text-xs text-muted-foreground">Proof-approved movement now carries higher PromoShare weight.</p>
                  </div>
                  <div className="rounded-lg bg-muted p-3">
                    <p className="text-sm font-medium">Repeat Returns</p>
                    <p className="mt-1 text-xs text-muted-foreground">Recurring activity improves the cycle signal over time.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link to="/moments">{webT("momentRecord.browseMoments")}</Link>
                  </Button>
                  <Button asChild variant="outline" size="sm">
                    <Link to="/create/moment">{webT("findOrAsk.route.createMoment")}</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

        </TabsContent>

        {/* CYCLES TAB */}
        <TabsContent value="cycles" className="space-y-4">
      {/* Featured Pool Banner - PromoShare Homepage Banner ($200/day) */}
      {featuredPools.some(pool=>typeof pool.entity_data?.prize_pool==='number'&&typeof pool.entity_data?.participant_count==='number') && (
        <div className="mb-8">
          {featuredPools.filter(pool=>typeof pool.entity_data?.prize_pool==='number'&&typeof pool.entity_data?.participant_count==='number').map((pool) => (
            <SponsoredPoolBanner
              key={pool.id}
              pool={{
                id: pool.entity_id,
                name: pool.entity_data?.title || 'Featured Pool',
                description: pool.entity_data?.description,
                prize_pool: pool.entity_data?.prize_pool || 0,
                sponsor_name: pool.user?.display_name || 'Sponsor',
                sponsor_logo: pool.user?.profile_image,
                end_date: pool.end_date,
                participant_count: pool.entity_data?.participant_count || 0,
              }}
              onClick={() => window.location.href = `/promoshare?pool=${pool.entity_id}`}
            />
          ))}
        </div>
      )}
          {drawRows?.map((draw) => (
            <Card key={draw.id}>
              <CardHeader>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <CardTitle className="capitalize">{draw.cycle_type} {webT("web.draw")}</CardTitle>
                    <CardDescription>{formatTimeRemaining(draw.end_at)}</CardDescription>
                  </div>
                  <Badge variant="secondary">{formatRecorded(draw.userTickets)} {copy.entries}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <dl className="promoshare-v8-metrics promoshare-v8-cycle-metrics">
                    <div><dt>{copy.recordedPool}</dt><dd>{formatRecorded(draw.jackpot_amount)}</dd><p>{copy.poolUnitsUnverified}</p></div>
                    <div><dt>{copy.entryCount}</dt><dd>{formatRecorded(draw.totalTickets)}</dd></div>
                  </dl>

                  {draw.poolItems && draw.poolItems.length > 0 && (
                    <div className="pt-4 border-t">
                      <p className="text-sm font-medium mb-3">{copy.poolItems}</p>
                      <div className="flex flex-wrap gap-2">
                        {draw.poolItems.map((item) => (
                          <Badge key={item.id} variant="outline" className="px-3 py-1">
                            <Gift className="w-3 h-3 mr-1" />
                            {item.description} ({item.amount} {item.reward_type})
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="mt-4 flex justify-end pt-2 border-t border-border/40">
                    <PromoShareTicketDrawModal
                      jackpotAmount={draw.jackpot_amount}
                      userTickets={draw.userTickets}
                      poolTitle={draw.cycle_type}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {(!drawRows || drawRows.length === 0) && (
            <Card>
              <CardContent className="py-12 text-center">
                <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold mb-2">{drawRows ? copy.noCycles : copy.missingCycles}</h3>
                <p className="text-muted-foreground">{copy.informationOnly}</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ACTIVITY TAB */}
        <TabsContent value="activity" className="space-y-4">
          <section className="promoshare-v8-ledger" aria-labelledby="promoshare-entries-title">
            <header><h2 id="promoshare-entries-title">{copy.entryHistory}</h2><p>{copy.entryHistoryCopy}</p></header>
            {entryRows?.length ? <ul className="promoshare-v8-entry-list">{entryRows.map(entry=><li key={entry.id}>
              <div className="promoshare-v8-entry-icon"><Ticket aria-hidden="true" size={20}/></div>
              <div className="promoshare-v8-entry-content"><h3>{(entry.source_action||entry.source_type||copy.unknown).replaceAll('_',' ')}</h3>
                <p>{entry.cycles?.cycle_name||entry.cycles?.cycle_type||copy.unknown}</p><time>{dateLabel(entry.created_at)}</time>
              </div>
              <div className="promoshare-v8-entry-value"><strong>{formatRecorded(entry.entry_count)}</strong><span>{copy.entries}</span><small>{copy.weight}: {formatRecorded(entry.weight_value)}</small></div>
            </li>)}</ul>:<div className="promoshare-v8-state"><h3>{entryRows?copy.noActivity:copy.missingActivity}</h3><p>{entryRows?copy.noActivityCopy:copy.missingActivityCopy}</p></div>}
          </section>

          {/* Activity by Source */}
          {cycleRows?.map((cycle) => (
            cycle.entries_breakdown && Object.keys(cycle.entries_breakdown).length > 0 && (
              <Card key={cycle.cycle_id}>
                <CardHeader>
                  <CardTitle className="text-base">{cycle.cycle_name || cycle.cycle_type} - Activity Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(cycle.entries_breakdown).map(([source, count]) => (
                      <div key={source} className="p-3 rounded-lg bg-muted text-center">
                        <p className="text-2xl font-bold">{count}</p>
                        <p className="text-xs text-muted-foreground capitalize">{source}s</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )
          ))}
        </TabsContent>

        {/* HISTORY TAB */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>{copy.resultHistory}</CardTitle>
              <CardDescription>{copy.resultHistoryCopy}</CardDescription>
            </CardHeader>
            <CardContent>
              {historyRows && historyRows.length > 0 ? (
                <div className="space-y-3">
                  {historyRows.map((win) => (
                    <div
                      key={win.id}
                    className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-yellow-500/10 flex items-center justify-center">
                          <Trophy className="w-6 h-6 text-yellow-500" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold">{win.prize_description}</p>
                          <p className="text-sm text-muted-foreground">
                            {win.cycles?.cycle_name || win.cycles?.cycle_type} • {win.selection_bucket}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {dateLabel(win.created_at)}
                          </p>
                        </div>
                      </div>
                      <Badge className="promoshare-v8-status">
                        {win.claimed === true ? copy.claimRecorded : win.claimed === false ? copy.claimPending : copy.claimUnknown}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <History className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">{historyRows ? copy.noResults : copy.missingResults}</h3>
                  <p className="text-muted-foreground mb-4">{copy.informationOnly}</p>
                  <Button onClick={() => setActiveTab('cycles')}>
                    {copy.cycles}
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
      </div>
    </div></main>
  );
};

export default PromoShare;
