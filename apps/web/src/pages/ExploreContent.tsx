import { DirectoryTools } from "@/components/discovery/DirectoryTools";
import { CultureLinks } from "@/components/discovery/CultureLinks";
import { DirectoryHeader, DirectoryAction } from "@/components/discovery/DirectoryHeader";
import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SEO from "@/components/SEO";
import { DirectoryContentCard } from "@/components/content/DirectoryContentCard";
import { usePublicContentDirectory } from "@/hooks/usePublicContentDirectory";
import { isPublicContentId } from "@/lib/public-content-directory";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Search } from "lucide-react";
import { getSiteUrl } from "@/lib/discovery";
import { useI18n } from "@/i18n/I18nContext";

const ExploreContent = () => {
  const { t, formatNumber } = useI18n();
  const [params, setParams] = useSearchParams();
  const searchQuery = params.get("q") || "";
  function setSearchQuery(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set("q", value);
    else next.delete("q");
    setParams(next, { replace: true, preventScrollReset: true });
  }
  const requested = params.getAll("content");
  const focused = requested.length > 0;
  const validId = requested.length === 1 && isPublicContentId(requested[0]) ? requested[0].toLowerCase() : undefined;
  // Invalid or ambiguous deep links never degrade into an unfiltered directory read.
  const contentQuery = usePublicContentDirectory({contentId:validId,enabled:!focused || Boolean(validId)});

  const platform = params.get("platform") || "all";
  const platforms = Array.from(new Set((contentQuery.data || []).map(row => row.platform).filter((v): v is string => !!v))).sort();
  function changePlatform(value: string, reset = false) {
    const next = new URLSearchParams(params);
    if (value === "all") next.delete("platform");
    else next.set("platform", value);
    if (reset) next.delete("q");
    setParams(next, { preventScrollReset: true });
  }

  const filteredContent = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (contentQuery.isError || contentQuery.isLoading) return [];


    return (contentQuery.data || []).filter((item) => {
      if (platform !== "all" && item.platform !== platform) return false;
      if (!query) return true;
      const brands = Array.isArray(item.associated_brand_names) ? item.associated_brand_names.join(" ") : "";
      return [
        item.title,
        item.description,
        item.platform,
        item.venue_name,
        item.location,
        item.city,
        item.country,
        item.category,
        brands,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
  }, [contentQuery.data, contentQuery.isError, contentQuery.isLoading, searchQuery, platform]);

  if (focused) {
    const item = validId && !contentQuery.isError && !contentQuery.isLoading ? (contentQuery.data || []).find(row=>row.id === validId) : undefined;
    return <div className="min-h-screen bg-background text-foreground">
      <SEO title={item ? item.title : t("contentExplore.seoTitle")} description={item?.description || t("contentExplore.seoDescription")} url={getSiteUrl("/discover/content")} />
      <main className="mx-auto max-w-3xl px-4 pb-24 pt-6 sm:px-6">
        <Link to="/discover/content" className="mb-4 inline-flex min-h-11 items-center gap-2 font-semibold text-primary"><ArrowLeft size={18} aria-hidden="true"/>{t("feed.browseAllContent")}</Link>
        {validId && contentQuery.isLoading ? <div role="status" aria-label={t("common.loading")}><Skeleton className="aspect-video rounded-xl"/><Skeleton className="mt-3 h-20 rounded-xl"/></div> : validId && contentQuery.isError ? <div role="status" className="space-y-3"><p>{t("feed.contentReadError")}</p><Button variant="outline" disabled={contentQuery.isFetching} onClick={()=>void contentQuery.refetch()}>{t(contentQuery.isFetching ? "common.tryingAgain" : "feed.retry")}</Button></div> : item ? <DirectoryContentCard item={item} focused/> : <p role="status">{t("feed.contentUnavailable")}</p>}
      </main>
    </div>;
  }


  const searchBox = (
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                aria-label={t("contentExplore.search")}
                placeholder={t("media.search")}
                className="h-12 pl-11"
              />
            </div>
  );
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO
        title={t("contentExplore.seoTitle")}
        description={t("contentExplore.seoDescription")}
        url={getSiteUrl("/discover/content")}
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("contentExplore.seoTitle"),
          description: t("contentExplore.seoDescription"),
        }}
      />

      <section className="directory-body">
        <div>
          <DirectoryHeader kind="content" title={t("contentExplore.badge")}>
            <DirectoryAction to="/for-you">{t("contentExplore.forYou")}</DirectoryAction>
            <DirectoryAction to="/discover/moments">{t("contentExplore.browseMoments")}</DirectoryAction>
          </DirectoryHeader>
          <CultureLinks />
          {platforms.length > 1 || platform !== "all" ? (
            <DirectoryTools label={t("media.platform")} search={searchBox} filter={{
              value: platform,
              choices: [{id:"all",label:t("media.all")}, ...platforms.map(id => ({id,label:id}))],
              select: changePlatform,
            }} />
          ) : searchBox}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">{t("contentExplore.browseTitle")}</h2>
            {!contentQuery.isLoading && !contentQuery.isError ? (
              <Badge role="status" variant="outline" className="rounded-full">
                {t("contentExplore.count", { count: formatNumber(filteredContent.length) })}
              </Badge>
            ) : null}
          </div>

          {contentQuery.isLoading ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-80 rounded-3xl" />
              ))}
            </div>
          ) : contentQuery.isError ? (<div role="status" className="mt-6 space-y-3"><p>{t("feed.contentReadError")}</p><Button variant="outline" disabled={contentQuery.isFetching} onClick={()=>void contentQuery.refetch()}>{t(contentQuery.isFetching ? "common.tryingAgain" : "feed.retry")}</Button></div>) : filteredContent.length > 0 ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredContent.map((item) => (
                <DirectoryContentCard key={item.id} item={item} />
              ))}
            </div>
          ) : (
            <div role="status" className="mt-6 rounded-3xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
              <h3 className="font-serif text-2xl font-bold">{t("contentExplore.empty")}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("contentExplore.emptyCopy")}
              </p>
              {(searchQuery || platform !== "all") && <Button variant="outline" onClick={()=>changePlatform("all", true)}>{t("directory.clear")}</Button>}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default ExploreContent;
