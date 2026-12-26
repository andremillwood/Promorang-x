export type CommerceProvenanceFields = {
  preview_only?: boolean | null;
  listing_id?: string | null;
  source_id?: string | null;
  name?: string | null;
  description?: string | null;
  merchant_name?: string | null;
  merchant_slug?: string | null;
  venue_name?: string | null;
  linked_moment_title?: string | null;
  sku?: string | null;
};

// Exact legacy illustrative aliases. A copied row must not become purchasable
// merely because the example name has no "sample" token.
const ILLUSTRATIVE_LISTING_IDS = new Set([
  "devon-house-tasting-passport", "devon-house-passport",
  "fat-wednesday-vip-pack", "fat-wednesday-pack",
  "blue-mountain-coffee-flight", "blue-mountain-flight",
  "downtown-artwalk-reggae-pass", "artwalk-reggae-pass",
]);

export const isSampleCommerceListing = (listing: CommerceProvenanceFields) => {
  if (listing.preview_only === true || [listing.listing_id, listing.source_id].some(
    (id) => typeof id === "string" && ILLUSTRATIVE_LISTING_IDS.has(id.trim().toLowerCase()),
  )) return true;
  const searchable = [
    listing.listing_id,
    listing.source_id,
    listing.name,
    listing.description,
    listing.merchant_name,
    listing.merchant_slug,
    listing.venue_name,
    listing.linked_moment_title,
    listing.sku,
  ].filter(Boolean).join(" ").toLowerCase();

  return /(^|[\s_./@-])(demo|sample|example|mock|test|preview|starter pack|creator hoodie|content template|strategy session|ultimate creator)([\s_./@-]|$)/i.test(searchable) ||
    searchable.includes("creator starter pack") ||
    searchable.includes("premium content templates") ||
    searchable.includes("promorang logo t-shirt") ||
    searchable.includes("creator hoodie") ||
    searchable.includes("content strategy session") ||
    searchable.includes("ultimate creator bundle");
};

export const commerceCategorySlug = (category?: string | null) =>
  String(category || "uncategorized")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// Browsable public directory rows are not necessarily purchasable inventory.
// Keep the current checkout contract on canonical merchant_products only.
export type CommerceAvailabilityFields = CommerceProvenanceFields & {
  source_table?: string | null;
  merchant_user_id?: string | null;
  is_active?: boolean | null;
  visibility?: string | null;
  inventory_quantity?: number | null;
  is_unlimited?: boolean | null;
};
export const hasActionableCommerceListing = (listing?: CommerceAvailabilityFields | null) => {
  if (!listing || isSampleCommerceListing(listing) || listing.source_table !== 'merchant_products' ||
      !listing.source_id || !listing.merchant_user_id || listing.is_active !== true || listing.visibility !== 'public') return false;
  // Finite stock is authoritative even when an explicit continue flag exists.
  if (listing.inventory_quantity != null) return Number.isInteger(listing.inventory_quantity) && listing.inventory_quantity > 0;
  return listing.is_unlimited === true;
};
