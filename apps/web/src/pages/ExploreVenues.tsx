import { placeFilters } from "@/i18n/place-filters";
import { DirectoryHeader, DirectoryAction } from "@/components/discovery/DirectoryHeader";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import SEO from "@/components/SEO";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, ChevronLeft, ChevronRight, MapPin, Search, Star } from "lucide-react";
import { getSiteUrl } from "@/lib/discovery";
import { useI18n } from "@/i18n/I18nContext";
import { useMarket } from "@/contexts/MarketContext";
import { venueDirectoryMarket } from "@/lib/venue-directory-market";
import { venueDirectoryCopy } from "@/i18n/venue-directory-copy";

type PublicVenue = Tables<"view_public_venue_directory"> & {
  listing_status?: "claimed" | "unclaimed" | null;
  attribution_text?: string | null;
  parish?: string | null;
  parish_slug?: string | null;
};

const pageSize = 48;

const venueTypes = ["all", "restaurant", "bar", "retail", "fitness", "wellness", "cafe"] as const;

const ExploreVenues = () => {
  const { country, city } = useMarket();
  // A market change must never reuse the old market's page or parish filter.
  return <MarketVenueDirectory key={`${country.code}:${city.id}`} country={country} city={city} />;
};

const MarketVenueDirectory = ({ country, city }: Pick<ReturnType<typeof useMarket>, "country" | "city">) => {

  const { t, formatNumber, locale } = useI18n();
  const labels = placeFilters[locale];
  const copy = venueDirectoryCopy[locale];
  const market = venueDirectoryMarket(country, city);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeVenueType, setActiveVenueType] = useState("all");
  const [activeParish, setActiveParish] = useState("all");
  const [page, setPage] = useState(0);

  const venuesQuery = useQuery({
    queryKey: ["explore-venues", country.code, city.id, activeVenueType, activeParish, searchQuery, page],
    queryFn: async () => {
      let query = (supabase as any)
        .from("view_public_venue_directory")
        .select("*", { count: "exact" })
        .in("country_slug", market.countrySlugs);

      if (market.placeFilter) query = query.or(market.placeFilter);

      if (activeVenueType !== "all") {
        query = query.eq("venue_type", activeVenueType);
      }
      if (market.isJamaica && market.parishes.includes(activeParish)) query = query.eq("parish", activeParish);
      const search = searchQuery.trim().replace(/[,%()]/g, " ");
      if (search) query = query.or(`name.ilike.%${search}%,city.ilike.%${search}%,parish.ilike.%${search}%,venue_type.ilike.%${search}%`);

      // The exact count and page are both computed from the same market filters.
      const { data, error, count } = await query
        .order("popularity_score", { ascending: false, nullsFirst: false })
        .order("id", { ascending: true })
        .range(page * pageSize, page * pageSize + pageSize - 1);
      if (error) throw error;
      return { venues: (data || []) as PublicVenue[], count: count || 0 };
    },
  });
  const filteredVenues = venuesQuery.data?.venues || [];
  const totalVenues = venuesQuery.data?.count || 0;
  const totalPages = Math.max(1, Math.ceil(totalVenues / pageSize));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SEO
        title={t("venues.seoTitle")}
        description={t("venues.seoCopy")}
        url={getSiteUrl("/explore/venues")}
        schema={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: t("venues.seoTitle"),
          description: t("venues.seoCopy"),
        }}
      />

      <section className="directory-body">
        <div>
          <DirectoryHeader kind="places" title={t("findOrAsk.resultPlaces")} area={city.name}>
            <DirectoryAction to="/discover/moments">{t("venues.browseMoments")}</DirectoryAction>
          </DirectoryHeader>
          <div>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(event) => { setSearchQuery(event.target.value); setPage(0); }}
                aria-label={market.isJamaica ? t("venues.search") : copy.search}
                placeholder={market.isJamaica ? t("venues.search") : copy.search}
                className="h-12 pl-11"
              />
            </div>
            <div className="directory-options">
              {venueTypes.map((venueType) => (
                <button
                  key={venueType}
                  aria-pressed={activeVenueType === venueType}
                  type="button"
                  onClick={() => { setActiveVenueType(venueType); setPage(0); }}
                  className={` px-4 py-2 text-sm font-medium transition-[color,background-color,border-color,opacity,box-shadow,transform,filter] ${
                    activeVenueType === venueType
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary hover:bg-secondary/80"
                  }`}
                >
                  {venueType === "all" ? t("venues.allTypes") : labels[venueType]}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-3 border-t border-border pt-4">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              {market.isJamaica ? (
                <>
                  <label htmlFor="parish-filter" className="sr-only">{city.id === "all-jamaica" ? t("venues.allParishes") : copy.allAreaParishes}</label>
                  <select id="parish-filter" value={activeParish} onChange={(event) => { setActiveParish(event.target.value); setPage(0); }} className="h-11 w-full min-w-0 max-w-xs rounded-xl border border-border bg-background px-3 text-sm font-semibold">
                    <option value="all">{city.id === "all-jamaica" ? t("venues.allParishes") : copy.allAreaParishes}</option>
                    {market.parishes.map((parish) => <option key={parish} value={parish}>{parish}</option>)}
                  </select>
                </>
              ) : <span className="text-sm font-semibold">{city.name} · {city.countryName}</span>}

            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-2xl font-bold">{t("venues.browse")}</h2>
              <p className="text-sm text-muted-foreground">{t("venues.browseCopy")}</p>
            </div>
            {!venuesQuery.isLoading && !venuesQuery.isError ? (
              <Badge role="status" variant="outline" className="">
                {t("venues.count", { count: formatNumber(totalVenues) })}
              </Badge>
            ) : null}
          </div>

          {venuesQuery.isLoading ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <Skeleton key={index} className="h-72 rounded-3xl" />
              ))}
            </div>
          ) : venuesQuery.isError ? (
            <div role="alert" className="mt-6 rounded-3xl border border-border px-6 py-12 text-center">
              <p>{copy.loadError}</p>
              <Button className="mt-4" variant="outline" onClick={() => void venuesQuery.refetch()}>{copy.retry}</Button>
            </div>
          ) : filteredVenues.length > 0 ? (
            <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredVenues.map((venue) => {
                const venuePath = `/venues/${venue.slug || venue.id}`;
                const ratingValue = typeof venue.avg_rating === "number" ? venue.avg_rating.toFixed(1) : null;

                return (
                  <Link
                    key={venue.id}
                    to={venuePath}
                    className="group  border border-border rounded-2xl bg-card p-5 transition-[color,background-color,border-color,opacity,box-shadow,transform,filter] hover:-translate-y-1 hover:border-primary/30"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div className=" bg-primary/10 p-3 text-primary">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-serif text-2xl font-bold text-foreground group-hover:text-primary">
                            {venue.name || labels.unknown}
                          </p>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {[venue.city, venue.country].filter(Boolean).join(", ") || venue.location || labels.location}
                          </p>
                        </div>
                      </div>
                      {venue.verification_status === "verified" ? (
                        <Badge variant="secondary" className="">{t("venues.verified")}</Badge>
                      ) : venue.listing_status === "unclaimed" ? (
                        <Badge variant="outline" className="">{t("venues.unclaimed")}</Badge>
                      ) : (
                        <Badge variant="outline" className="">{t("venues.unverified")}</Badge>
                      )}
                    </div>

                    {venue.description ? (
                      <p className="mt-4 line-clamp-3 text-sm text-muted-foreground">{venue.description}</p>
                    ) : null}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {venue.venue_type ? (
                        <Badge variant="outline" className=" capitalize">{venue.venue_type.replace(/_/g, " ")}</Badge>
                      ) : null}
                      {typeof venue.active_moments_count === "number" ? (
                        <Badge variant="outline" className="">{labels.active} · {formatNumber(venue.active_moments_count)}</Badge>
                      ) : null}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <div className=" bg-muted/40 p-3">
                        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">{t("venues.hosted")}</p>
                        <p className="mt-2 text-lg font-semibold text-foreground">{venue.total_moments_hosted ?? "—"}</p>
                      </div>
                      <div className=" bg-muted/40 p-3">
                        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground">{t("venues.checkins")}</p>
                        <p className="mt-2 text-lg font-semibold text-foreground">{venue.total_checkins ?? "—"}</p>
                      </div>
                    </div>

                    <div className="mt-5 flex items-center justify-between text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-primary" />
                        <span className="truncate">{venue.location || venue.address || labels.view}</span>
                      </div>
                      {ratingValue ? (
                        <div className="flex items-center gap-1 text-foreground">
                          <Star className="h-4 w-4 fill-current text-amber-500" />
                          <span>{ratingValue}</span>
                        </div>
                      ) : null}
                    </div>
                    {venue.listing_status === "unclaimed" ? (
                      <p className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
                        {labels.source} · {venue.attribution_text || labels.ownership}
                      </p>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ) : (
            <div role="status" className="mt-6 rounded-3xl border border-dashed border-border bg-muted/20 px-6 py-12 text-center">
              <h3 className="font-serif text-2xl font-bold">{labels.empty}</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {labels.hint}
              </p>
              {(searchQuery || activeVenueType !== "all" || activeParish !== "all" || page > 0) &&
                <Button variant="outline" className="mt-4" onClick={() => {
                  setSearchQuery(""); setActiveVenueType("all"); setActiveParish("all"); setPage(0);
                }}>{t("directory.clear")}</Button>}
            </div>
          )}
          <div className="mt-6 flex flex-wrap gap-5 font-semibold text-primary">
            <Link className="py-3" to="/scenes">{t("publicHome.filterScenes")}</Link>
            <Link className="py-3" to="/discover/rewards">{t("people.available")}</Link>
          </div>
          {!venuesQuery.isError && totalPages > 1 ? (
            <nav aria-label={labels.pages} className="mt-8 flex items-center justify-center gap-3">
              <Button variant="outline" disabled={page === 0 || venuesQuery.isFetching} onClick={() => setPage((value) => Math.max(0, value - 1))}><ChevronLeft className="mr-1 h-4 w-4" />{labels.previous}</Button>
              <span className="text-sm font-semibold">{page + 1} {t("web.of")} {totalPages}</span>
              <Button variant="outline" disabled={page + 1 >= totalPages || venuesQuery.isFetching} onClick={() => setPage((value) => value + 1)}>{t("onboarding.next")}<ChevronRight className="ml-1 h-4 w-4" /></Button>
            </nav>
          ) : null}
        </div>
      </section>
    </div>
  );
};

export default ExploreVenues;
