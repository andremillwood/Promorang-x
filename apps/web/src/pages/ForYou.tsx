import { useMusicLibrary } from "@/music/library";
import { musicCopy } from "@/i18n/music-copy";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, MapPin, MoonStar, Gift } from "lucide-react";
import { useForYouFeed } from "@/hooks/useFeed";
import type { FeedIntent } from "@/services/feed";
import { FeedStream } from "@/components/feed/FeedStream";
import { HomeFeedToggle } from "@/components/feed/HomeFeedToggle";
import { DiscoveriesFeedSection } from "@/components/discovery/DiscoveriesFeedSection";
import { readStoredDiscoverQuery } from "@/lib/discovery-path";
import { cn } from "@/lib/utils";
import { useI18n } from "@/i18n/I18nContext";
import { TranslationKey } from "@/i18n/translations";

const lenses: Array<{
  value: FeedIntent | null;
  labelKey: TranslationKey;
  icon: typeof Compass;
  descKey: TranslationKey;
}> = [
  { value: null, labelKey: "forYou.lensForYou", icon: Compass, descKey: "forYou.lensForYouDesc" },
  { value: "nearby", labelKey: "activation.feedSavedArea", icon: MapPin, descKey: "activation.feedSavedAreaDesc" },
  { value: "tonight", labelKey: "activation.feedEvening", icon: MoonStar, descKey: "activation.feedEveningDesc" },
];

const ForYou = () => {
  const { t,locale } = useI18n();
  const musicText=musicCopy(locale);
  const [activeIntent, setActiveIntent] = useState<FeedIntent | null>(null);
  const feedQuery = useForYouFeed(activeIntent);
  const {query:musicQuery}=useMusicLibrary(activeIntent===null);
  const songs=activeIntent===null?(musicQuery.data?.songs||[]):[];
  const savedAsk = readStoredDiscoverQuery();
  const rankedItems = useMemo(
    () => feedQuery.data?.feed || [],
    [feedQuery.data],
  );

  return (
    <main className="participation-surface relative min-h-screen px-3 pb-20 sm:px-5">
      <HomeFeedToggle />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[34rem] bg-[radial-gradient(circle_at_12%_0%,rgba(255,106,0,.11),transparent_38%)]" />

      <header className="relative border-b border-border py-4 sm:py-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t("forYou.lensForYou")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("activation.feedVerified")}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/discover?tab=discoveries" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold">
              <Compass className="h-4 w-4 text-primary" /><span>{savedAsk ? t("discover.pathContinueAsk", {query:savedAsk}) : t("findOrAsk.entry")}</span>
            </Link>
            <Link to="/discover?tab=perks" className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3 text-xs font-semibold">
              <Gift className="h-4 w-4 text-primary" /><span>{t("activation.feedBenefits")}</span>
            </Link>
          </div>
        </div>
      </header>

      <section aria-label={t("activation.feedLens")} className="sticky top-[72px] z-20 border-b border-border bg-background/90 py-3 backdrop-blur-2xl lg:top-0">
        <div className="flex gap-1 overflow-x-auto pb-1 sm:flex-wrap">
          {lenses.map((lens) => {
            const isActive = activeIntent === lens.value;
            return (
              <button
                key={lens.labelKey}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveIntent(lens.value)}
                className={cn(
                  "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-left transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-black",
                  isActive ? "border-primary bg-primary text-black shadow-[0_8px_30px_rgba(0,0,0,.24)]" : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full", isActive ? "bg-primary text-black" : "bg-muted text-muted-foreground")}><lens.icon className="h-3.5 w-3.5" /></span>
                <span className="whitespace-nowrap text-xs font-bold">{t(lens.labelKey)}</span>
              </button>
            );
          })}
        </div>
        {activeIntent ? <p className="mt-1 text-xs text-muted-foreground">{t(lenses.find(lens=>lens.value===activeIntent)!.descKey)}</p> : null}
      </section>

      <section className="relative pt-4 sm:pt-5" aria-label={t("activation.feedResults")}>
        {activeIntent===null&&musicQuery.isError?<p role="status" className="mb-3 text-sm text-muted-foreground">{musicText.unavailable} <button type="button" className="min-h-11 underline" onClick={()=>musicQuery.refetch()}>{musicText.retry}</button></p>:null}
        {feedQuery.isError ? (
          <div role="alert" className="space-y-3 rounded-2xl border border-border p-4">
            <p>{t("activation.feedUnavailable")}</p>
            <button type="button" className="min-h-11 rounded-xl bg-primary px-4 text-black" onClick={() => void feedQuery.refetch()}>{t("release.18")}</button>
          </div>
        ) : (
          <>
            {!!feedQuery.data?.meta.partial_sources?.length && <p role="status" className="mb-3 text-sm text-muted-foreground">{t("activation.feedPartial")}</p>}
            <FeedStream
              items={rankedItems}
              songs={songs}
              isLoading={(feedQuery.isLoading||(activeIntent===null&&musicQuery.isLoading))&&!rankedItems.length&&!songs.length}
              isRefreshing={feedQuery.isFetching||(activeIntent===null&&musicQuery.isFetching)}
              onRefresh={() => {void feedQuery.refetch();if(activeIntent===null)void musicQuery.refetch();}}
            />
          </>
        )}
        {feedQuery.isError&&songs.length>0?<FeedStream items={[]} songs={songs} isLoading={false}/>:null}
      </section>
      <DiscoveriesFeedSection />
    </main>
  );
};

export default ForYou;
