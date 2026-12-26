import { supabase } from "@/integrations/supabase/client";
import { API_BASE_URL } from "@/lib/api";
import { OwnerExperienceSessionError } from "@/lib/owner-experience-error";
import { translate } from "@/i18n/I18nContext";

async function authHeaders() {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}/experience${path}`, {
    ...init,
    headers: {
      ...(await authHeaders()),
      ...(init?.headers || {}),
    },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.error || payload.message || "Could not load this yet");
  }
  return payload.data as T;
}

// Home and PromoCard are private, owner-scoped GETs. A resumed installed app
// may still have a cached user while its access token has expired. Public reads
// and mutations deliberately keep their original transport and never auto-retry.
type OwnerSession = { access_token: string; user: { id: string } };
const ownerRefreshes = new Map<string, Promise<OwnerSession>>();
function ownerSession(value: unknown, expectedOwner: string): OwnerSession {
  const session = value as Partial<OwnerSession> | null;
  if (!expectedOwner || !session?.access_token || session.user?.id !== expectedOwner) {
    throw new OwnerExperienceSessionError();
  }
  return session as OwnerSession;
}
async function currentOwnerSession(expectedOwner: string): Promise<OwnerSession> {
  try {
    const {data,error} = await supabase.auth.getSession();
    if (error) throw new OwnerExperienceSessionError();
    return ownerSession(data.session, expectedOwner);
  } catch { throw new OwnerExperienceSessionError(); }
}
function refreshOwnerSession(expectedOwner: string, rejectedToken: string): Promise<OwnerSession> {
  const pending = ownerRefreshes.get(expectedOwner);
  if (pending) return pending;
  const refresh = (async () => {
    const latest = await currentOwnerSession(expectedOwner);
    // Another concurrent SDK refresh may have already renewed this session.
    if (latest.access_token !== rejectedToken) return latest;
    try {
      const {data,error} = await supabase.auth.refreshSession();
      if (error) throw new OwnerExperienceSessionError();
      return ownerSession(data.session, expectedOwner);
    } catch { throw new OwnerExperienceSessionError(); }
  })();
  ownerRefreshes.set(expectedOwner, refresh);
  void refresh.finally(() => {
    if (ownerRefreshes.get(expectedOwner) === refresh) ownerRefreshes.delete(expectedOwner);
  }).catch(() => undefined);
  return refresh;
}
async function readOwnerExperience<T>(path: string, expectedOwner: string, signal?: AbortSignal): Promise<T> {
  const send = async (session: OwnerSession) => {
    const response = await fetch(`${API_BASE_URL}/experience${path}`, {
      headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
      cache: "no-store",
      signal,
    });
    const payload = await response.json().catch(() => null);
    return { response, payload };
  };
  const session = await currentOwnerSession(expectedOwner);
  let result = await send(session);
  // Retry only an explicit server JWT rejection, never a forbidden action,
  // ledger outage, transport error, missing forwarded header or mutation.
  if (result.response.status === 401 && result.payload?.code === "INVALID_TOKEN") {
    if (signal?.aborted) throw new Error(translate("common.tryAgain"));
    const renewed = await refreshOwnerSession(expectedOwner, session.access_token);
    if (signal?.aborted) throw new Error(translate("common.tryAgain"));
    result = await send(renewed);
  }
  if (result.response.status === 401 && result.payload?.code === "INVALID_TOKEN") throw new OwnerExperienceSessionError();
  if (!result.response.ok || result.payload?.success !== true ||
    !result.payload.data || typeof result.payload.data !== "object" || Array.isArray(result.payload.data)) {
    throw new Error(translate(path === "/home" ? "people.homeErrorCopy" : "card.errorCopy"));
  }
  const data = result.payload.data;
  if (path.startsWith("/card") && (!Array.isArray(data.perks) || !Array.isArray(data.benefits) || !Array.isArray(data.used))) {
    throw new Error(translate(path === "/home" ? "people.homeErrorCopy" : "card.errorCopy"));
  }
  if (path === "/home" && (!Array.isArray(data.communities) || !["member","operator","contributor"].includes(data.role))) {
    throw new Error(translate(path === "/home" ? "people.homeErrorCopy" : "card.errorCopy"));
  }
  // A logout or account change while a request was in flight cannot place
  // the response in another actor's query cache.
  await currentOwnerSession(expectedOwner);
  return result.payload.data as T;
}

export const peopleExperienceApi = {
  home: (ownerId: string, signal?: AbortSignal) => readOwnerExperience<Record<string, any>>("/home", ownerId, signal),
  network: (sceneId?: string) => request<Record<string, any>>(`/network${sceneId ? `?sceneId=${sceneId}` : ""}`),
  perks: () => request<any[]>("/perks"),
  opportunities: (sceneId?: string) => request<any[]>(`/opportunities${sceneId ? `?sceneId=${sceneId}` : ""}`),
  happened: (sceneId?: string) => request<Record<string, any>>(`/happened${sceneId ? `?sceneId=${sceneId}` : ""}`),
  card: (ownerId: string, aim?: string | null, place?: { city?: string; cityName?: string; country?: string }, signal?: AbortSignal) => {
    const params = new URLSearchParams();
    if (aim) params.set("aim", aim);
    if (place?.city) params.set("city", place.city);
    if (place?.cityName) params.set("cityName", place.cityName);
    if (place?.country) params.set("country", place.country);
    const query = params.toString();
    return readOwnerExperience<Record<string, any>>(`/card${query ? `?${query}` : ""}`, ownerId, signal);
  },
  aimCard: (aim: string) =>
    request<Record<string, any>>("/card/aim", { method: "POST", body: JSON.stringify({ aim }) }),
  nearby: (place?: { city?: string; cityName?: string; country?: string }) => {
    const params = new URLSearchParams();
    if (place?.city) params.set("city", place.city);
    if (place?.cityName) params.set("cityName", place.cityName);
    if (place?.country) params.set("country", place.country);
    const query = params.toString();
    return request<any[]>(`/nearby${query ? `?${query}` : ""}`);
  },
  drop: (slug: string) => request<Record<string, any>>(`/drops/${slug}`),
  createDrop: (body: Record<string, unknown>) => request<Record<string, any>>("/drops", { method: "POST", body: JSON.stringify(body) }),
  claimDrop: (slug: string) => request<Record<string, any>>(`/drops/${slug}/claim`, { method: "POST", body: "{}" }),
  takeOpportunity: (id: string, sceneId?: string) =>
    request<Record<string, any>>(`/opportunities/${encodeURIComponent(id)}/take`, { method: "POST", body: JSON.stringify({ sceneId }) }),
  provideInventory: (body: Record<string, unknown>) =>
    request<Record<string, any>>("/inventory", { method: "POST", body: JSON.stringify(body) }),
  hub: (slug: string) => request<Record<string, any>>(`/hubs/${slug}`),
  contribute: (slug: string, kind = "contributor") =>
    request<Record<string, any>>(`/hubs/${slug}/contribute`, { method: "POST", body: JSON.stringify({ kind }) }),
  invite: (slug: string) => request<Record<string, any>>(`/hubs/${slug}/invite`, { method: "POST", body: "{}" }),
  start: (body: Record<string, unknown>) => request<Record<string, any>>("/start", { method: "POST", body: JSON.stringify(body) }),
  ask: (body: Record<string, unknown>) => request<Record<string, any>>("/ask", { method: "POST", body: JSON.stringify(body) }),
  unlockDiscover: (body: Record<string, unknown>) =>
    request<Record<string, any>>("/discover/unlock", { method: "POST", body: JSON.stringify(body) }),
  putUpFound: (body: Record<string, unknown>) =>
    request<Record<string, any>>("/found", { method: "POST", body: JSON.stringify(body) }),
  listFound: (city?: string) => request<any[]>(`/found${city ? `?city=${encodeURIComponent(city)}` : ""}`),
  claimFound: (id: string) =>
    request<Record<string, any>>(`/found/${encodeURIComponent(id)}/claim`, { method: "POST", body: "{}" }),
  crew: () => request<Record<string, any> | null>("/crew"),
  createCrew: (body: Record<string, unknown>) => request<Record<string, any>>("/crew", { method: "POST", body: JSON.stringify(body) }),
  joinCrew: (code: string) => request<Record<string, any>>("/crew/join", { method: "POST", body: JSON.stringify({ code }) }),
  setCrewRole: (role: string, userId?: string) =>
    request<Record<string, any>>("/crew/role", { method: "POST", body: JSON.stringify({ role, userId }) }),
  progress: () => request<Record<string, any>>("/progress"),
  faction: () => request<Record<string, any>>("/faction"),
  setFaction: (faction: string | null) =>
    request<Record<string, any>>("/faction", { method: "POST", body: JSON.stringify({ faction }) }),
  guild: () => request<Record<string, any> | null>("/guild"),
  createGuild: (body: Record<string, unknown>) => request<Record<string, any>>("/guild", { method: "POST", body: JSON.stringify(body) }),
  joinGuild: (code: string) => request<Record<string, any>>("/guild/join", { method: "POST", body: JSON.stringify({ code }) }),
};
