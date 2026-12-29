import { useEffect,useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { ContentContext } from "@promorang/shared";

export type ContentDistributionAsset = {
  id: string;
  campaign_id: string;
  content_item_id?: string | null;
  creator_id?: string | null;
  title: string;
  description?: string | null;
  asset_type: "content" | "link" | "image" | "video" | "text" | "audio" | "other";
  target_url?: string | null;
  media_url?: string | null;
  status: "draft" | "active" | "paused" | "archived";
  attribution_slug?: string | null;
  metadata?: Record<string, unknown>;
};

export type ContentDistributionCampaign = {
  id: string;
  owner_id: string;
  sponsor_id?: string | null;
  linked_moment_id?: string | null;
  title: string;
  description?: string | null;
  objective_type: "awareness" | "engagement" | "share" | "signup" | "sale" | "content_launch" | "custom";
  status: "draft" | "active" | "paused" | "completed" | "cancelled";
  starts_at?: string | null;
  ends_at?: string | null;
  reward_config?: {
    base_points?: number;
    point_multiplier?: number;
    points_by_action?: Record<string, number>;
  };
  promoshare_config?: {
    enabled?: boolean;
    actions?: string[];
    entries_per_action?: number;
    entries_by_action?: Record<string, number>;
  };
  budget_amount?: number;
  budget_currency?: string;
  metadata?: Record<string, unknown>;
  content_distribution_assets?: ContentDistributionAsset[];
};

export type ContentDistributionLeaderboardRow = {
  id: string;
  campaign_id: string;
  user_id: string;
  rank_position: number;
  shares_count: number;
  clicks_count: number;
  engagements_count: number;
  conversions_count: number;
  points_earned: number;
  promoshare_entries_earned: number;
  distribution_score: number;
  user?: {
    id: string;
    username?: string | null;
    display_name?: string | null;
    avatar_url?: string | null;
  } | null;
};

type ApiOptions = {
  method?: string;
  body?: unknown;
  token?: string;
};

export class ContentDistributionRequestError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ContentDistributionRequestError";
    this.status = status;
  }
}

async function apiFetch<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    },
    credentials: "include",
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new ContentDistributionRequestError(
      payload.error || `Content distribution request failed with ${response.status}`,
      response.status
    );
  }

  return response.json();
}

// Public results are account-aware (blocks); never reuse another user's cache
// or silently read as guest during a session transition or auth error.
function useReleaseReadScope() {
  const { session, user, loading } = useAuth();
  const actor = session?.user?.id ?? null;
  const ready = !loading && (user?.id ?? null) === actor && (!actor || !!session?.access_token);
  const key = ready ? (actor || "guest") : "pending";
  async function read<T>(path: string): Promise<T> {
    if (!ready) throw new ContentDistributionRequestError("Release source unavailable", 503);
    const before = await supabase.auth.getSession();
    const current = before.data.session;
    if (before.error || (current?.user?.id ?? null) !== actor || (actor && !current?.access_token)) {
      throw new ContentDistributionRequestError("Release source unavailable", 503);
    }
    const data = await apiFetch<T>(path, { token: current?.access_token });
    const after = await supabase.auth.getSession();
    if (after.error || (after.data.session?.user?.id ?? null) !== actor) {
      throw new ContentDistributionRequestError("Release source unavailable", 503);
    }
    return data;
  }
  return { actor, key, ready, read };
}

// Release publication is personal to the verified actor, not an action
// on behalf of a managed client. Workspace switches invalidate an attempt.
export function useReleaseOwnerScope() {
  const { session, user, loading, activeOrgId, agencyClients, organizations } = useAuth();
  const actor = session?.user?.id ?? null;
  const managed = Boolean(activeOrgId && ((agencyClients||[]).some(client=>client.id===activeOrgId) || !(organizations||[]).some(org=>org.id===activeOrgId)));
  const ready = !loading && !!actor && user?.id===actor && !!session?.access_token && !managed;
  const key = ready ? JSON.stringify([actor,activeOrgId||null]) : managed ? "managed" : "unavailable";
  const current = useRef({key,ready});
  current.current={key,ready};
  useEffect(()=>{current.current={key,ready};return()=>{current.current={key,ready:false};};},[key,ready]);
  const isCurrent=(expected:string)=>current.current.ready&&current.current.key===expected;
  async function request<T>(path:string,options:ApiOptions={}) {
    if (!isCurrent(key)) throw new ContentDistributionRequestError("Release source unavailable",503);
    const before=await supabase.auth.getSession();
    const verified=before.data.session;
    if (!isCurrent(key)||before.error||verified?.user?.id!==actor||!verified?.access_token)
      throw new ContentDistributionRequestError("Release source unavailable",503);
    const data=await apiFetch<T>(path,{...options,token:verified.access_token});
    const after=await supabase.auth.getSession();
    if (!isCurrent(key)||after.error||after.data.session?.user?.id!==actor)
      throw new ContentDistributionRequestError("Release source unavailable",503);
    return data;
  }
  return {actor,managed,ready,loading,key,isCurrent,request};
}

export function useContentDrops(status = "active") {
  const scope = useReleaseReadScope();
  const query = useQuery({
    queryKey: ["content-drops", status, scope.key],
    queryFn: async () => {
      const payload = await scope.read<{ success: boolean; data: ContentDistributionCampaign[] }>(
        `/content-distribution/campaigns?status=${encodeURIComponent(status)}`
      );
      return payload.data;
    },
    enabled: scope.ready,
    staleTime: 0,
    gcTime: 0,
  });
  return { ...query, isLoading: !scope.ready || query.isLoading, data: scope.ready && !query.error ? query.data : undefined };
}

export function useMyContentDrops(status = "all") {
  const scope = useReleaseOwnerScope();
  const query = useQuery({
    queryKey: ["my-content-drops", status, scope.key],
    queryFn: async () => {
      const payload = await scope.request<{ success: boolean; data: ContentDistributionCampaign[] }>(
        `/content-distribution/me/campaigns?status=${encodeURIComponent(status)}`
      );
      return payload.data;
    },
    enabled: scope.ready,
    staleTime: 0,
    gcTime: 0,
  });
  return { ...query, isLoading:scope.loading||query.isLoading, managed:scope.managed, data: scope.ready && !query.error ? query.data : undefined };
}

export function useContentDrop(campaignId?: string) {
  const scope = useReleaseReadScope();
  const query = useQuery({
    queryKey: ["content-drop", campaignId, scope.key],
    queryFn: async () => {
      const payload = await scope.read<{ success: boolean; data: ContentDistributionCampaign }>(
        `/content-distribution/campaigns/${encodeURIComponent(campaignId || "")}`
      );
      return payload.data;
    },
    enabled: scope.ready && !!campaignId,
    staleTime: 0,
    gcTime: 0,
  });
  return { ...query, isLoading: !scope.ready || query.isLoading, data: scope.ready && !query.error ? query.data : undefined };
}

export function useContentDropContext(campaignId?: string) {
  const scope = useReleaseReadScope();
  const query = useQuery({
    queryKey: ["content-drop-context", campaignId, scope.key],
    queryFn: async () => {
      const payload = await scope.read<{ success: boolean; data: ContentContext }>(`/content-distribution/campaigns/${encodeURIComponent(campaignId || "")}/context`);
      return payload.data;
    },
    enabled: scope.ready && !!campaignId,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  return { ...query, isLoading: !scope.ready || query.isLoading, data: scope.ready && !query.error ? query.data : undefined };
}

export function useContentDropLeaderboard(campaignId?: string) {
  const scope = useReleaseReadScope();
  const query = useQuery({
    queryKey: ["content-drop-leaderboard", campaignId, scope.key],
    queryFn: async () => {
      const payload = await scope.read<{ success: boolean; data: ContentDistributionLeaderboardRow[] }>(
        `/content-distribution/campaigns/${encodeURIComponent(campaignId || "")}/leaderboard`
      );
      return payload.data;
    },
    enabled: scope.ready && !!campaignId,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  return { ...query, isLoading: !scope.ready || query.isLoading, data: scope.ready && !query.error ? query.data : undefined };
}

export function useCreateContentDrop() {
  const scope=useReleaseOwnerScope();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      scope.request<{ success: boolean; data: ContentDistributionCampaign }>("/content-distribution/campaigns", {
        method: "POST",
        body,
      }),
    onMutate:()=>({key:scope.key}),
    onSuccess: (_data,_vars,context) => {
      queryClient.invalidateQueries({ queryKey: ["content-drops"] });
      queryClient.invalidateQueries({ queryKey: ["my-content-drops"] });
      if(!context||!scope.isCurrent(context.key))return;
      toast({
        title: "Release record created",
        description: "The release record is saved. Publishing is complete only after its asset is attached and the record is activated.",
      });
    },
    onError: (error: Error,_vars,context) => {
      if(!context||!scope.isCurrent(context.key))return;
      toast({
        title: "Drop creation failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

export function useUpdateContentDropStatus() {
  const scope=useReleaseOwnerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ campaignId, status, rightsConfirmed }: { campaignId: string; status: ContentDistributionCampaign["status"]; rightsConfirmed?: boolean }) =>
      scope.request<{ success: boolean; data: ContentDistributionCampaign }>(
        `/content-distribution/campaigns/${campaignId}/status`,
        {
          method: "PATCH",
            body: { status, ...(rightsConfirmed === true ? {rights_confirmed:true} : {}) },
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["content-drop", variables.campaignId] });
      queryClient.invalidateQueries({ queryKey: ["content-drops"] });
      queryClient.invalidateQueries({ queryKey: ["my-content-drops"] });
    },
  });
}

export function useAddContentDropAsset() {
  const scope=useReleaseOwnerScope();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ campaignId, body }: { campaignId: string; body: Record<string, unknown> }) =>
      scope.request<{ success: boolean; data: ContentDistributionAsset }>(
        `/content-distribution/campaigns/${campaignId}/assets`,
        {
          method: "POST",
            body,
        }
      ),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["content-drop", variables.campaignId] });
      queryClient.invalidateQueries({ queryKey: ["content-drops"] });
      queryClient.invalidateQueries({ queryKey: ["my-content-drops"] });
    },
  });
}

export function useRecordContentDropAction(campaignId?: string) {
  const { session } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiFetch<{ success: boolean; data: unknown }>(`/content-distribution/campaigns/${campaignId}/actions`, {
        method: "POST",
        token: session?.access_token,
        body,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["content-drop-leaderboard", campaignId] });
      toast({
        title: "Contribution recorded",
        description: "Your action was added to this drop's momentum.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Action was not recorded",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
