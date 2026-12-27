import { matchesCityHub, type CityOption } from "@/lib/city-hubs";
import { supabase } from "@/integrations/supabase/client";

// Public directory view is the only source. Do not join base content records,
// creator profiles, Pieces, counters or legacy content endpoints.
export const PUBLIC_CONTENT_FIELDS = "id,slug,title,description,media_url,platform,posted_at,category,city,city_slug,country,country_slug,location,venue_name,associated_brand_names,linked_moment_id,linked_moment_slug,linked_moment_title" as const;
export type PublicDirectoryContent = {
  id: string;
  slug: string | null;
  title: string;
  description: string | null;
  media_url: string | null;
  platform: string | null;
  posted_at: string;
  category: string | null;
  city: string | null;
  city_slug: string | null;
  country: string | null;
  country_slug: string | null;
  location: string | null;
  venue_name: string | null;
  associated_brand_names: string[] | null;
  linked_moment_id: string | null;
  linked_moment_slug: string | null;
  linked_moment_title: string | null;
};

export function isPublicContentId(value: string | null | undefined): value is string {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}
export const publicContentHref = (id: string) => `/discover/content?content=${encodeURIComponent(id)}`;

export function safeOrganicPreview(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    // A known legacy CDN is not a verified media source; never replace it with
    // stock artwork or infer playback. Only direct, unsigned HTTPS image paths.
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
      (url.port && url.port !== "443") || !host.includes(".") || /^\d+(?:\.\d+){3}$/.test(host) || host.startsWith("[") ||
      host === "localhost" || /\.(?:local|localhost|internal)$/.test(host) ||
      host === "cdn.promorang.com" || host.endsWith(".cdn.promorang.com") || !/\.(?:jpe?g|png|webp|avif|gif)$/i.test(url.pathname)) return null;
    return url.href;
  } catch { return null; }
}

export function isPublicDatedContent(item: { id: string | null; title: string | null; posted_at: string | null }, now = Date.now()): item is {id:string;title:string;posted_at:string} {
  return isPublicContentId(item.id) && Boolean(item.title?.trim() && item.posted_at && Number.isFinite(Date.parse(item.posted_at)) && Date.parse(item.posted_at) <= now);
}

const normalize = (value?: string | null) => (value || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export function organicContentMarket(item: PublicDirectoryContent, city: CityOption): "local" | "unlocated" | "market" | "remote" {
  const country = normalize(item.country_slug || item.country);
  const citySpecific = Boolean(item.city?.trim() || item.city_slug?.trim() || item.location?.trim() || item.venue_name?.trim());
  const countryMatches = Boolean(country && [city.countryCode, city.countryName].some(value => normalize(value) === country));
  if (!citySpecific && !country) return "unlocated";
  // Explicit country mismatch is authoritative, even for same-name cities.
  if (country && !countryMatches) return "remote";
  if (!citySpecific) return "market";
  return matchesCityHub({
    city: item.city, city_slug: item.city_slug, country: item.country, country_slug: item.country_slug,
    location: item.location, venue_name: item.venue_name,
  }, city) ? "local" : "remote";
}

export function publicContentDate(item: PublicDirectoryContent, locale: string) {
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(item.posted_at));
}

/** The view can return multiple linked Moment rows for a single organic item. */
export function uniquePublicContent(rows: PublicDirectoryContent[]): PublicDirectoryContent[] {
  const byId = new Map<string, PublicDirectoryContent>();
  for (const item of rows) {
    const previous = byId.get(item.id);
    if (!previous) byId.set(item.id, item);
    else if (previous.linked_moment_id !== item.linked_moment_id) {
      byId.set(item.id, { ...previous, linked_moment_id: null, linked_moment_slug: null, linked_moment_title: null });
    }
  }
  return [...byId.values()];
}

export async function readPublicContentDirectory(contentId?: string, limit = 48): Promise<PublicDirectoryContent[]> {
  if (contentId !== undefined && !isPublicContentId(contentId)) throw new TypeError();
  const exactId = contentId?.toLowerCase();
  const now = Date.now();
  let query = supabase.from("view_public_content_directory")
    .select(PUBLIC_CONTENT_FIELDS)
    .lte("posted_at", new Date(now).toISOString());
  if (exactId !== undefined) query = query.eq("id", exactId);
  const {data,error} = await query.order("posted_at", { ascending:false, nullsFirst:false }).order("id", {ascending:true}).limit(exactId ? 24 : limit);
  if (error) throw error;
  const rows = (data || []).filter(row => isPublicDatedContent(row, now) && (exactId === undefined || row.id === exactId)) as PublicDirectoryContent[];
  return uniquePublicContent(rows);
}
