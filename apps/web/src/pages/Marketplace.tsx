import SEO from "@/components/SEO";
import { seoText } from "@/i18n/seo-copy";
import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Store, ShoppingBag, MapPin, Search, ArrowRight, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useQuery } from "@tanstack/react-query";
import type { Tables } from "@/integrations/supabase/types";
import { commerceCategorySlug, isSampleCommerceListing, hasActionableCommerceListing } from "@/lib/commerce-provenance";
import { useI18n } from "@/i18n/I18nContext";
import { interfaceClarityCopy } from "@/i18n/interface-clarity-copy";
import "./MarketplaceClarity.css";
import "./CommercePremium.css";
import { offerArtwork } from "@/lib/offer-artwork";
import { CommercePhoto } from "@/components/commerce/CommercePhoto";
import { commerceDisplayPrice } from "@/lib/commerce-display-price";
import { MarketOffers, MarketTickets } from "@/components/commerce/MarketBrowseSections";
import "./MarketV8.css";

export type CommerceListing = Tables<"view_public_commerce_directory">;

export const KINGSTON_EXPERIENCE_LISTINGS: (CommerceListing & { preview_only: true })[] = [
    {
        preview_only: true,
        listing_id: "devon-house-tasting-passport",
        source_id: "devon-house-passport",
        source_table: "products",
        listing_kind: "product",
        name: "Devon House Tasting Passport",
        description: "The ultimate culinary sampler: 1 Devon House I Scream single scoop + 1 Tacbar signature street taco + 1 Gourmet Bakery pastry.",
        category: "Food & Dining",
        price: 18.50,
        currency: "USD",
        points_cost: 250,
        is_redeemable_with_points: true,
        image_url: "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?auto=format&fit=crop&q=80&w=800",
        merchant_name: "Devon House Courtyard Merchants",
        merchant_slug: "devon-house",
        venue_name: "Devon House Estate",
        city: "Kingston",
        location: "26 Hope Rd, Kingston",
        is_active: true,
        is_featured: true,
        fulfillment_mode: "in_person",
        created_at: new Date().toISOString(),
    },
    {
        preview_only: true,
        listing_id: "fat-wednesday-vip-pack",
        source_id: "fat-wednesday-pack",
        source_table: "products",
        listing_kind: "product",
        name: "FAT Wednesday VIP Table Pack",
        description: "Midweek VIP lounge experience: 1 Signature Jerk Sampler Platter + 2 Bolt Craft Beers + reserved seating for live DJ sets.",
        category: "Nightlife & Dining",
        price: 24.00,
        currency: "USD",
        points_cost: 320,
        is_redeemable_with_points: true,
        image_url: "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&q=80&w=800",
        merchant_name: "Usain Bolt's Tracks & Records",
        merchant_slug: "tracks-and-records",
        venue_name: "Marketplace Kingston",
        city: "Kingston",
        location: "67 Constant Spring Rd, Kingston",
        is_active: true,
        is_featured: true,
        fulfillment_mode: "in_person",
        created_at: new Date().toISOString(),
    },
    {
        preview_only: true,
        listing_id: "blue-mountain-coffee-flight",
        source_id: "blue-mountain-flight",
        source_table: "products",
        listing_kind: "product",
        name: "Blue Mountain Coffee & High Tea Flight",
        description: "100% Grade 1 Jamaica Blue Mountain Coffee cupping tasting flight with artisan fresh scones at Cafe Blue Irish Town.",
        category: "Beverage & Experiences",
        price: 16.00,
        currency: "USD",
        points_cost: 220,
        is_redeemable_with_points: true,
        image_url: "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&q=80&w=800",
        merchant_name: "Cafe Blue & Strawberry Hill",
        merchant_slug: "cafe-blue",
        venue_name: "Cafe Blue Irish Town",
        city: "Irish Town",
        location: "Irish Town, St. Andrew",
        is_active: true,
        is_featured: true,
        fulfillment_mode: "in_person",
        created_at: new Date().toISOString(),
    },
    {
        preview_only: true,
        listing_id: "downtown-artwalk-reggae-pass",
        source_id: "artwalk-reggae-pass",
        source_table: "products",
        listing_kind: "product",
        name: "Downtown Artwalk & Reggae Heritage Pass",
        description: "Guided street mural walking pass in Downtown Kingston Art District with official audio tour and Bob Marley Museum pass.",
        category: "Arts & Culture",
        price: 28.00,
        currency: "USD",
        points_cost: 380,
        is_redeemable_with_points: true,
        image_url: "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&q=80&w=800",
        merchant_name: "Kingston Creative & Heritage Guild",
        merchant_slug: "kingston-creative",
        venue_name: "Water Lane Art District",
        city: "Kingston",
        location: "Water Lane, Downtown Kingston",
        is_active: true,
        is_featured: true,
        fulfillment_mode: "in_person",
        created_at: new Date().toISOString(),
    }
];

const ShopCatalog = ({ bookingOnly = false }: { bookingOnly?: boolean }) => {
    const { t, locale } = useI18n();
    const clarity = interfaceClarityCopy(locale);
    const { category: categoryParam } = useParams();
    const [searchQuery, setSearchQuery] = useState("");
    const [showSamples, setShowSamples] = useState(false);
    const activeCategory = bookingOnly ? "all" : (categoryParam || "all");

    const commerceQuery = useQuery({
        queryKey: ["marketplace-commerce-directory"],
        queryFn: async () => {
            const { data, error } = await supabase
                .from("view_public_commerce_directory")
                .select("*")
                .eq("is_active", true)
                .eq("visibility", "public")
                .order("created_at", { ascending: false, nullsFirst: false })
                .limit(80);

            if (error) throw error;
            if (!Array.isArray(data)) throw new Error(t("release.58"));
            return data as CommerceListing[];
        },
    });

    const categories = useMemo(() => {
        const dbValues = (commerceQuery.data || [])
            .filter(listing => !isSampleCommerceListing(listing))
            .map((listing) => listing.category)
            .filter(Boolean)
            .map((category) => String(category));

        const sampleValues = showSamples
            ? KINGSTON_EXPERIENCE_LISTINGS.map((listing) => listing.category).filter(Boolean) as string[]
            : [];
        const values = new Set([...dbValues, ...sampleValues]);

        const seen = new Set<string>();
        return ["All", "Products", "Services", ...Array.from(values).slice(0, 8)].filter((value) => {
            const slug = commerceCategorySlug(value);
            if (seen.has(slug)) return false;
            seen.add(slug);
            return true;
        });
    }, [commerceQuery.data, showSamples]);

    const realListings = useMemo(() => {
        return (commerceQuery.data || []).filter((listing) => !isSampleCommerceListing(listing) && (!bookingOnly || listing.listing_kind === "service" || Boolean(listing.booking_url)));
    }, [commerceQuery.data, bookingOnly]);
    const sampleListings = useMemo(() => {
        const dbSamples = (commerceQuery.data || []).filter(isSampleCommerceListing);
        return dbSamples.length > 0 ? dbSamples : KINGSTON_EXPERIENCE_LISTINGS;
    }, [commerceQuery.data]);
    const sampleMode = !bookingOnly && realListings.length === 0 && showSamples;
    const sourceListings = realListings.length > 0 ? realListings : (sampleMode ? sampleListings : []);

    const listings = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();
        const category = activeCategory.toLowerCase();

        return sourceListings.filter((listing) => {
            const matchesSearch =
                !query ||
                [
                    listing.name,
                    listing.description,
                    listing.category,
                    listing.merchant_name,
                    listing.venue_name,
                    listing.city,
                    listing.location,
                    listing.listing_kind,
                ]
                    .filter(Boolean)
                    .some((value) => String(value).toLowerCase().includes(query));

            const matchesCategory =
                category === "all" ||
                (category === "products" && listing.listing_kind !== "service") ||
                (category === "services" && listing.listing_kind === "service") ||
                commerceCategorySlug(listing.category) === category;

            return matchesSearch && matchesCategory;
        });
    }, [sourceListings, searchQuery, activeCategory]);

    const formatPrice = (listing: CommerceListing) => {
        return commerceDisplayPrice(listing.price, listing.currency, locale) || t("commerce.askMerchant");
    };

    const listingCategory = (category: string) => {
        const slug = commerceCategorySlug(category);
        return slug === "all" ? t("market.all") : slug === "products" ? t("market.products") : slug === "services" ? t("market.services") : slug === "physical" ? clarity.physical : category;
    };

    return (
        <div className="marketplace-clarity commerce-premium market-catalog">
            <header className="marketplace-heading border-b border-white/15 pb-5">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                  <h2 className="market-section-title">{bookingOnly ? t("market.v8.bookings") : t("market.title")}</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base">{bookingOnly ? t("market.v8.bookingCopy") : t("market.copy")}</p>
                </div>
                <Link to="/shop/cart" className="market-bag inline-flex min-h-11 items-center gap-2 font-semibold commerce-link">
                  <ShoppingBag className="h-4 w-4" aria-hidden="true" />{t("shopEntry.bag")}
                </Link>
              </div>
              <div className="mt-5 flex min-w-0 max-w-2xl flex-wrap items-center gap-2 sm:flex-nowrap">
                <div className="relative min-w-0 flex-1">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-300" aria-hidden="true" />
                  <Input
                    type="search" enterKeyHint="search" placeholder={clarity.shopSearch} aria-label={clarity.shopSearch}
                    className="min-h-12 rounded-sm border-white/25 bg-[#181818] pl-10 text-base text-white placeholder:text-slate-400 focus-visible:ring-orange-300"
                    value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                {searchQuery && <button type="button" className="min-h-11 px-3 text-sm text-orange-300 underline underline-offset-4" onClick={() => setSearchQuery("")}>{clarity.clearSearch}</button>}
              </div>
            </header>
            {!bookingOnly && <nav aria-label={clarity.shopCategories} className="marketplace-filters flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/15 py-2">
              {categories.map((cat) => {
                const slug = commerceCategorySlug(cat);
                return <Link key={slug} aria-current={activeCategory === slug ? "page" : undefined}
                    to={slug === "all" ? "/shop" : `/shop/category/${slug}`}
                    className="market-category inline-flex min-h-11 items-center px-2 py-2 text-sm font-semibold">
                    {listingCategory(cat)}
                </Link>;
              })}
            </nav>}

            <div className="marketplace-results mt-6" aria-busy={commerceQuery.isLoading}>
              {commerceQuery.isLoading ? (
                <div role="status" aria-label={clarity.loadingListings} className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, i) => <div key={i} aria-hidden="true" className="marketplace-skeleton"><div/><div/><div/></div>)}
                </div>
              ) : commerceQuery.error ? (
                <section role="alert" className="marketplace-state">
                  <h2>{clarity.shopError}</h2>
                  <p>{t("release.58")}</p>
                  <Button type="button" variant="outline" className="min-h-11 rounded-sm border-white/25 bg-[#181818] text-white" onClick={() => void commerceQuery.refetch()}>
                    <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />{t("release.18")}
                  </Button>
                </section>
              ) : realListings.length === 0 && !sampleMode ? (
                <section role="status" className="marketplace-state">
                  <h2>{bookingOnly ? t("market.v8.noBookings") : clarity.shopEmpty}</h2>
                  <p>{bookingOnly ? t("market.v8.bookingEmpty") : t("market.noInventoryCopy")}</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <Link className="inline-flex min-h-11 items-center gap-2 text-orange-300 underline underline-offset-4" to="/for-merchants">{clarity.merchantProfile}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
                    {!bookingOnly && sampleListings.length > 0 && <Button type="button" variant="outline" className="min-h-11 rounded-sm" onClick={() => setShowSamples(true)}>{t("market.showSamples")}</Button>}
                  </div>
                </section>
              ) : (
                <>
                  {sampleMode && (
                    <div role="status" className="mb-6 flex flex-wrap items-center justify-between gap-3 border-y border-amber-400/35 bg-amber-400/[0.055] px-4 py-3 text-sm text-amber-100">
                      <span><strong>{t("market.sample")}.</strong> {t("market.sampleNotice")}</span>
                      <button type="button" className="min-h-11 text-sm font-semibold underline underline-offset-4" onClick={() => setShowSamples(false)}>{t("market.hideSamples")}</button>
                    </div>
                  )}
                  {listings.length === 0 ? (
                    <section role="status" className="marketplace-state">
                      <h2>{t("market.noResults")}</h2>
                      <p>{t("market.noResultsCopy")}</p>
                      {searchQuery && <button type="button" className="min-h-11 text-sm font-semibold text-orange-300 underline" onClick={() => setSearchQuery("")}>{clarity.clearSearch}</button>}
                    </section>
                  ) : (
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {listings.map((listing) => {
                        const sample = sampleMode || isSampleCommerceListing(listing);
                        const actionable = hasActionableCommerceListing(listing);
                        const href = `/shop/${encodeURIComponent(listing.listing_id || "")}`;
                        return (
                          <article key={listing.listing_id} className={`marketplace-listing ${sample ? "marketplace-sample" : "marketplace-interactive market-real-row"} ${!sample && offerArtwork(listing.image_url) ? "market-product-artwork" : ""}`}>
                            <div className="commerce-photo-frame market-catalog-photo">
                              <CommercePhoto src={listing.image_url} name={listing.name} />
                              {sample && <span className="absolute left-3 top-3 bg-[#171714] border-2 border-[#f5f0e7] px-2 py-1 text-xs font-bold text-[#f5f0e7]">{t("market.sample")}</span>}
                            </div>
                            <div className="flex min-w-0 flex-1 flex-col gap-2 px-2 pb-4 pt-3">
                              {(listing.venue_name || listing.merchant_name) && <div className="flex items-start gap-1 text-xs text-slate-300"><MapPin className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true"/>{listing.venue_name || listing.merchant_name}</div>}
                              <div className="marketplace-listing-title flex flex-col items-start gap-1">
                                <h2 className="min-w-0 text-lg font-bold leading-snug break-words">
                                  {sample ? (listing.name || t("market.sample")) : <Link to={href} className="marketplace-listing-link">{listing.name || clarity.shopDetails}</Link>}
                                </h2>
                                <span className="marketplace-price font-bold text-[#f5f0e7]">{sample && <small className="block text-xs font-normal text-slate-300">{clarity.samplePrice}</small>}{formatPrice(listing)}</span>
                              </div>
                              <p className="line-clamp-3 flex-1 text-sm leading-6 text-slate-300">{listing.description || t("market.fallback")}</p>
                              <p className="flex flex-wrap gap-x-2 text-xs text-slate-200">
                                {!sample && !actionable && <span>{t("commerce.unavailable")}</span>}
                                <span>{listing.listing_kind === "service" ? t("market.service") : t("market.product")}</span>
                                {listing.fulfillment_mode && <span className="capitalize">{String(listing.fulfillment_mode).replace(/_/g, " ")}</span>}
                                {!sample && actionable && listing.is_redeemable_with_points && <span title={clarity.pointsTerms} className="font-semibold text-amber-200">{clarity.pointsEligible}</span>}
                                {!sample && actionable && (listing.booking_url || listing.listing_kind === "service") && <span className="font-semibold text-orange-200">{listing.booking_url ? t("market.v8.bookingDetails") : clarity.serviceAccess}</span>}
                              </p>
                              <div className="flex flex-wrap items-center gap-3">
                                {listing.category && (sample || bookingOnly ? <span className="text-xs text-slate-300">{listingCategory(listing.category)}</span> : <Link to={`/shop/category/${commerceCategorySlug(listing.category)}`} className="marketplace-nested inline-flex min-h-11 items-center text-xs text-slate-200 underline underline-offset-2">{listingCategory(listing.category)}</Link>)}
                                {!sample && listing.merchant_user_id && <Link to={`/storefront/${encodeURIComponent(listing.merchant_user_id)}`} className="marketplace-nested inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-orange-300 underline underline-offset-2"><Store className="h-4 w-4" aria-hidden="true"/>{t("shopEntry.store")} {listing.merchant_name ? ` · ${listing.merchant_name}` : ""}</Link>}
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>

            {!bookingOnly && <section className="mt-10 border-t border-white/15 py-6">
                <h2 className="text-xl font-semibold text-white">{clarity.rewardsTitle}</h2>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-200">{t("shopEntry.account")}</p>
                <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300">{t("market.valueCopy")}</p>
            </section>}
        </div>
    );
};

const Marketplace = () => {
    const { t } = useI18n();
    const { category: categoryParam } = useParams();
    const [search] = useSearchParams();
    const requested = search.get("view");
    const view = requested === "tickets" || requested === "offers" || requested === "bookings" ? requested : "shop";
    const sections = [
      { id: "tickets", label: t("market.v8.tickets"), href: "/shop?view=tickets" },
      { id: "offers", label: t("market.v8.offers"), href: "/shop?view=offers" },
      { id: "shop", label: t("market.title"), href: "/shop" },
      { id: "bookings", label: t("market.v8.bookings"), href: "/shop?view=bookings" },
    ];
    return <main className="market-v8 min-h-screen">
      <SEO title={seoText(categoryParam === "products" ? "productsTitle" : categoryParam === "services" ? "servicesTitle" : "shopTitle")} description={seoText("shopDescription")} noindex={Boolean(requested || (categoryParam && !["products", "services"].includes(categoryParam)))} />
      <div className="market-shell mx-auto max-w-[1200px]">
        <header className="market-v8-heading">
          <h1>{t("market.v8.title")}</h1>
          <p>{t("market.v8.intro")}</p>
          <nav aria-label={t("market.v8.navigation")} className="market-v8-nav">
            {sections.map(section => <Link key={section.id} to={section.href} aria-current={view === section.id ? "page" : undefined}>{section.label}</Link>)}
          </nav>
        </header>
        {view === "tickets" ? <MarketTickets /> : view === "offers" ? <MarketOffers /> : <ShopCatalog key={view} bookingOnly={view === "bookings"} />}
      </div>
    </main>;
};

export default Marketplace;
