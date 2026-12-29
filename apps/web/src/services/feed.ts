import { API_BASE_URL } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { translate } from "@/i18n/I18nContext";
import { isPublicContentId, publicContentHref, safeOrganicPreview } from "@/lib/public-content-directory";
import type {
  FeedAction,
  FeedContext,
  FeedIntent,
  FeedItem,
  FeedResponse,
  FeedScoreBreakdown,
} from "@promorang/shared";

export type { FeedAction, FeedContext, FeedIntent, FeedItem, FeedResponse, FeedScoreBreakdown } from "@promorang/shared";

interface RawFeedItem extends Record<string, any> {
  id: string;
  type?: string;
  object_type?: string;
}

const normalizeFeedItem = (item: RawFeedItem): FeedItem => {
  const type=item.object_type as "moment"|"content"|"product";
  const id=String(item.entity_id);
  const href=type==="moment"?`/moments/${encodeURIComponent(id)}`:type==="product"?`/shop/${encodeURIComponent(id)}`:publicContentHref(id);
  return {
    id:`feed:${type}:${id}`, object_type:type, entity_id:id, title:item.title,
    subtitle: type==="product"?item.merchant_name:type==="content"?item.platform:undefined,
    description:item.description, image_url:safeOrganicPreview(item.image_url)||undefined,
    reason_labels:item.reason_labels, score:item.score,
    primary_cta:{label:translate("auth.open"),action:"view",href},
    context:{starts_at:type==="moment"?item.starts_at:undefined,ends_at:type==="moment"?item.ends_at:undefined,
      location_name:item.venue_name||item.location||[item.city,item.country].filter(Boolean).join(", ")||undefined, city:item.city},
    raw:item,
  };
};

// Defend the browser boundary as well as the canonical API. Do not restore
// direct raw table reads when an account has no feed or the API fails.
const publicFeedCandidate = (item: RawFeedItem): RawFeedItem | null => {
  if (!item?.id || typeof item.id !== "string" || typeof item.title !== "string" || !item.title.trim()) return null;
  const type = item.object_type || item.type;
  let allowed: string[];
  if (type === "moment" || type === "event") {
    if (!isPublicContentId(item.id) || !Number.isFinite(Date.parse(item.starts_at)) || !["live","starting_soon","upcoming"].includes(item.lifecycle) || item.is_active !== true || item.visibility !== "open" || !["approved_unfunded","funded","joinable","active","processing","scheduled"].includes(item.status) || !["stakeholder_created","imported"].includes(item.content_origin)) return null;
    allowed = ["starts_at","ends_at","timezone","location","city","country","venue_name","lifecycle","status"];
  } else if (type === "content") {
    if (!isPublicContentId(item.id) || !Number.isFinite(Date.parse(item.posted_at)) || Date.parse(item.posted_at)>Date.now() || item.status !== "published" || item.content_origin !== "stakeholder_created") return null;
    allowed = ["posted_at","platform","city","country","status"];
  } else if (type === "product") {
    if (!/^(merchant_product|organization_product):[0-9a-f-]{36}$/i.test(String(item.listing_id||"")) || !isPublicContentId(String(item.listing_id).split(":")[1]) || item.is_active !== true || item.visibility !== "public" || item.moment_exclusive !== false || !["merchant_products","products"].includes(item.source_table) || (item.source_table==="merchant_products"? !String(item.listing_id).startsWith("merchant_product:") : !String(item.listing_id).startsWith("organization_product:"))) return null;
    if (item.expires_at && (!Number.isFinite(Date.parse(item.expires_at)) || Date.parse(item.expires_at) < Date.now())) return null;
    allowed = ["listing_id","merchant_name","price","currency","city","country","expires_at"];
  } else return null;
  const safe: RawFeedItem = { id:item.id, object_type:type === "event" ? "moment" : type };
  for (const key of ["title","description","image_url","score",...allowed]) {
    const value = item[key];
    if (typeof value === "string" || (typeof value === "number" && Number.isFinite(value))) safe[key] = value;
  }
  // Canonical identity comes from the selected public row, not arbitrary CTA/routing metadata.
  safe.entity_id = safe.object_type === "product" && typeof safe.listing_id === "string" ? safe.listing_id : safe.id;
  safe.reason_labels = Array.isArray(item.reason_labels) ? item.reason_labels.filter((x: unknown) => typeof x === "string" && ["In saved area","Matches your interests","High match"].includes(x)) : [];
  return safe;
};

export class FeedUnavailableError extends Error {}

export const getForYouFeed = async ({
  actorId,
  intent = null,
  offset = 0,
  limit = 24,
  signal,
}: {
  actorId: string;
  intent?: FeedIntent | null;
  offset?: number;
  limit?: number;
  signal?: AbortSignal;
}): Promise<FeedResponse> => {
  const initial = await supabase.auth.getSession();
  const session = initial.data.session;
  if (initial.error || !session?.access_token || session.user.id !== actorId) throw new FeedUnavailableError();
  const params = new URLSearchParams({offset:String(offset),limit:String(limit)});
  if (intent) params.set("intent",intent);
  const response = await fetch(`${API_BASE_URL}/feed/for-you?${params.toString()}`, {
    credentials: "omit", cache: "no-store", signal,
    headers: { Authorization: `Bearer ${session.access_token}` },
  });
  if (!response.ok) throw new FeedUnavailableError();
  const payload = await response.json();
  const current = await supabase.auth.getSession();
  if (current.error || current.data.session?.user.id !== actorId || signal?.aborted) throw new FeedUnavailableError();
  if (payload?.status !== "success" || !Array.isArray(payload.data?.feed) || !payload.data?.meta) throw new FeedUnavailableError();
  const meta = payload.data.meta;
  if (payload.warning && !Array.isArray(meta.partial_sources)) throw new FeedUnavailableError();
  let rows: RawFeedItem[] = payload.data.feed.map(publicFeedCandidate).filter((x: RawFeedItem|null): x is RawFeedItem => x !== null);
  if (intent === "tonight") rows = rows.filter(item => item.object_type==="moment");
  else if (intent === "nearby") rows = rows.filter(item => item.reason_labels?.includes("In saved area"));
  // Unverified earning inventory stays in its separately verified offer/access path.
  else if (intent === "earn") rows = [];
  const safeSources = (value: unknown): string[] => Array.isArray(value) ? value.filter((x): x is string => typeof x === "string").slice(0,20) : [];
  return {
    feed: rows.map(item => normalizeFeedItem(item)),
    meta: {
      next_offset: Number.isFinite(meta.next_offset) ? meta.next_offset : offset+payload.data.feed.length,
      has_more: meta.has_more === true,
      active_intent: intent,
      ranking_profile: meta.ranking_profile === "creator" ? "creator" : "participant",
      user_interests: safeSources(meta.user_interests),
      partial_sources: safeSources(meta.partial_sources),
      held_sources: safeSources(meta.held_sources),
    },
  };
};
