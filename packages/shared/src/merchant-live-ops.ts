import { COUNTRY_MARKETS } from "./markets";
export type MerchantLiveOpsListing = {
  id: string;
  name: string;
  linked_moment_id?: string | null;
  inventory_quantity?: number | null;
  is_active?: boolean | null;
};

export type MerchantLiveOpsReceipt = {
  id: string;
  status: string;
  receipt_type: string;
  amount?: number | string | null;
  currency?: string | null;
  attribution?: Record<string, unknown> | null;
};

export type MerchantLiveOpsSummary = {
  activeListings: number;
  lowStock: number;
  soldOut: number;
  needsAction: number;
  fulfilled: number;
  fulfilledPurchaseValue: MerchantCurrencyTotals;
};

export type MerchantCurrencyTotals = { amounts: Array<{ currency: string; amount: number }>; unavailableCount: number };
const fallbackCurrencies = new Set<string>(COUNTRY_MARKETS.map(market => market.currency));
export function readMerchantMoney(amount: unknown, currency: unknown): { currency: string; amount: number } | null {
  if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency) ||
      (typeof amount !== "number" && typeof amount !== "string") ||
      (typeof amount === "string" && !amount.trim())) return null;
  const value = Number(amount);
  if (!Number.isFinite(value) || value < 0) return null;
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: "currency") => string[] };
  const supported = intl.supportedValuesOf ? intl.supportedValuesOf("currency").includes(currency) : fallbackCurrencies.has(currency);
  return supported ? { currency, amount: value } : null;
}
export function summarizeFulfilledPurchaseValue(receipts: MerchantLiveOpsReceipt[]): MerchantCurrencyTotals {
  const totals = new Map<string, number>();
  let unavailableCount = 0;
  for (const receipt of receipts) {
    if (receipt.status !== "fulfilled" || receipt.receipt_type !== "purchase") continue;
    const value = readMerchantMoney(receipt.amount, receipt.currency);
    if (!value) { unavailableCount++; continue; }
    const next = (totals.get(value.currency) ?? 0) + value.amount;
    if (!Number.isFinite(next)) { unavailableCount++; continue; }
    totals.set(value.currency, next);
  }
  return { amounts: Array.from(totals, ([currency, amount]) => ({ currency, amount })).sort((a,b)=>a.currency.localeCompare(b.currency)), unavailableCount };
}
export function summarizeMerchantLiveOps(listings: MerchantLiveOpsListing[], receipts: MerchantLiveOpsReceipt[]): MerchantLiveOpsSummary {
  const active = listings.filter((item) => item.is_active !== false);
  const quantity = (item: MerchantLiveOpsListing) => item.inventory_quantity == null ? null : Number(item.inventory_quantity);
  return {
    activeListings: active.length,
    lowStock: active.filter((item) => { const value = quantity(item); return value != null && value > 0 && value <= 5; }).length,
    soldOut: active.filter((item) => quantity(item) === 0).length,
    needsAction: receipts.filter((receipt) => ["issued", "pending"].includes(receipt.status)).length,
    fulfilled: receipts.filter((receipt) => receipt.status === "fulfilled").length,
    fulfilledPurchaseValue: summarizeFulfilledPurchaseValue(receipts),
  };
}
