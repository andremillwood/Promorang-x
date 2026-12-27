import { translate } from "@/i18n/I18nContext";
import { API_BASE_URL } from "@/lib/api";
import { currentUiLocale } from "@/i18n/geo-locale";
import { matchesCityHub, type CityOption } from "@/lib/city-hubs";
import { importedListingCopy } from "@/i18n/imported-listing-copy";

export type MomentLifecycle = "live" | "starting_soon" | "upcoming" | "recently_ended";

export interface CanonicalMoment {
  id: string;
  slug?: string | null;
  title: string;
  description?: string | null;
  category?: string | null;
  location?: string | null;
  city?: string | null;
  city_slug?: string | null;
  country?: string | null;
  country_code?: string | null;
  country_slug?: string | null;
  state?: string | null;
  market_key?: string | null;
  timezone?: string | null;
  venue_name?: string | null;
  venue_id?: string | null;
  venue_slug?: string | null;
  city?: string | null;
  country?: string | null;
  banner_image_url?: string | null;
  schedule_precision?: string | null;
  moment_mode?: string | null;
  scene_id?: string | null;
  scene_slug?: string | null;
  scene_title?: string | null;
  starts_at: string;
  ends_at?: string | null;
  effective_ends_at: string;
  lifecycle: MomentLifecycle | "completed";
  image_url?: string | null;
  reward?: string | null;
  host_id?: string | null;
  organizer_id?: string | null;
  max_participants?: number | null;
  participant_count: number;
  associated_brands?: Array<{ id: string | null; name: string; slug: string | null }>;
  associated_brand_names: string[];
  associated_offers?: Array<{
    id: string;
    title: string;
    description?: string | null;
    image_url?: string | null;
    reward_type?: string | null;
    value_amount?: number | null;
    value_currency?: string | null;
    source_label?: string | null;
  }>;
  data_quality_issues: string[];
  end_time_inferred: boolean;
  sponsorship_ready: boolean;
  content_origin?: string | null;
  ownership_status?: string | null;
  claim_status?: string | null;
  claimed_by?: string | null;
  external_source_url?: string | null;
  recurrence_timezone?: string | null;
  recurrence_enabled?: boolean | null;
  recurrence_frequency?: "daily" | "weekly" | "monthly" | null;
  recurrence_interval?: number | null;
}

export interface CanonicalMomentFeed {
  moments: CanonicalMoment[];
  buckets: Record<MomentLifecycle, CanonicalMoment[]>;
  counts: Record<MomentLifecycle, number>;
  generated_at: string;
  timezone: string;
  health: { assessed: number; surfaced: number; needs_attention: number };
}

export async function getCanonicalMomentFeed(): Promise<CanonicalMomentFeed> {
  const response = await fetch(`${API_BASE_URL}/moments/feed`, { credentials: "include" });
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.data) {
    throw new Error(payload?.error || "Current moments are unavailable");
  }
  return payload.data as CanonicalMomentFeed;
}

export function momentLifecycleLabel(lifecycle: CanonicalMoment["lifecycle"]) {
  if (lifecycle === "completed") return importedListingCopy[currentUiLocale()].ended;
  if (lifecycle === "live") return translate("web.liveNow");
  if (lifecycle === "starting_soon") return translate("web.startingSoon");
  if (lifecycle === "recently_ended") return translate("web.lastNight");
  return translate("web.comingUp");
}

// Display only the source precision. Date-only or missing zone must not
// become a precise local time; an invalid timestamp contributes no label.
export function memberMomentDate(moment: CanonicalMoment, locale: string) {
  if (!moment.starts_at || !Number.isFinite(Date.parse(moment.starts_at))) return "";
  const imported = moment.content_origin === "imported" || moment.content_origin === "scraped";
  const exact = Boolean(moment.timezone && moment.schedule_precision !== "date" && (!imported || moment.schedule_precision === "exact"));
  try {
    return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", ...(exact ? { hour: "numeric", minute: "2-digit", timeZoneName: "short" } : {}), timeZone: moment.timezone || "UTC" }).format(new Date(moment.starts_at));
  } catch { return ""; }
}


/** No completed, expired, unknown-date or remote Moment is current inventory. */
export function isCurrentLocalMoment(moment: CanonicalMoment, city: CityOption, now = Date.now()) {
  const start = Date.parse(moment.starts_at);
  const end = Date.parse(moment.effective_ends_at);
  return Boolean(moment.id && moment.title?.trim() && ["live", "starting_soon", "upcoming"].includes(moment.lifecycle)
    && Number.isFinite(start) && Number.isFinite(end) && end > now && end > start
    && Boolean(moment.city || moment.city_slug || moment.location || moment.venue_name || moment.market_key || moment.state || (city.id === "all-jamaica" && (moment.country || moment.country_code)))
    && matchesCityHub({ ...moment, title: undefined, description: undefined }, city));
}
