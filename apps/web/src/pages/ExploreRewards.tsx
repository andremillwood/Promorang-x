import type { TranslationKey } from "@/i18n/translations";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { FormEvent, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Gift, MapPin, Radio, Search, Sparkles } from "lucide-react";
import SEO from "@/components/SEO";
import { DemandSignalObject } from "@/components/promorang/DemandSignalObject";
import { WatchMarketObjectButton } from "@/components/market/WatchMarketObjectButton";
import { useDiscoveryDemand } from "@/hooks/useDiscoveryDemand";
import { useMarket } from "@/contexts/MarketContext";
import { usePublicOffers } from "@/hooks/useOffers";
import { discoverPathHref } from "@/lib/discovery-path";
import { supabase } from "@/integrations/supabase/client";
import { getSiteUrl } from "@/lib/discovery";
import { trackGrowthEvent } from "@/lib/marketing-attribution";
import { CurrentArc } from "@/components/marketing/MarketingPhysics";
import { PromoCardFace } from "@/components/promorang/SignatureObjects";

function signalState(votesRemaining: number, closeness: "unlocking" | "warming" | "early") {
  if (votesRemaining === 0) return "threshold_met" as const;
  if (closeness === "unlocking") return "near_threshold" as const;
  return closeness;
}

export function ExploreRewards() {
  const { t: webT, formatNumber } = useWebI18n();
  const { city, country } = useMarket();
  const rewardLabel = (value: string) => ["coupon", "product", "voucher", "experience", "cash", "gems", "points", "keys", "other"].includes(value)
    ? webT(`customer.rewards.reward.${value}` as TranslationKey) : value.replace(/_/g, " ");
  const fulfillmentLabel = (value: string) => ["merchant_validation", "code", "qr", "automatic", "manual", "shipping"].includes(value)
    ? webT(`customer.rewards.fulfillment.${value}` as TranslationKey) : value.replace(/_/g, " ");
  const { inbox, recordAsk, isLoading } = useDiscoveryDemand(
    city.name,
    country.slug || "jamaica",
    city.id === "all-jamaica" ? undefined : city.id,
  );
  const offersQuery = usePublicOffers();
  const [ask, setAsk] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ query: string; recorded: boolean } | null>(null);

  const responsesQuery = useQuery({
    queryKey: ["public-market-responses", city.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("view_public_moment_directory")
        .select("id, slug, title, venue_name, location, reward, image_url, starts_at, category")
        .not("reward", "is", null)
        .order("starts_at", { ascending: true })
        .limit(8);
      if (error) throw error;
      return (data || []).filter((row) => Boolean(row.reward));
    },
    staleTime: 30_000,
  });

  const liveSignals = useMemo(() => inbox.questions.slice(0, 8), [inbox.questions]);
  const responses = responsesQuery.data || [];
  const offers = (offersQuery.data || []).filter((offer) => ["active", "published", "live"].includes(offer.status)).slice(0, 8);
  const marketName = city.name === "All Jamaica" ? "Jamaica" : city.name;

  async function submitAsk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = ask.trim();
    if (!query || submitting) return;
    setSubmitting(true);
    setResult(null);
    try {
      const recorded = await recordAsk(query);
      setResult({ query, recorded });
      if (recorded) {
        setAsk("");
        void trackGrowthEvent({
          eventName: "market_ask_recorded",
          journey: "participant",
          stage: "captured",
          entityType: "demand_intent",
          entityId: query.toLowerCase().slice(0, 120),
          properties: { city: marketName },
        });
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="marketing-cinematic min-h-screen bg-[#080808] px-5 pb-24 pt-24 text-white sm:px-6">
      <CurrentArc variant="hero" className="marketing-hero-current" />
      <SEO
        title={webT("customer.rewards.seoTitle")}
        description={webT("customer.rewards.seoDescription")}
        url={getSiteUrl("/discover/rewards")}
      />

      <div className="mx-auto max-w-[1320px]">
        <header className="grid gap-8 border-b border-white/10 pb-10 lg:grid-cols-[1fr_.72fr] lg:items-end">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.22em] text-primary">{webT("customer.rewards.wantedMarket", { market: marketName })}</p>
            <h1 className="mt-3 max-w-4xl font-serif text-5xl font-bold leading-[.94] tracking-[-.055em] sm:text-7xl">{webT("customer.rewards.hero")}</h1>
            <p className="mt-5 max-w-2xl text-sm leading-7 text-white/55 sm:text-base">{webT("customer.rewards.intro")}</p>
          </div>
          <div className="rounded-[1.7rem] border border-white/10 bg-white/[0.035] p-5">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">{webT("compression.howWorks")}</p>
            <p className="mt-3 font-serif text-2xl font-bold">{webT("customer.rewards.how")}</p>
            <p className="mt-2 text-xs leading-5 text-white/45">{webT("customer.rewards.howDetail")}</p>
          </div>
        </header>

        <section className="grid gap-8 border-b border-white/10 py-12 lg:grid-cols-[.72fr_1.28fr]">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">{webT("customer.rewards.looking")}</p>
            <h2 className="mt-3 font-serif text-4xl font-bold tracking-[-.04em]">{webT("customer.rewards.tell")}</h2>
            <p className="mt-3 max-w-lg text-sm leading-6 text-white/50">{webT("customer.rewards.askDetail")}</p>
          </div>
          <form onSubmit={submitAsk} className="self-end">
            <div className="flex flex-col gap-2 rounded-[1.4rem] border border-white/12 bg-white/[0.045] p-2 sm:flex-row">
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <Search className="h-4 w-4 shrink-0 text-primary" />
                <input
                  value={ask}
                  onChange={(event) => { setAsk(event.target.value); setResult(null); }}
                  placeholder={webT("customer.rewards.placeholder")}
                  className="min-h-12 w-full bg-transparent text-sm outline-none placeholder:text-white/25"
                />
              </div>
              <button type="submit" disabled={!ask.trim() || submitting} className="min-h-12 rounded-[1rem] bg-primary px-5 text-xs font-black uppercase tracking-[0.12em] text-black disabled:opacity-40">
                {submitting ? webT("funnel.saving") : webT("customer.rewards.keepLooking")}
              </button>
            </div>
            {result ? (
              <p className={`mt-3 text-xs leading-5 ${result.recorded ? "text-emerald-300" : "text-amber-200"}`}>
                {result.recorded
                  ? webT("customer.rewards.recorded", { query: result.query })
                  : webT("customer.rewards.recordFailed", { query: result.query })}
              </p>
            ) : null}
          </form>
        </section>

        <section className="py-14" id="wanted">
          <div className="mb-7 flex flex-col gap-3 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">{webT("publicNav.wanted")}</p>
              <h2 className="mt-2 font-serif text-4xl font-bold tracking-[-.04em]">{webT("customer.rewards.whatAsking")}</h2>
            </div>
            <p className="max-w-md text-xs leading-5 text-white/40">{webT("customer.rewards.votesNotice")}</p>
          </div>

          {isLoading ? <p className="text-sm text-white/40">{webT("publicDiscover.loadingWants")}</p> : liveSignals.length ? (
            <div className="grid gap-5 lg:grid-cols-2">
              {liveSignals.map((question) => {
                const href = discoverPathHref(question.poll.question);
                return (
                  <div key={question.poll.id} className="space-y-3">
                    <DemandSignalObject
                      city={marketName}
                      title={question.poll.question}
                      leadingOption={question.leading?.text || null}
                      demandCount={question.poll.totalVotes || 0}
                      threshold={question.poll.thresholdForMoment || null}
                      matchedAsk={question.matchedAsks[0] || null}
                      responseLabel={question.poll.targetUnlockPerk || null}
                      href={href}
                      state={signalState(question.votesRemaining, question.closeness)}
                    />
                    <WatchMarketObjectButton
                      type="demand"
                      id={question.poll.id}
                      title={question.poll.question}
                      subtitle={webT(question.poll.totalVotes === 1 ? "customer.rewards.voteOne" : "customer.rewards.voteOther", { count: formatNumber(question.poll.totalVotes || 0), market: marketName })}
                      href={href}
                      metadata={{ city: marketName, recordedVotes: question.poll.totalVotes || 0 }}
                      compact
                    />
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[1.7rem] border border-dashed border-white/12 p-7">
              <Radio className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-serif text-2xl font-bold">{webT("customer.rewards.noAsks")}</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">{webT("customer.rewards.firstAsk")}</p>
              <Link to="/discover" className="mt-5 inline-flex items-center gap-2 text-sm font-black text-primary">{webT("about.explore")} <ArrowRight className="h-4 w-4" /></Link>
            </div>
          )}
        </section>

        <section className="border-t border-white/10 py-14" id="offers">
          <div className="mb-7 grid gap-4 border-b border-white/10 pb-5 lg:grid-cols-[1fr_.6fr] lg:items-end">
            <div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">{webT("customer.rewards.offersPerks")}</p>
              <h2 className="mt-2 font-serif text-4xl font-bold tracking-[-.04em]">{webT("customer.rewards.availableNow")}</h2>
            </div>
            <p className="text-xs leading-5 text-white/40">{webT("customer.rewards.offerTerms")}</p>
          </div>

          {offersQuery.isLoading ? <p className="text-sm text-white/40">{webT("customer.rewards.loadingOffers")}</p> : offersQuery.isError ? <div className="border border-dashed border-amber-300/20 p-7"><Gift className="h-6 w-6 text-amber-300" /><h3 className="mt-4 text-2xl font-black">{webT("customer.rewards.offersFailed")}</h3><p className="mt-2 text-sm leading-6 text-white/45">{webT("release.58")}</p></div> : offers.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {offers.map((offer) => (
                <article key={offer.id} className="flex min-h-[250px] flex-col border border-white/10 bg-white/[0.025] p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-orange-400/30 bg-orange-400/10 text-orange-300"><Gift className="h-5 w-5" /></div>
                  <p className="mt-5 text-[9px] font-black uppercase tracking-[0.16em] text-primary">{rewardLabel(offer.reward_type)}</p>
                  <h3 className="mt-2 text-xl font-black leading-tight">{offer.title}</h3>
                  {offer.description ? <p className="mt-3 line-clamp-3 text-xs leading-5 text-white/45">{offer.description}</p> : null}
                  <div className="mt-auto border-t border-white/10 pt-4 text-[10px] uppercase tracking-[0.1em] text-white/35">
                    {typeof offer.quantity_total === "number"
                      ? webT("customer.rewards.availableQuantity", { count: formatNumber(Math.max(0, offer.quantity_total - offer.quantity_reserved - offer.quantity_redeemed)) })
                      : webT("customer.rewards.checkTerms")}
                    <span className="mx-2">·</span>
                    {fulfillmentLabel(offer.fulfillment_type)}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="border border-dashed border-white/12 p-7">
              <Gift className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-serif text-2xl font-bold">{webT("web.noDirectOffers")}</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">{webT("customer.rewards.checkMoments")}</p>
            </div>
          )}
        </section>

        <section className="border-t border-white/10 py-14" id="responses">
          <div className="mb-7 grid gap-4 border-b border-white/10 pb-5 lg:grid-cols-[1fr_.6fr] lg:items-end">
            <div>
              <p className="font-mono text-[10px] font-black uppercase tracking-[0.2em] text-primary">{webT("customer.rewards.momentsExtra")}</p>
              <h2 className="mt-2 font-serif text-4xl font-bold tracking-[-.04em]">{webT("customer.rewards.plans")}</h2>
            </div>
            <p className="text-xs leading-5 text-white/40">{webT("customer.rewards.joinDetails")}</p>
          </div>

          {responsesQuery.isLoading ? <p className="text-sm text-white/40">{webT("customer.rewards.loadingResponses")}</p> : responsesQuery.isError ? <div className="border border-dashed border-amber-300/20 p-7"><Sparkles className="h-6 w-6 text-amber-300" /><h3 className="mt-4 text-2xl font-black">{webT("customer.rewards.momentsFailed")}</h3><p className="mt-2 text-sm leading-6 text-white/45">{webT("release.58")}</p></div> : responses.length ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {responses.map((moment) => {
                const href = `/moments/${moment.slug || moment.id}`;
                return (
                  <article key={moment.id} className="overflow-hidden rounded-[1.6rem] border border-white/10 bg-white/[0.025]">
                    <div className="relative h-36 bg-white/[0.04]">
                      {moment.image_url ? <img src={moment.image_url} alt="" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center"><Sparkles className="h-7 w-7 text-white/15" /></div>}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full border border-emerald-300/20 bg-black/65 px-2.5 py-1 text-[9px] font-black uppercase tracking-[0.14em] text-emerald-200"><CheckCircle2 className="mr-1 inline h-3 w-3" />{webT("discover.shareLiveMoment")}</span>
                    </div>
                    <div className="p-4">
                      <p className="text-[9px] font-black uppercase tracking-[0.16em] text-primary">{moment.category || webT("promoShare.typeMoment")}</p>
                      <h3 className="mt-2 font-serif text-xl font-bold leading-tight">{moment.title}</h3>
                      <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-white/40"><MapPin className="mt-0.5 h-3 w-3 shrink-0 text-primary" />{moment.venue_name || moment.location || webT("web.locationOnMoment")}</p>
                      <div className="mt-4 rounded-xl border border-white/10 bg-black/25 p-3">
                        <p className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-white/35"><Gift className="h-3 w-3 text-primary" />{webT("customer.rewards.included")}</p>
                        <p className="mt-1 text-xs font-bold text-white/75">{moment.reward}</p>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link to={href} className="inline-flex min-h-9 items-center gap-2 rounded-full bg-primary px-4 text-[11px] font-black text-black">{webT("auth.open")} <ArrowRight className="h-3.5 w-3.5" /></Link>
                        <WatchMarketObjectButton type="moment" id={String(moment.id)} title={moment.title || webT("promoShare.typeMoment")} subtitle={moment.reward || null} image={moment.image_url || null} href={href} compact />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[1.7rem] border border-dashed border-white/12 p-7">
              <Gift className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-serif text-2xl font-bold">{webT("customer.rewards.noMoments")}</h3>
              <p className="mt-2 max-w-xl text-sm leading-6 text-white/45">{webT("customer.rewards.keepExploring")}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default ExploreRewards;
