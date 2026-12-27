import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useMarket } from "@/contexts/MarketContext";

import { API_BASE_URL } from "@/lib/api";

export type OfferDistribution = {
  channel: "direct" | "moment" | "content" | "promoshare" | "campaign" | "referral" | "manual";
  trigger_event: string;
  source_id?: string | null;
  source_label?: string | null;
  qualification_rules?: Record<string, unknown>;
  allocation_limit?: number | null;
  allocation_count?: number;
  is_active?: boolean;
};

export type Offer = {
  id: string;
  metadata?: {promocard_design?: {merchant:string; finish:string}; [k:string]:unknown};
  organization_id?: string | null;
  owner_user_id?: string;
  title: string;
  description?: string | null;
  image_url?: string | null;
  terms?: string | null;
  reward_type: string;
  fulfillment_type: string;
  value_amount?: number | null;
  value_currency?: string | null;
  quantity_total?: number | null;
  quantity_reserved: number;
  quantity_redeemed: number;
  status: string;
  starts_at: string;
  ends_at?: string | null;
  offer_distributions?: OfferDistribution[];
  offer_issuances?: Array<{ id: string; status: string }>;
};

export type OfferShippingAddress = {
  name: string;
  line1: string;
  line2?: string;
  city: string;
  region?: string;
  postal_code: string;
  country: string;
  phone?: string;
};

export type OfferIssuance = {
  id: string;
  status: string;
  redemption_code: string;
  issued_at: string;
  claimed_at?: string | null;
  redeemed_at?: string | null;
  expires_at?: string | null;
  fulfillment_data?: {
    shipping_address?: Partial<OfferShippingAddress> | null;
    shipping_stage?: string | null;
    tracking_number?: string | null;
    carrier?: string | null;
    shipped_at?: string | null;
    delivered_at?: string | null;
    notes?: string | null;
    automatic?: { delivered_at?: string; reward_type?: string; amount?: number | null; wallet?: string | null };
    [key: string]: unknown;
  };
  offers: Offer;
};

async function request<T>(path: string, token?: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/offers${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const payload = await response.json();
  if (!response.ok || !payload.success) throw new Error(payload.error || "Offer request failed");
  return payload.data;
}

export function useOwnerOffers() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["offers", "mine", session?.user.id],
    queryFn: () => request<Offer[]>("/mine", session?.access_token),
    enabled: !!session?.access_token,
  });
}

export function usePublicOffers() {
  const { city, country } = useMarket();
  const params = new URLSearchParams({
    channel: "direct",
    city: city.id,
    cityName: city.name,
    country: country.code,
  });
  return useQuery({
    queryKey: ["offers", "public", city.id, country.code],
    retry: 1,
    staleTime: 30_000,
    queryFn: async () => {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 12000);
      try { return await request<Offer[]>(`/public?${params.toString()}`, undefined, { signal: controller.signal }); }
      finally { window.clearTimeout(timeout); }
    },
  });
}

export function useOfferWallet() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["offers", "wallet", session?.user.id],
    queryFn: () => request<OfferIssuance[]>("/wallet", session?.access_token),
    enabled: !!session?.access_token,
  });
}

function invalidateOfferSurfaces(client: ReturnType<typeof useQueryClient>) {
  client.invalidateQueries({ queryKey: ["offers"] });
  client.invalidateQueries({ queryKey: ["experience-card"] });
  client.invalidateQueries({ queryKey: ["promocard"] });
}

export function useCreateOffer() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: Record<string, unknown>) => request<Offer>("", session?.access_token, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}

export function useUpdateOffer() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }: { id: string } & Record<string, unknown>) => request<Offer>(`/${id}`, session?.access_token, { method: "PATCH", body: JSON.stringify(body) }),
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}

export function useClaimIssuance() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (input: string | { id: string; shipping_address?: OfferShippingAddress; notes?: string }) => {
      const id = typeof input === "string" ? input : input.id;
      const body = typeof input === "string" ? {} : { shipping_address: input.shipping_address, notes: input.notes };
      return request<OfferIssuance>(`/issuances/${id}/claim`, session?.access_token, { method: "POST", body: JSON.stringify(body) });
    },
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}

export function usePendingFulfillments() {
  const { session } = useAuth();
  return useQuery({
    queryKey: ["offers", "pending"],
    queryFn: () => request<OfferIssuance[]>("/pending", session?.access_token),
    enabled: !!session?.access_token,
  });
}

export function useSaveOfferAddress() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, shipping_address }: { id: string; shipping_address: OfferShippingAddress }) =>
      request<OfferIssuance>(`/issuances/${id}/address`, session?.access_token, { method: "POST", body: JSON.stringify({ shipping_address }) }),
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}

export function useFulfillOffer() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { id: string; action: "confirm" | "ship" | "deliver"; tracking_number?: string; carrier?: string; notes?: string }) =>
      request<OfferIssuance>(`/issuances/${body.id}/fulfill`, session?.access_token, {
        method: "POST",
        body: JSON.stringify({ action: body.action, tracking_number: body.tracking_number, carrier: body.carrier, notes: body.notes }),
      }),
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}

export function useDirectOfferClaim() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => request<OfferIssuance>(`/${id}/claim`, session?.access_token, { method: "POST" }),
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}

export function useRedeemOffer() {
  const { session } = useAuth();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { code: string; venue_id?: string; notes?: string }) => request<OfferIssuance>("/redeem", session?.access_token, { method: "POST", body: JSON.stringify(body) }),
    onSuccess: () => invalidateOfferSurfaces(client),
  });
}
