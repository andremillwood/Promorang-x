// Only public, versioned assets belong in this cache. Auth and live data stay online.
// Refresh the changed native chrome manifest in the same-origin shell cache.
const CACHE_NAME = 'promorang-pwa-shell-v2026-12-26-origin-safe-chrome';
const STATIC_ASSETS = ['/offline.html', '/manifest.webmanifest', '/pwa-192-v2.png', '/pwa-512-v2.png', '/pwa-maskable-512-v2.png', '/pwa-apple-touch-icon-v2.png'];
// A cross-origin final response URL changes the base URL used by module imports.
// Never serve or retain redirected resources from a previous host-routing policy.
function isSameOriginResponse(response) {
  if (!response || !response.url || response.redirected || response.type === 'opaque') return false;
  try { return new URL(response.url).origin === self.location.origin; } catch { return false; }
}
async function fetchStatic(request) {
  try {
    const response = await fetch(request, { redirect: 'error' });
    if (isSameOriginResponse(response)) return response;
  } catch { /* A cached redirect may remain from the previous domain policy. */ }
  const response = await fetch(request, { redirect: 'error', cache: 'reload' });
  if (!isSameOriginResponse(response)) throw new Error('Unsafe static asset response');
  return response;
}
self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Precache only successful, non-redirected same-origin responses. Bypass an
    // old HTTP redirect during worker installation; do not alter account data.
    const resources = await Promise.all(STATIC_ASSETS.map(async (path) => {
      const url = new URL(path, self.location.origin).href;
      const response = await fetch(url, { redirect: 'error', cache: 'reload' });
      if (!response.ok || !isSameOriginResponse(response)) throw new Error('Unsafe PWA precache response');
      return [url, response];
    }));
    await Promise.all(resources.map(([url, response]) => cache.put(url, response)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith('promorang-pwa-shell-') && key !== CACHE_NAME).map((key) => caches.delete(key)),
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (event.request.mode === 'navigate') {
    // Never cache personalized HTML, auth callbacks, or stale app entry points.
    event.respondWith(fetch(event.request).catch(async () =>
      (await caches.open(CACHE_NAME).then(cache => cache.match('/offline.html')).then(response => isSameOriginResponse(response) && response.ok ? response : undefined).catch(() => undefined)) || new Response('Offline', { status: 503, headers: { 'Content-Type': 'text/plain' } }),
    ));
    return;
  }
  if (!STATIC_ASSETS.includes(url.pathname) && !url.pathname.startsWith('/assets/')) return;
  event.respondWith((async () => {
    let cache;
    try {
      cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(event.request);
      if (cached && cached.ok && isSameOriginResponse(cached)) return cached;
      if (cached) await cache.delete(event.request).catch(() => undefined);
    } catch { /* Storage can be unavailable even while the network is healthy. */ }
    try {
      const response = await fetchStatic(event.request);
      if (cache && response.ok) {
        try { await cache.put(event.request, response.clone()); } catch { /* A full cache must not break a successful fetch. */ }
      }
      return response;
    } catch { return Response.error(); }
  })());
});
self.addEventListener('push', (event) => {
  let data = { title: 'Promorang', body: '', data: {} };
  try { data = { ...data, ...event.data?.json() }; } catch { data.body = event.data?.text() || ''; }
  event.waitUntil(self.registration.showNotification(data.title, {
    body: data.body, icon: '/pwa-192-v2.png', badge: '/pwa-192-v2.png', data: data.data || {},
  }));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  let target = new URL('/today', self.location.origin);
  try {
    const requested = new URL(event.notification.data?.url || '/today', self.location.origin);
    if (requested.origin === self.location.origin) target = requested;
  } catch { /* Fall back to the app for malformed links. */ }
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
    const existing = windows.find((client) => client.url === target.href);
    if (existing) return existing.focus();
    return self.clients.openWindow(target.href);
  }));
});
