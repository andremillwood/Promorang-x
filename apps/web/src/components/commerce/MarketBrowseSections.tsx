import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Gift, Ticket } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { useMarket } from "@/contexts/MarketContext";
import { usePublicOffers, type Offer } from "@/hooks/useOffers";
import { supabase } from "@/integrations/supabase/client";
import { offerArtwork } from "@/lib/offer-artwork";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { CommercePhoto } from "@/components/commerce/CommercePhoto";

type MarketEvent = {
  id: string | null;
  slug: string | null;
  title: string | null;
  starts_at: string | null;
  venue_name: string | null;
  location: string | null;
  city: string | null;
  country: string | null;
  image_url: string | null;
  timezone: string | null;
};

/** Public directory rows and direct offers are discovery, not proof of availability. */
export function isCurrentOffer(offer: Offer, now = Date.now()) {
  if (!offer || !offer.id || !offer.title || !["active", "published", "live"].includes(offer.status)) return false;
  const start = Date.parse(offer.starts_at);
  const end = offer.ends_at == null ? Infinity : Date.parse(offer.ends_at);
  return Number.isFinite(start) && start <= now && end > now;
}

export function isUpcomingEvent(event: MarketEvent, now = Date.now()) {
  return Boolean(event && event.id && event.title && event.starts_at && Date.parse(event.starts_at) >= now);
}

export function MarketOffers() {
  const { t } = useI18n();
  const { city } = useMarket();
  const query = usePublicOffers();
  const malformed = query.data != null && !Array.isArray(query.data);
  const offers = Array.isArray(query.data) ? query.data.filter(offer => isCurrentOffer(offer)).slice(0, 20) : [];
  return <section className="market-browse-section">
    <h2 className="market-section-title">{t("market.v8.offersIn", { place: city.name })}</h2>
    <p className="market-copy">{t("market.v8.offerCopy")}</p>
    {query.isLoading ? <p className="market-list-state" role="status">{t("customer.rewards.loadingOffers")}</p> :
      query.isError || malformed ? <div className="market-list-state" role="alert"><h3>{t("customer.rewards.offersFailed")}</h3><p>{t("release.58")}</p><button className="market-text-action" onClick={() => void query.refetch()}>{t("release.18")}</button></div> :
      offers.length ? <div className="market-v8-rows">{offers.map(offer => {
      const image = offerArtwork(offer.image_url);
      if (image) return <article key={offer.id} className="market-artwork-card participation-surface"><ParticipationLinkRow artwork dataKind="offer" to={`/offers/${encodeURIComponent(offer.id)}`} title={offer.title} media={<CommercePhoto src={image} name={offer.title} />} context={offer.description || undefined} actionLabel={t("customer.rewards.checkTerms")} /></article>;
      return <article key={offer.id} className="market-v8-row">
        <div className="commerce-photo-frame market-row-photo">{image ? <CommercePhoto src={image} name={offer.title} /> : <div className="market-offer-placeholder" aria-hidden="true"><Gift strokeWidth={1.6} /></div>}</div>
        <div className="market-row-info"><h3><Link className="market-row-link" to={`/offers/${encodeURIComponent(offer.id)}`}>{offer.title}</Link></h3>
          {offer.description && <p>{offer.description}</p>}<span className="market-row-meta">{t("customer.rewards.checkTerms")}</span>
        </div><ArrowRight className="market-row-arrow" aria-hidden="true" />
      </article>})}</div> :
      <div className="market-list-state" role="status"><h3>{t("web.noDirectOffers")}</h3><p>{t("customer.rewards.checkMoments")}</p><Link className="market-text-action" to="/shop?view=tickets">{t("market.v8.tickets")}</Link></div>}
    <Link className="market-text-action market-section-next" to="/discover/rewards">{t("market.v8.otherBenefits")}</Link>
  </section>;
}

export function MarketTickets() {
  const { t, locale } = useI18n();
  const { country } = useMarket();
  const query = useQuery({
    queryKey: ["market-public-event-entry", country.slug],
    queryFn: async () => {
      const { data, error } = await supabase.from("view_public_moment_directory")
        .select("id,slug,title,starts_at,venue_name,location,city,country,image_url,timezone")
        .eq("country_slug", country.slug).eq("is_active", true)
        .gte("starts_at", new Date().toISOString()).order("starts_at", { ascending: true }).limit(20);
      if (error) throw error;
      if (!Array.isArray(data)) throw new Error(t("release.58"));
      return data as unknown as MarketEvent[];
    },
    staleTime: 30_000,
    retry: 1,
  });
  const events = Array.isArray(query.data) ? query.data.filter(event => isUpcomingEvent(event)) : [];
  const dateLabel = (event: MarketEvent) => {
    if (!event.starts_at || !event.timezone) return t("market.v8.checkSchedule");
    try {
      return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: event.timezone }).format(new Date(event.starts_at));
    } catch { return t("market.v8.checkSchedule"); }
  };
  return <section className="market-browse-section">
    <h2 className="market-section-title">{t("market.v8.eventsIn", { place: country.name })}</h2>
    <p className="market-copy">{t("market.v8.entryCopy")}</p>
    {query.isLoading ? <p className="market-list-state" role="status">{t("market.v8.loadingEvents")}</p> :
      query.isError ? <div className="market-list-state" role="alert"><h3>{t("market.v8.eventsUnavailable")}</h3><p>{t("release.58")}</p><button className="market-text-action" onClick={() => void query.refetch()}>{t("release.18")}</button></div> :
      events.length ? <div className="market-v8-rows">{events.map(event => { const image = offerArtwork(event.image_url); return image ? <article key={event.id} className="market-artwork-card participation-surface"><ParticipationLinkRow artwork dataKind="moment" to={`/moments/${encodeURIComponent(event.slug || event.id || "")}`} title={event.title || ""} media={<CommercePhoto src={image} name={event.title} />} metadata={dateLabel(event)} context={event.venue_name || event.location || event.city || undefined} actionLabel={t("market.v8.entryDetails")} /></article> : <article key={event.id} className="market-v8-row">
        <div className="commerce-photo-frame market-row-photo">
          {event.image_url ? <CommercePhoto src={event.image_url} name={event.title} /> : <div className="commerce-photo-placeholder" aria-hidden="true"><Ticket strokeWidth={1.6}/></div>}
        </div>
        <div className="market-row-info"><h3><Link className="market-row-link" to={`/moments/${encodeURIComponent(event.slug || event.id || "")}`}>{event.title}</Link></h3>
          <div className="market-row-meta">{dateLabel(event)}</div>
          {(event.venue_name || event.location || event.city) && <p>{event.venue_name || event.location || event.city}{event.venue_name && event.city ? ` · ${event.city}` : ""}</p>}
          <span className="market-row-meta">{t("market.v8.entryDetails")}</span>
        </div><ArrowRight className="market-row-arrow" aria-hidden="true" />
      </article>})}</div> :
      <div className="market-list-state" role="status"><h3>{t("market.v8.noEvents")}</h3><p>{t("market.v8.noEventsCopy")}</p></div>}
    <Link className="market-text-action market-section-next" to="/discover/moments">{t("market.v8.browseMoments")}</Link>
  </section>;
}
