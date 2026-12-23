/**
 * Programmatic SEO (pSEO) & Structured Data (JSON-LD) Generators for Promorang
 * Conforms to schema.org specifications for Google Events, LocalBusiness, and Offers.
 */

export interface SchemaMoment {
  id: string;
  title: string;
  description?: string | null;
  location?: string | null;
  venue_name?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  image_url?: string | null;
  banner_image_url?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  entry_fee_jmd?: number | null;
  reward?: string | number | null;
  host_name?: string | null;
  city?: string | null;
  country?: string | null;
  slug?: string | null;
  schedule_precision?: string | null;
  moment_mode?: string | null;
}

export interface SchemaMerchant {
  id: string;
  name: string;
  description?: string | null;
  address?: string | null;
  city?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  image_url?: string | null;
  phone?: string | null;
  website_url?: string | null;
}

export interface SchemaOffer {
  id: string;
  title: string;
  description?: string | null;
  discount_value?: string | number | null;
  merchant_name?: string | null;
  valid_until?: string | null;
}

/**
 * Generates schema.org/Event structured JSON-LD for rich Google Search results
 */
export function generateEventSchema(moment: SchemaMoment, siteUrl = "https://www.promorang.co") {
  const address = moment.location?.trim() || moment.venue_name?.trim();
  const start = moment.starts_at ? Date.parse(moment.starts_at) : NaN;
  if (!Number.isFinite(start) || !address || (moment.schedule_precision && moment.schedule_precision !== "exact") || (moment.moment_mode && moment.moment_mode !== "physical")) return undefined;
  const image = moment.banner_image_url || moment.image_url;
  let imageUrl: string | undefined;
  if (image) {
    try { const parsed = new URL(image, siteUrl); if (["https:", "http:"].includes(parsed.protocol)) imageUrl = parsed.href; } catch { /* Ignore invalid media URLs. */ }
  }
  const hasValidEnd = Boolean(moment.ends_at && Date.parse(moment.ends_at) > start);
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    "name": moment.title,
    ...(moment.description ? { description: moment.description } : {}),
    ...(imageUrl ? { image: [imageUrl] } : {}),
    "startDate": moment.starts_at,
    ...(hasValidEnd ? { endDate: moment.ends_at } : {}),
    "eventStatus": "https://schema.org/EventScheduled",
    "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode",
    "url": `${siteUrl}/moments/${moment.slug || moment.id}`,
    "location": {
      "@type": "Place",
      "name": moment.venue_name || address,
      "address": {
        "@type": "PostalAddress",
        "streetAddress": address,
        ...(moment.city ? { addressLocality: moment.city } : {}),
        ...(moment.country ? { addressCountry: moment.country } : {}),
      },
      ...(moment.latitude != null && moment.longitude != null ? { geo: { "@type": "GeoCoordinates", latitude: moment.latitude, longitude: moment.longitude } } : {}),
    },
    ...(moment.host_name ? { organizer: { "@type": "Organization", name: moment.host_name } } : {}),
  };
}

export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url,
    })),
  };
}

export function generateSceneSchema(scene: any, moments: any[] = [], discoveries: any[] = [], siteUrl = "https://www.promorang.co") {
  const url = `${siteUrl}/scenes/${scene.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#scene`,
        "url": url,
        "name": scene.title,
        "description": scene.description || `Discover the ${scene.title} Scene on Promorang.`,
        ...(scene.image_url ? { "image": scene.image_url } : {}),
        ...(scene.city || scene.country ? { "spatialCoverage": { "@type": "Place", "name": [scene.city, scene.country].filter(Boolean).join(", ") } } : {}),
        "mainEntity": {
          "@type": "ItemList",
          "numberOfItems": moments.length + discoveries.length,
          "itemListElement": [...moments.map((item) => ({ name: item.title, url: `${siteUrl}/moments/${item.slug || item.id}` })), ...discoveries.map((item) => ({ name: item.title, url: `${siteUrl}/discoveries/${item.slug}` }))].map((item, index) => ({ "@type": "ListItem", "position": index + 1, ...item })),
        },
      },
      generateBreadcrumbSchema([{ name: "Promorang", url: siteUrl }, { name: "Scenes", url: `${siteUrl}/scenes` }, { name: scene.title, url }]),
    ],
  };
}

export function generateDiscoverySchema(discovery: any, siteUrl = "https://www.promorang.co") {
  const url = `${siteUrl}/discoveries/${discovery.slug}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "TouristAttraction",
        "@id": `${url}#discovery`,
        "url": url,
        "name": discovery.title,
        "description": discovery.description || `Explore ${discovery.title} on Promorang.`,
        ...(discovery.cover_image ? { "image": discovery.cover_image } : {}),
        "address": {
          "@type": "PostalAddress",
          ...(discovery.location_address ? { "streetAddress": discovery.location_address } : {}),
          ...(discovery.city ? { "addressLocality": discovery.city } : {}),
          ...(discovery.country ? { "addressCountry": discovery.country } : {}),
        },
        ...(discovery.latitude != null && discovery.longitude != null ? { "geo": { "@type": "GeoCoordinates", "latitude": Number(discovery.latitude), "longitude": Number(discovery.longitude) } } : {}),
      },
      generateBreadcrumbSchema([{ name: "Promorang", url: siteUrl }, { name: "Discover", url: `${siteUrl}/discover` }, { name: discovery.title, url }]),
    ],
  };
}

export function generateLocationCollectionSchema(pageTitle: string, pageUrl: string, items: Array<{ title: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "CollectionPage", "@id": `${pageUrl}#collection`, "url": pageUrl, "name": `Discover ${pageTitle}`, "description": `Scenes, moments, discoveries, venues, and local stories in ${pageTitle}.`, "mainEntity": { "@type": "ItemList", "numberOfItems": items.length, "itemListElement": items.map((item, index) => ({ "@type": "ListItem", "position": index + 1, "name": item.title, "url": item.url })) } },
      generateBreadcrumbSchema([{ name: "Promorang", url: "https://www.promorang.co" }, { name: pageTitle, url: pageUrl }]),
    ],
  };
}

/**
 * Generates schema.org/LocalBusiness structured JSON-LD for local venue SEO
 */
export function generateLocalBusinessSchema(merchant: SchemaMerchant, siteUrl = "https://www.promorang.co") {
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": merchant.name,
    "description": merchant.description || merchant.name,
    "image": merchant.image_url || undefined,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": merchant.address || undefined,
      "addressLocality": merchant.city || undefined,
      "addressCountry": merchant.country || undefined
    },
    ...(merchant.latitude && merchant.longitude ? {
      "geo": {
        "@type": "GeoCoordinates",
        "latitude": merchant.latitude,
        "longitude": merchant.longitude
      }
    } : {}),
    "url": merchant.website_url || `${siteUrl}/merchants/${merchant.id}`,
    "telephone": merchant.phone || undefined
  };
}

/**
 * Generates schema.org/Offer structured JSON-LD for discounts & perks
 */
export function generateOfferSchema(offer: SchemaOffer, siteUrl = "https://www.promorang.co") {
  return {
    "@context": "https://schema.org",
    "@type": "Offer",
    "name": offer.title,
    "description": offer.description || `Claim ${offer.title} on Promorang.`,
    "offeredBy": {
      "@type": "Organization",
      "name": offer.merchant_name || "Promorang Partner"
    },
    "url": `${siteUrl}/offers/${offer.id}`,
    "priceCurrency": "JMD",
    "availability": "https://schema.org/InStock"
  };
}
