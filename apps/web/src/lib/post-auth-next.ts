import { inferStakeholderRoleFromPath } from "@promorang/shared";

export const POST_AUTH_NEXT_KEY = "promorang_post_auth_next";

const COMMERCIAL_PREFIXES = [
  "/business",
  "/merchant/acquisition",
  "/dashboard/products/add",
  "/promopush",
  "/propose",
  "/create",
  "/hosting",
  "/for-creators",
  "/for-merchants",
  "/for-brands",
  "/for-communities",
  "/for-agencies",
  "/for-enterprise",
  "/organizer",
  "/offers",
  "/dashboard/proposals",
];

export type PostAuthRole =
  | "participant"
  | "creator"
  | "host"
  | "brand"
  | "merchant"
  | "agency"
  | "promoter"
  | "marketing"
  | "admin"
  | null
  | undefined;

export function sanitizePostAuthNext(next?: string | null): string | null {
  if (!next) return null;
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || /[\\\u0000-\u001f]/.test(trimmed)) return null;
  if (trimmed.startsWith("/auth") || trimmed.startsWith("/post-login") || /^\/onboarding(?:[?#]|$)/.test(trimmed)) return null;
  return trimmed;
}

// Accessing a storage getter can itself throw in restricted browsers.
const stores = ["sessionStorage", "localStorage"] as const;

function readNext(key: typeof stores[number]) {
  try {
    return sanitizePostAuthNext(window[key].getItem(POST_AUTH_NEXT_KEY));
  } catch {
    return null;
  }
}

export function persistPostAuthNext(next?: string | null) {
  if (typeof window === "undefined") return;
  const safe = sanitizePostAuthNext(next);
  if (!safe) return;
  for (const key of stores) {
    try {
      window[key].setItem(POST_AUTH_NEXT_KEY, safe);
    } catch {
      // Try the other store even if this one is disabled or full.
    }
  }
}

export function peekPostAuthNext(): string | null {
  if (typeof window === "undefined") return null;
  return readNext("sessionStorage") || readNext("localStorage");
}

export function consumePostAuthNext(expected = peekPostAuthNext()): string | null {
  const stored = sanitizePostAuthNext(expected);
  if (!stored) return null;
  for (const key of stores) {
    // A different invitation may have been opened in another tab.
    if (readNext(key) !== stored) continue;
    try {
      window[key].removeItem(POST_AUTH_NEXT_KEY);
    } catch {
      // A storage policy change should not interrupt navigation.
    }
  }
  return stored;
}

export function isCommercialNext(next?: string | null): boolean {
  const path = sanitizePostAuthNext(next)?.split("?")[0] || "";
  return COMMERCIAL_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export function roleFromNext(next?: string | null): Exclude<PostAuthRole, null | undefined> | null {
  const value = sanitizePostAuthNext(next);
  if (!value) return null;
  const [route, query] = value.split("?");
  if (route === "/merchant/acquisition") {
    const kind = new URLSearchParams(query).get("kind") || "";
    return ["paid","ticket","gate","rsvp"].includes(kind) ? "host" : "merchant";
  }
  if (route === "/dashboard/products/add") return "merchant";
  if (route === "/promopush/creator") return "creator";
  if (route === "/promopush/promoter") return "promoter";
  const inferred = inferStakeholderRoleFromPath(value);
  if (inferred && inferred !== "admin" && inferred !== "promoter" && inferred !== "marketing") {
    return inferred;
  }
  const params = new URLSearchParams(value.split("?")[1] || "");
  const requested = params.get("role") || params.get("audience");
  if (requested === "promoter" || (route === "/my-requests" && new URLSearchParams(query).get("setup") === "promoter")) return "promoter";
  if (requested === "creator" || requested === "host" || requested === "brand" || requested === "merchant" || requested === "agency") {
    return requested;
  }
  const path = value.split("?")[0];
  if (params.get("from") === "sponsor") return "brand";
  if (path.startsWith("/for-creators")) return "creator";
  if (path.startsWith("/for-merchants")) return "merchant";
  if (path.startsWith("/for-brands")) return "brand";
  if (path.startsWith("/for-agencies")) return "agency";
  if (path.startsWith("/propose") || path.startsWith("/hosting") || path.startsWith("/for-communities")) return "host";
  return null;
}

export function defaultPostAuthPath(role: PostAuthRole): string {
  if (role === "admin") return "/admin?tab=command";
  if (role === "promoter") return "/promopush/promoter";
  if (role === "marketing") return "/promopush";
  if (role === "host" || role === "brand" || role === "merchant" || role === "creator" || role === "agency") {
    return "/dashboard?view=studio";
  }
  return "/home";
}

export function resolvePostAuthPath({
  requestedNext,
  role,
  onboardingCompleted = true,
}: {
  requestedNext?: string | null;
  role: PostAuthRole;
  onboardingCompleted?: boolean;
}): string {
  const next = sanitizePostAuthNext(requestedNext);
  if (next) return next;
  if (!onboardingCompleted) return role === "brand" ? "/onboarding/brand" : "/onboarding";
  return defaultPostAuthPath(role);
}

export function authPathForReturn(returnTo: string, extras?: Record<string, string>) {
  const params = new URLSearchParams(extras);
  params.set("next", returnTo);
  if (!params.get("role")) {
    const inferred = roleFromNext(returnTo);
    if (inferred) params.set("role", inferred);
  }
  return `/auth?${params.toString()}`;
}

