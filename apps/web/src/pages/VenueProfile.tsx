import { hasActionableCommerceListing } from "@/lib/commerce-provenance";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { currentUiLocale } from "@/i18n/geo-locale";
import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import SEO from "@/components/SEO";
import { seoText } from "@/i18n/seo-copy";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MasonryGrid } from "@/components/MasonryGrid";
import { MomentCard } from "@/components/MomentCard";
import { PublicContentCard, type PublicContentItem } from "@/components/content/PublicContentCard";
import { buildLocationPath, formatLocationLabel, getSiteUrl } from "@/lib/discovery";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, ShoppingBag, Star, Telescope } from "lucide-react";
import { useClaimVenueEnrichment, useVenueEnrichment } from "@/hooks/useVenueEnrichment";
import { toast } from "sonner";
import { useI18n } from "@/i18n/I18nContext";
import { importedListingCopy } from "@/i18n/imported-listing-copy";
import { AFTRHRS_COPY, SEA_DECK_VENUE_ID } from "@promorang/shared";
import { discoveryWorkspaceCopy } from "@/i18n/discovery-workspace-copy";
import { commerceDisplayPrice } from "@/lib/commerce-display-price";
import "@/components/discovery/DiscoveryWorkspace.css";
import { importedListingClaimPath } from "@/lib/imported-listing-claims";
import { ClaimedVenueEditor } from "@/components/venues/ClaimedVenueEditor";

const ALLOW_STATIC_VENUE_FIXTURES = import.meta.env.DEV;

const SEA_DECK_FALLBACK: PublicVenueRow = {
  id: SEA_DECK_VENUE_ID,
  slug: "sea-deck",
  name: "Sea Deck",
  description: AFTRHRS_COPY.venue,
  location: "Orchid Village, Kingston",
  city: "Kingston",
  city_slug: "kingston",
  country: "Jamaica",
  country_slug: "jamaica",
  address: "Orchid Village, 20 Barbican Road, Kingston",
  venue_type: "nightlife",
  avg_rating: null,
  popularity_score: null,
  active_moments_count: 1,
  verification_status: "verified",
  listing_status: "claimed",
  images: [
    { url: "/campaigns/aftrhrs/flyer.jpg", alt: "AftrHrs at Sea Deck" },
    { url: "/campaigns/aftrhrs/invite.jpg", alt: "AftrHrs invitation" },
  ],
};

type CommerceListing = Tables<"view_public_commerce_directory">;

interface PublicVenueRow {
  id: string;
  slug: string | null;
  name: string;
  description: string | null;
  location: string | null;
  city: string | null;
  city_slug: string | null;
  country: string | null;
  country_slug: string | null;
  address: string | null;
  venue_type: string | null;
  avg_rating: number | null;
  popularity_score: number | null;
  active_moments_count: number | null;
  verification_status: string | null;
  listing_status?: "claimed" | "unclaimed" | null;
  source_url?: string | null;
  attribution_text?: string | null;
  images?: Array<{ url?: string; alt?: string } | string> | null;
}

interface PublicMomentDirectoryRow {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  category: string | null;
  city: string | null;
  country: string | null;
  location: string | null;
  venue_name: string | null;
  image_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  reward: string | null;
  host_id: string | null;
  is_active: boolean;
  participant_count: number;
  recurrence_enabled?: boolean | null;
  recurrence_frequency?: "daily" | "weekly" | "monthly" | null;
  recurrence_interval?: number | null;
  recurrence_by_weekday?: number[] | null;
  recurrence_timezone?: string | null;
  recurrence_until?: string | null;
  recurrence_count?: number | null;
}

export default function VenueProfile() {
  const { t: webT } = useI18n();
  const { t, locale } = useI18n();
  const copy = discoveryWorkspaceCopy[locale] || discoveryWorkspaceCopy.en;
  const { slug = "" } = useParams<{ slug: string }>();

  const venueQuery = useQuery({
    queryKey: ["venue-profile", slug],
    queryFn: async () => {
      try {
        const { data, error } = await supabase
          .from("view_public_venue_directory")
          .select("*")
          .eq("slug", slug)
          .maybeSingle();

        if (error) throw error;
        return (data as PublicVenueRow | null) ?? (ALLOW_STATIC_VENUE_FIXTURES && slug === "sea-deck" ? SEA_DECK_FALLBACK : null);
      } catch (error) {
        if (ALLOW_STATIC_VENUE_FIXTURES && slug === "sea-deck") return SEA_DECK_FALLBACK;
        throw error;
      }
    },
    enabled: Boolean(slug),
    retry: ALLOW_STATIC_VENUE_FIXTURES && slug === "sea-deck" ? 0 : 3,
  });

  const momentsQuery = useQuery({
    queryKey: ["venue-moments", slug],
    queryFn: async () => {
        const { data, error } = await supabase
          .from("view_public_moment_directory")
          .select("*")
          .eq("venue_slug", slug)
          .eq("is_active", true)
          .order("starts_at", { ascending: true });

        if (error) throw error;
        const rows = (data || []) as PublicMomentDirectoryRow[];
        return rows;
    },
    enabled: Boolean(slug),
    retry: ALLOW_STATIC_VENUE_FIXTURES && slug === "sea-deck" ? 0 : 3,
  });

  const contentQuery = useQuery({
    queryKey: ["venue-content", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("view_public_content_directory")
        .select("*")
        .eq("venue_slug", slug)
        .order("posted_at", { ascending: false, nullsFirst: false });

      if (error) throw error;
      return (data || []) as PublicContentItem[];
    },
    enabled: Boolean(slug),
  });

  const commerceQuery = useQuery({
    queryKey: ["venue-commerce", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("view_public_commerce_directory")
        .select("*")
        .eq("venue_slug", slug)
        .eq("is_active", true)
        .eq("visibility", "public")
        .order("created_at", { ascending: false, nullsFirst: false })
        .limit(12);

      if (error) throw error;
      return (data || []) as CommerceListing[];
    },
    enabled: Boolean(slug),
    retry: (failureCount, error) => {
      // Permission/schema mismatches are deterministic; repeating the same
      // unauthorized request three more times cannot recover them.
      const code = error && typeof error === "object" && "code" in error ? error.code : null;
      return code !== "42501" && code !== "PGRST205" && failureCount < 2;
    },
  });
  const discoveryQuery = useQuery({
    queryKey: ["venue-discoveries", venueQuery.data?.id],
    queryFn: async () => {
      const venueId = venueQuery.data?.id;
      if (!venueId) return [];
      const { data, error } = await (supabase as any)
        .from("discoveries")
        .select("id,slug,title,cover_image,category,city,country")
        .eq("venue_id", venueId)
        .eq("verification_status", "approved")
        .order("updated_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return data || [];
    },
    enabled: Boolean(venueQuery.data?.id),
  });
  const enrichmentQuery = useVenueEnrichment(slug);
  const claimEnrichment = useClaimVenueEnrichment(slug);

  const venue = venueQuery.data;
  const currentFeed = useCanonicalMomentFeed();
  const activeMoments = new Map((currentFeed.data?.moments || []).filter(item => item.lifecycle !== "recently_ended").map(item => [item.id, item]));
  const moments = (momentsQuery.data || []).flatMap(item => {
    const current = activeMoments.get(item.id);
    return current ? [{ ...item, starts_at: current.starts_at, ends_at: current.ends_at || null }] : [];
  });
  const nextMoment = moments.find((item) => item.starts_at && new Date(item.starts_at).getTime() >= Date.now()) || moments[0] || null;
  const momentsUnavailable = momentsQuery.isError || currentFeed.isError;
  const momentsLoading = momentsQuery.isLoading || currentFeed.isLoading;
  const content = contentQuery.isError ? [] : contentQuery.data || [];
  const commerceListings = commerceQuery.data || [];
  const discoveries = discoveryQuery.data || [];
  const merchantsAtVenue = Array.from(new Map(commerceListings.filter((listing) => listing.merchant_user_id).map((listing) => [listing.merchant_user_id, listing])).values()).slice(0, 4);
  const enrichmentOpportunities = enrichmentQuery.data || [];
  const isLoading = venueQuery.isLoading;
  const noCurrent = !momentsUnavailable && !momentsLoading && !commerceQuery.isError && !commerceQuery.isLoading && moments.length === 0 && commerceListings.length === 0;


  if (venueQuery.isError) return <main className="participation-surface discovery-workspace"><div className="discovery-workspace-inner" role="alert"><h1 className="discovery-workspace-title">{copy.venueUnavailable}</h1><Button variant="outline" onClick={()=>void venueQuery.refetch()}>{t("release.18")}</Button></div></main>;
  if (!isLoading && !venue) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-16 text-center">
        <SEO title={seoText("venueNotFound")} description={seoText("browsePlaces")} noindex />
        <h1 className="text-3xl font-black uppercase tracking-[-0.04em] text-foreground">{t("venueProfile.notFound")}</h1>
        <p className="mt-3 text-muted-foreground">{t("venueProfile.notFoundCopy")}</p>
        <Button asChild variant="hero" className="mt-6">
          <Link to="/explore/moments">{t("venues.browseMoments")}</Link>
        </Button>
      </main>
    );
  }

  return (
    <main className="participation-surface discovery-workspace">
      {venue && (
        <SEO
          title={[venue.name, [venue.city, venue.country].filter(Boolean).join(", ")].filter(Boolean).join(" in ")}
          description={venue.description || t("venueProfile.seoCopy", { name: venue.name })}
          url={getSiteUrl(`/venues/${venue.slug || venue.id}`)}
          noindex={!Boolean((venue.address || venue.location) && venue.country && (venue.city || venue.description))}
          schema={{
            "@context": "https://schema.org",
            "@type": "Place",
            "name": venue.name,
            "description": venue.description,
            "address": {
              "@type": "PostalAddress",
              "streetAddress": venue.address,
              "addressLocality": venue.city,
              "addressCountry": venue.country,
            },
          }}
        />
      )}

      {isLoading ? (
        <div className="mx-auto max-w-[1320px] space-y-6 px-5 py-16 sm:px-6">
          <Skeleton className="h-56 rounded-[2rem]" />
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-80 rounded-3xl" />
            ))}
          </div>
        </div>
      ) : venue ? (
        <>
          <div className="discovery-workspace-inner">
          <section className="discovery-place-hero">
            <Link className="discovery-workspace-link" to={venue.country_slug ? buildLocationPath(venue.country_slug, venue.city_slug) : "/explore/moments"}><ArrowLeft size={16} aria-hidden />{t("venueProfile.back")}</Link>
            {Array.isArray(venue.images) && venue.images.length && (typeof venue.images[0] === "string" ? venue.images[0] : venue.images[0]?.url) ? <img className="discovery-place-photo" src={typeof venue.images[0] === "string" ? venue.images[0] : venue.images[0]?.url} alt={venue.name}/> : null}
            <h1 className="discovery-workspace-title">{venue.name}</h1>
            <div className="discovery-place-facts">
              {venue.venue_type ? <span>{venue.venue_type}</span> : null}
              {typeof venue.avg_rating === "number" && venue.avg_rating > 0 ? <span><Star size={14} aria-hidden />{venue.avg_rating.toFixed(1)}</span> : null}
              <span><MapPin size={15} aria-hidden />{venue.address || formatLocationLabel(venue.city,venue.country) || venue.location || t("venueProfile.locationPending")}</span>
            </div>
            {venue.description ? <p className="discovery-workspace-note">{venue.description}</p> : null}
            {nextMoment && !momentsUnavailable && !momentsLoading ? <Link className="discovery-workspace-primary mt-3" to={`/moments/${encodeURIComponent(nextMoment.slug || nextMoment.id)}`}>{nextMoment.title}<ArrowRight size={16} aria-hidden /></Link> : !commerceQuery.isError && commerceListings.some(hasActionableCommerceListing) ? <a className="discovery-workspace-primary mt-3" href="#offers">{copy.offers}<ArrowRight size={16} aria-hidden /></a> : null}
            {venue.listing_status === "unclaimed" ? <div className="discovery-place-status"><p>{t("venueProfile.unclaimed")}</p><div className="flex flex-wrap gap-x-3"><Link className="discovery-workspace-link" to={importedListingClaimPath("venue",venue.id)}>{copy.claim}</Link>{venue.source_url ? <a className="discovery-workspace-link" href={venue.source_url} target="_blank" rel="noreferrer">{venue.attribution_text || copy.source}</a> : null}</div></div> : null}
            <ClaimedVenueEditor venueId={venue.id} />
          </section>
          <div id="place-about" className="min-w-0">
          {venue.listing_status === "unclaimed" && enrichmentOpportunities.length > 0 ? (
            <section className="mt-8 rounded-[2rem] border border-primary/20 bg-[radial-gradient(circle_at_top_right,rgba(249,115,22,0.14),transparent_40%),rgba(255,255,255,0.025)] p-6 sm:p-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div><p className="flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.24em] text-primary"><Telescope className="h-4 w-4"/>Scout enrichment</p><h2 className="mt-2 font-serif text-3xl font-bold">Help complete this Discovery.</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Claim one missing fact, submit local proof, and become part of this place’s verification record. This does not claim ownership of the business.</p></div>
                <Badge variant="outline" className="w-fit">{enrichmentOpportunities.length} open proofs</Badge>
              </div>
              <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {enrichmentOpportunities.map((opportunity) => (
                  <article key={opportunity.id} className="flex min-h-48 flex-col justify-between rounded-2xl border border-border bg-card/80 p-5">
                    <div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">{opportunity.field_key.replace(/_/g, " ")}</p><h3 className="mt-2 text-lg font-bold">{opportunity.title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{opportunity.instructions}</p></div>
                    <div className="mt-5 flex items-center justify-between gap-3"><span className="text-xs font-bold text-amber-500">Eligible for {opportunity.reward_points} points after approval</span><Button size="sm" disabled={opportunity.status !== "open" || claimEnrichment.isPending} onClick={() => claimEnrichment.mutate(opportunity.id,{onSuccess:()=>toast.success("Scout mission claimed. Open your field desk to submit proof."),onError:(error:any)=>toast.error(error.message)})}>{opportunity.status === "open" ? "Claim proof" : "In progress"}</Button></div>
                  </article>
                ))}
              </div>
              <Button asChild variant="outline" className="mt-5"><Link to="/scout/enrichment">Open my Scout field desk</Link></Button>
            </section>
          ) : null}

          <div className="mt-5 space-y-6">
            {noCurrent ? <p className="discovery-workspace-note">{copy.noCurrent}</p> : null}
            {momentsUnavailable || momentsLoading || moments.length > 0 ? <section>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground">{t("venueProfile.momentsTitle")}</h2>

                </div>

              </div>
              {momentsUnavailable ? <div role="alert" className="discovery-workspace-section"><p>{copy.momentsUnavailable}</p><button className="discovery-workspace-link" type="button" onClick={()=>void Promise.allSettled([momentsQuery.refetch(),currentFeed.refetch()])}>{t("release.18")}</button></div> : momentsLoading ? <p role="status" className="discovery-workspace-note">{t("common.loading")}</p> : moments.length > 0 ? (
                <MasonryGrid columns={{ sm: 1, md: 2, lg: 3 }} gap={24}>
                  {moments.map((moment) => (
                    <MomentCard
                      key={moment.id}
                      moment={{
                        ...(moment as any),
                        slug: moment.slug,
                        participant_count: moment.participant_count,
                      }}
                    />
                  ))}
                </MasonryGrid>
              ) : (
                <div className="discovery-workspace-note py-3">
                  {t("venueProfile.noMoments")}
                </div>
              )}
            </section> : null}

            {discoveries.length > 0 ? (
              <section id="place-discoveries">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[.18em] text-primary">More worth knowing</p>
                    <h2 className="mt-2 text-xl font-bold tracking-tight text-foreground">Discoveries around this place</h2>
                  </div>
                  <Badge variant="secondary">{discoveries.length}</Badge>
                </div>
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {discoveries.map((discovery: any) => (
                    <Link key={discovery.id} to={`/discoveries/${discovery.slug}`} className="group overflow-hidden rounded-3xl border border-border bg-card">
                      <div className="aspect-[4/3] overflow-hidden bg-muted">{discovery.cover_image ? <img src={discovery.cover_image} alt="" className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/> : <div className="grid h-full place-items-center"><MapPin className="h-8 w-8 text-muted-foreground/40"/></div>}</div>
                      <div className="p-5"><p className="text-[10px] font-black uppercase tracking-[.18em] text-primary">{discovery.category || webT("sceneDetail.discovery")}</p><h3 className="mt-2 text-xl font-black text-foreground">{discovery.title}</h3><p className="mt-2 text-xs text-muted-foreground">{[discovery.city, discovery.country].filter(Boolean).join(", ")}</p></div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {merchantsAtVenue.length > 0 ? (
              <section id="place-merchants">
                <div className="mb-5"><p className="text-[10px] font-black uppercase tracking-[.18em] text-primary">Available here</p><h2 className="mt-2 text-xl font-bold tracking-tight text-foreground">Merchants connected to this place</h2></div>
                <div className="grid gap-3 md:grid-cols-2">
                  {merchantsAtVenue.map((merchant) => <Link key={merchant.merchant_user_id} to={`/storefront/${merchant.merchant_user_id}`} className="group flex items-center justify-between rounded-2xl border border-border bg-card p-5"><div><p className="text-sm font-black text-foreground">{merchant.merchant_name || webT("storefront.local")}</p><p className="mt-1 text-xs text-muted-foreground">See what they have available.</p></div><ArrowRight className="h-4 w-4 text-primary transition group-hover:translate-x-1"/></Link>)}
                </div>
              </section>
            ) : null}

            {commerceQuery.isError || commerceQuery.isLoading || commerceListings.length > 0 ? <section id="offers">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground">{t("venueProfile.offersTitle")}</h2>

                </div>

              </div>
              {commerceQuery.isError ? (
                <div role="alert" className="discovery-workspace-note py-3">
                  <p>{importedListingCopy[locale].offersUnavailable}</p>
                  <Button variant="outline" className="mt-4" onClick={() => commerceQuery.refetch()}>{t("release.18")}</Button>
                </div>
              ) : commerceQuery.isLoading ? <p role="status" className="discovery-workspace-note">{t("common.loading")}</p> : commerceListings.length > 0 ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {commerceListings.map((listing) => (
                    <div key={listing.listing_id} className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
                      <div className="aspect-[4/3] bg-muted">
                        {listing.image_url ? (
                          <img src={listing.image_url} alt={listing.name || "Venue offer"} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                            <ShoppingBag className="h-10 w-10 opacity-30" />
                          </div>
                        )}
                      </div>
                      <div className="space-y-4 p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="text-xl font-black tracking-[-0.03em] text-foreground">{listing.name}</h3>
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                              {listing.description || "Available through this venue."}
                            </p>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            {listing.listing_kind || "product"}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {!hasActionableCommerceListing(listing) && <Badge variant="outline">{t("commerce.unavailable")}</Badge>}
                          {listing.category ? <Badge variant="secondary" className="capitalize">{listing.category}</Badge> : null}
                          {hasActionableCommerceListing(listing) && listing.points_cost ? <Badge variant="secondary">{listing.points_cost} {webT("web.pts")}</Badge> : null}
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-lg font-bold text-foreground">
                            {commerceDisplayPrice(listing.price,listing.currency,locale) || t("commerce.askMerchant")}
                          </p>
                          {listing.booking_url && hasActionableCommerceListing(listing) ? (
                            <Button asChild size="sm">
                              <a href={listing.booking_url} target="_blank" rel="noreferrer">
                                <CalendarDays className="mr-2 h-4 w-4" />
                                Book
                              </a>
                            </Button>
                          ) : (
                            <Button asChild size="sm" variant="outline">
                              <Link to={`/shop/${encodeURIComponent(listing.listing_id || listing.source_id || "")}`}>{webT("web.view")}</Link>
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="discovery-workspace-note py-3">
                  {t("venueProfile.noOffers")}
                </div>
              )}
            </section> : null}

            {Array.isArray(venue.images) && venue.images.length > 1 ? (
              <section className="mb-10">
                <h2 className="mb-5 text-xl font-bold tracking-tight text-foreground">{webT("launch.place")}</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {venue.images.slice(1, 6).map((image, index) => {
                    const url = typeof image === "string" ? image : image.url;
                    const alt = typeof image === "string" ? venue.name : image.alt || venue.name;
                    return url ? <img key={`${url}-${index}`} src={url} alt={alt} className="h-48 w-full rounded-2xl object-cover" /> : null;
                  })}
                </div>
              </section>
            ) : null}

            {contentQuery.isError || contentQuery.isLoading || content.length > 0 ? <section id="place-content">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-foreground">{t("venueProfile.linkedContent")}</h2>

                </div>

              </div>
              {contentQuery.isError ? <div role="alert" className="discovery-workspace-section"><p>{copy.contentUnavailable}</p><button type="button" className="discovery-workspace-link" onClick={()=>void contentQuery.refetch()}>{t("release.18")}</button></div> : contentQuery.isLoading ? <p role="status" className="discovery-workspace-note">{t("common.loading")}</p> : content.length > 0 ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {content.map((item) => (
                    <PublicContentCard key={item.id} item={item} />
                  ))}
                </div>
              ) : (
                <div className="discovery-workspace-note py-3">
                  {t("venueProfile.noContent")}
                </div>
              )}
            </section> : null}
          </div>
          </div>
          </div>
        </>
      ) : null}
    </main>
  );
}
