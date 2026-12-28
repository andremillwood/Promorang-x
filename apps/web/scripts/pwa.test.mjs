import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
function networkResponse(url, text = 'network', options = {}) {
  const response = new Response(text, { status: options.status || 200 });
  Object.defineProperties(response, { url: { value: url }, redirected: { value: !!options.redirected }, type: { value: options.type || 'basic' } });
  response.clone = () => networkResponse(url, text, options);
  return response;
}
function worker(fetchHandler = async (request) => networkResponse(typeof request === 'string' ? request : request.url)) {
  const handlers = {}, entries = new Map(), deleted = [], deletedEntries = [], requests = [], windows = [], opened = [];
  const cacheKey = key => new URL(typeof key === 'string' ? key : key.url, 'https://promorang.co').href;
  const cache = { match: async key => entries.get(cacheKey(key)), put: async (key, value) => entries.set(cacheKey(key), value), delete: async key => { deletedEntries.push(cacheKey(key)); return entries.delete(cacheKey(key)); } };
  const caches = { open: async () => cache, keys: async () => ['unrelated-cache', 'promorang-pwa-shell-v2026-10-11-icons', 'promorang-pwa-shell-v2026-12-26-origin-safe', 'promorang-pwa-shell-v2026-12-26-origin-safe-chrome', 'promorang-pwa-shell-v2026-12-27-explicit-recovery'], delete: async key => deleted.push(key) };
  const fetch = async (request, options) => { requests.push({ url: cacheKey(request), options }); return fetchHandler(request, options); };
  vm.runInNewContext(source, { URL, Response, caches, fetch, self: { location: { origin: 'https://promorang.co' }, addEventListener: (name, cb) => handlers[name] = cb, skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => windows, openWindow: async url => opened.push(url) } } });
  const run = async name => { let done; handlers[name]({ waitUntil: p => done = p }); await done; };
  const request = (path, mode = 'navigate') => { let response; handlers.fetch({ request: { url: new URL(path, 'https://promorang.co').href, method: 'GET', mode }, respondWith: p => response = p }); return response; };
  return { handlers, entries, deleted, deletedEntries, requests, windows, opened, run, request, cache };
}
test('offline deep links receive the precached recovery page, not missing HTML', async () => {
  let offline = false;
  const w = worker(async request => { if (offline) throw new Error('offline'); const url = typeof request === 'string' ? request : request.url; return networkResponse(url, new URL(url).pathname); });
  await w.run('install'); offline = true;
  assert.equal(await (await w.request('/es/card?access=private')).text(), '/offline.html');
  assert.equal((await w.request('/assets/missing.js', 'cors')).type, 'error');
});
test('only this app’s old caches are removed', async () => {
  const w = worker(); await w.run('activate'); assert.deepEqual(w.deleted, ['promorang-pwa-shell-v2026-10-11-icons', 'promorang-pwa-shell-v2026-12-26-origin-safe', 'promorang-pwa-shell-v2026-12-26-origin-safe-chrome']);
});
test('live data and authenticated HTML never enter the static cache', async () => {
  const w = worker(); assert.equal(w.request('/api/me'), undefined); assert.equal(w.request('https://other.test/assets/a.js', 'cors'), undefined); assert.equal(w.request('/private-data', 'cors'), undefined);
  await w.request('/auth/callback?code=private'); assert.equal(w.entries.size, 0);
});
test('notification links focus an existing absolute URL and reject external destinations', async () => {
  const w = worker(); let focused = false, done;
  w.windows.push({ url: 'https://promorang.co/card', focus: () => { focused = true; } });
  const click = async url => { w.handlers.notificationclick({ notification: { close() {}, data: { url } }, waitUntil: p => done = p }); await done; };
  await click('/card'); assert.equal(focused, true); assert.equal(w.opened.length, 0);
  await click('https://other.test/'); assert.equal(w.opened[0], 'https://promorang.co/today');
});
test('manifest has stable identity, app launch, scope and real icons', () => {
  const manifest = JSON.parse(fs.readFileSync(new URL('../public/manifest.webmanifest', import.meta.url)));
  assert.equal(manifest.id, '/'); assert.equal(manifest.scope, '/'); assert.equal(manifest.start_url, '/today?source=pwa');
  for (const icon of manifest.icons) assert.ok(fs.existsSync(new URL('../public' + icon.src, import.meta.url)));
  assert.ok(manifest.icons.some(icon => icon.purpose === 'maskable'));
});
test('offline copy follows URL locale ahead of saved language, including blocked storage', () => {
  const html = fs.readFileSync(new URL('../public/offline.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const [path, saved, expected] of [['/es/card', 'pt-BR', 'es-419'], ['/today', 'pt-BR', 'pt-BR'], ['/pt/card', null, 'pt-BR']]) {
    const elements = Object.fromEntries(['title', 'detail', 'retry'].map(key => [key, { textContent: '', addEventListener() {} }]));
    const document = { cookie: '', documentElement: {}, getElementById: id => elements[id] };
    vm.runInNewContext(script, { document, localStorage: { getItem: () => { if (!saved) throw new Error('blocked'); return saved; } }, navigator: { language: 'en' }, location: { pathname: path }, window: { addEventListener() {} } });
    assert.equal(document.documentElement.lang, expected); assert.ok(elements.title.textContent);
  }
});

test('a cache quota failure does not discard a successful asset response', async () => {
  const w = worker(); w.cache.put = async () => { throw new Error('quota'); };
  assert.equal(await (await w.request('/assets/app.js', 'cors')).text(), 'network');
});


test('both production aliases preserve same-origin application resources and canonical SEO', () => {
  for (const configPath of ['../../../vercel.json', '../vercel.json']) {
    const config = JSON.parse(fs.readFileSync(new URL(configPath, import.meta.url), 'utf8'));
    assert.equal(config.redirects.some(rule => rule.has?.some(condition => condition.type === 'host' && condition.value === 'promorang.co')), false);
    assert.deepEqual(config.redirects, [
      { source: '/venues/ac-marriot-hotel-ff1b2ea5', destination: '/venues/ac-marriott-hotel-3e96489d', permanent: true },
      { source: '/es/venues/ac-marriot-hotel-ff1b2ea5', destination: '/es/venues/ac-marriott-hotel-3e96489d', permanent: true },
      { source: '/pt-br/venues/ac-marriot-hotel-ff1b2ea5', destination: '/pt-br/venues/ac-marriott-hotel-3e96489d', permanent: true },
    ]);
    assert.ok(config.rewrites.some(rule => rule.source === '/api/backend/:path*' && rule.destination === 'https://api.promorang.co/api/:path*'));
    const spaRule = config.rewrites.find(rule => rule.destination === '/spa.html');
    assert.ok(spaRule);
    const spaPattern = new RegExp('^' + spaRule.source + '$');
    for (const route of ['/assets/app.js', '/sw.js', '/manifest.webmanifest', '/api/backend/experience/card']) assert.equal(spaPattern.test(route), false, route);
    assert.equal(spaPattern.test('/discover'), true);
    assert.equal(spaPattern.test('/today'), true);
    assert.ok(config.headers.some(rule => rule.source === '/sw.js' && rule.headers.some(header => header.key === 'Service-Worker-Allowed' && header.value === '/')));
  }
  const seo = fs.readFileSync(new URL('../src/components/SEO.tsx', import.meta.url), 'utf8');
  const robots = fs.readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.match(seo, /const SITE = ["']https:\/\/www\.promorang\.co["']/);
  assert.match(robots, /Sitemap:\s*https:\/\/www\.promorang\.co\/sitemap\.xml/);
  const manifest = JSON.parse(fs.readFileSync(new URL('../public/manifest.webmanifest', import.meta.url)));
  assert.equal(manifest.start_url, '/today?source=pwa');
  assert.equal(manifest.scope, '/');
});


test('evicts old cross-origin and redirected cached modules before serving a safe fresh response', async () => {
  const w = worker();
  for (const unsafe of [networkResponse('https://www.promorang.co/assets/app.js'), networkResponse('https://promorang.co/assets/app.js', 'redirected', { redirected: true })]) {
    w.entries.set('https://promorang.co/assets/app.js', unsafe);
    const result = await w.request('/assets/app.js', 'cors');
    assert.equal(result.url, 'https://promorang.co/assets/app.js');
    assert.equal(await result.text(), 'network');
    assert.equal(w.entries.get('https://promorang.co/assets/app.js').url, 'https://promorang.co/assets/app.js');
  }
  assert.deepEqual(w.deletedEntries, ['https://promorang.co/assets/app.js', 'https://promorang.co/assets/app.js']);
});
test('retries a cached HTTP redirect once with reload and never persists an unsafe response', async () => {
  let calls = 0;
  const w = worker(async request => ++calls === 1 ? networkResponse('https://www.promorang.co/assets/app.js', 'wrong origin') : networkResponse(request.url));
  assert.equal(await (await w.request('/assets/app.js', 'cors')).text(), 'network');
  assert.equal(w.requests.length, 2);
  assert.equal(w.requests[0].options.redirect, 'error');
  assert.equal(w.requests[1].options.redirect, 'error');
  assert.equal(w.requests[1].options.cache, 'reload');
  const unsafe = worker(async () => networkResponse('https://www.promorang.co/assets/app.js'));
  assert.equal((await unsafe.request('/assets/app.js', 'cors')).type, 'error');
  assert.equal(unsafe.entries.size, 0);
});
test('install uses same-origin fresh precache and rejects a redirected precache before activation', async () => {
  const w = worker(); await w.run('install');
  assert.equal(w.entries.size, 6);
  assert.ok(w.requests.every(r => r.options.redirect === 'error' && r.options.cache === 'reload'));
  const unsafe = worker(async request => networkResponse(request, 'redirected', { redirected: true }));
  await assert.rejects(unsafe.run('install'), /Unsafe PWA precache response/);
  assert.equal(unsafe.entries.size, 0);
});
test('offline recovery never serves a cross-origin offline document', async () => {
  const w = worker(async () => { throw new Error('offline'); });
  w.entries.set('https://promorang.co/offline.html', networkResponse('https://www.promorang.co/offline.html', 'wrong origin'));
  assert.equal((await w.request('/today')).status, 503);
});

test("installed chrome and the native startup background share an opaque neutral surface", () => {
  const html = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
  const manifest = JSON.parse(fs.readFileSync(new URL("../public/manifest.webmanifest", import.meta.url)));
  assert.match(html, /name="viewport" content="[^"]*viewport-fit=cover/);
  assert.match(html, /name="apple-mobile-web-app-status-bar-style" content="black"/);
  assert.equal(manifest.theme_color, "#0a0a09");
  assert.equal(manifest.background_color, "#0a0a09");
  assert.equal((html.match(/name="theme-color" content="#0a0a09"/g) || []).length, 2);
  assert.equal(manifest.start_url, "/today?source=pwa");
});

test('offline document uses connectivity hint and requires explicit retry; no automatic reload', () => {
  const html = fs.readFileSync(new URL('../public/offline.html', import.meta.url), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const events = {}, clicks = {}; let reloads = 0;
  const elements = Object.fromEntries(['title','detail','retry'].map(key => [key,{textContent:'',disabled:false,addEventListener(name,fn){clicks[key+name]=fn;}}]));
  const navigator = {language:'en',onLine:false};
  vm.runInNewContext(script, {
    document:{cookie:'',documentElement:{},getElementById:id=>elements[id]},
    localStorage:{getItem:()=>''},navigator,
    location:{pathname:'/today',reload:()=>reloads++},
    window:{addEventListener:(name,fn)=>events[name]=fn}
  });
  assert.equal(elements.title.textContent,'You’re offline');
  assert.equal(elements.retry.disabled,true);
  clicks.retryclick(); assert.equal(reloads,0);
  navigator.onLine=true; events.online();
  assert.equal(elements.title.textContent,'Couldn’t connect');
  assert.equal(elements.retry.disabled,false);assert.equal(reloads,0);
  clicks.retryclick(); assert.equal(reloads,1);
  navigator.onLine=false;events.offline();clicks.retryclick();assert.equal(reloads,1);
});
