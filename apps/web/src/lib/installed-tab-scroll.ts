import { localeFromPath, stripLocalePrefix } from "@/i18n/locale-routing";

export type TabScrollScope = "guest" | "participant";
const key = "promorang.pwa.tab-scroll.v1";
const markerKey = "promorang.pwa.tab-scroll-next.v1";
const maxOffset = 100_000;
const offsetTTL = 30 * 60_000;
const transitionTTL = 30_000;

type Slot = "home" | "today" | "discover" | "perks" | "shop";
const slots = new Set<Slot>(["home", "today", "discover", "perks", "shop"]);
type Coordinate = { y: number; at: number };
type Store = Record<string, Coordinate>;
type Marker = { scope: TabScrollScope; slot: string; at: number };
const safeY = (y: unknown): y is number => typeof y === "number" && Number.isFinite(y) && y >= 0 && y <= maxOffset;

// Store only known browse slots, never a URL, query value, object ID, draft,
// profile, balance, ticket or other page content. Exact query intent matters.
export function installedBrowseSlot(url: URL, leavingLaunch = false): string | null {
  if (url.hash) return null;
  const path = stripLocalePrefix(url.pathname);
  let slot: Slot | null = null;
  if (!url.search) {
    slot = path === "/" ? "home" : path === "/today" ? "today" : path === "/discover" ? "discover" : path === "/shop" ? "shop" : null;
  } else if (path === "/discover" && url.search === "?tab=perks") slot = "perks";
  else if (leavingLaunch && path === "/today" && url.search === "?source=pwa") slot = "today";
  return slot ? `${localeFromPath(url.pathname) || "en"}:${slot}` : null;
}

function validStorageKey(value: string) {
  const parts = value.split(":");
  return parts.length === 3 && ["guest","participant"].includes(parts[0]) &&
    ["en","es-419","pt-BR"].includes(parts[1]) && slots.has(parts[2] as Slot);
}
function safeStore(storage: Storage, now: number): Store {
  try {
    const raw = JSON.parse(storage.getItem(key) || "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
    return Object.fromEntries(Object.entries(raw).filter(([k,v]) => {
      const record = v as Coordinate | null;
      return validStorageKey(k) && record && safeY(record.y) && Number.isFinite(record.at)
        && record.at <= now && now - record.at <= offsetTTL;
    })) as Store;
  } catch { return {}; }
}
export function clearInstalledTabScroll(storage: Storage) {
  try { storage.removeItem(key); storage.removeItem(markerKey); } catch { /* Storage is optional. */ }
}

export function rememberInstalledTabTransition(storage: Storage, current: URL, target: URL, scope: TabScrollScope, y: number, now = Date.now()) {
  try {
    storage.removeItem(markerKey);
    if (current.origin !== target.origin || localeFromPath(current.pathname) !== localeFromPath(target.pathname)) return;
    const from = installedBrowseSlot(current, true), to = installedBrowseSlot(target);
    const store = safeStore(storage, now);
    if (from && safeY(y)) store[`${scope}:${from}`] = { y: Math.round(y), at: now };
    storage.setItem(key, JSON.stringify(store));
    // Only a deliberate, approved document navigation can create a one-use
    // restore marker. A cold launch or direct deep link never restores.
    if (to && from !== to) storage.setItem(markerKey, JSON.stringify({ scope, slot: to, at: now }));
  } catch { /* Never interfere with document navigation. */ }
}
export function takeInstalledTabRestore(storage: Storage, current: URL, scope: TabScrollScope, now = Date.now()): number | null {
  try {
    const raw = storage.getItem(markerKey);
    storage.removeItem(markerKey);
    if (!raw) return null;
    const marker = JSON.parse(raw) as Marker;
    const slot = installedBrowseSlot(current);
    if (!slot || !marker || marker.scope !== scope || marker.slot !== slot ||
      !Number.isFinite(marker.at) || marker.at > now || now - marker.at > transitionTTL) return null;
    return safeStore(storage, now)[`${scope}:${slot}`]?.y ?? null;
  } catch { return null; }
}

export function restoreInstalledTabPosition(y: number) {
  if (!safeY(y) || y === 0) return () => {};
  let frame = 0, stopped = false;
  let lastHeight = -1, stableSince = performance.now();
  const start = performance.now();
  const events = ["pointerdown", "touchstart", "wheel", "keydown"] as const;
  const cancel = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    events.forEach(event => window.removeEventListener(event, cancel, true));
  };
  const attempt = () => {
    if (stopped) return;
    // A lazy feed may be short until its data/imagery arrives. Restore once
    // only when the full position exists, never chase or clamp a new feed.
    const available = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const now = performance.now();
    if (available !== lastHeight) { lastHeight = available; stableSince = now; }
    if (available >= y && now - stableSince >= 250 && document.fonts?.status !== "loading") {
      const root = document.documentElement;
      const before = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({ top: y, left: 0, behavior: "auto" });
      root.style.scrollBehavior = before;
      cancel();
    } else if (now - start < 3000) frame = requestAnimationFrame(attempt);
    else cancel();
  };
  events.forEach(event => window.addEventListener(event, cancel, { capture: true, passive: true }));
  frame = requestAnimationFrame(attempt);
  return cancel;
}
