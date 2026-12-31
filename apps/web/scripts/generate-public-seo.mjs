import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import ts from "typescript";
import { seoTranslatedMetadata, seoEquivalentLocales, seoDocumentLocale } from "../src/lib/seo-locale-policy.mjs";

// Match Vite's production precedence so local verification can use pulled
// deployment credentials without checking them into source control.
for (const filename of [".env.production.local", ".env.local", ".env.production", ".env"]) {
  try {
    const source = await readFile(join(process.cwd(), filename), "utf8");
    for (const line of source.split(/\r?\n/)) {
      const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (match && process.env[match[1]] === undefined) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  } catch { /* Environment files are optional in Vercel builds. */ }
}

// Production URLs are independent of the request host (including Vercel previews).
const site = "https://www.promorang.co";

// The web catalog is the source of published guides. Node 20 cannot import
// TypeScript, so transpile only these trusted, repository-owned data modules
// (their imports are type-only). Do not scrape prose from rendered HTML or
// maintain a second hand-authored article list.
async function loadSourceCatalog(relativePath, optional = false) {
  let source;
  try { source = await readFile(new URL(relativePath, import.meta.url), "utf8"); }
  catch (error) { if (optional && error.code === "ENOENT") return null; throw error; }
  const { outputText, diagnostics } = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true },
    reportDiagnostics: true,
  });
  if (diagnostics?.some(diagnostic => diagnostic.category === ts.DiagnosticCategory.Error)) {
    throw Error(`[public-seo] Invalid source catalog: ${relativePath}`);
  }
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}
const [{ getKnowledgeArticles }, { knowledgeEn, knowledgeEs, knowledgePtBR }, marketingCatalog] = await Promise.all([
  loadSourceCatalog("../src/i18n/knowledge-content.ts"),
  loadSourceCatalog("../src/i18n/knowledge-copy.ts"),
  // The V8 marketing catalog arrives with the separate UI candidate. Do
  // not make legacy claim-heavy marketing copy indexable before it exists.
  loadSourceCatalog("../src/i18n/public-participation-copy.ts", true),
]);
const marketing = marketingCatalog?.publicParticipationCopy?.en;
if (marketingCatalog && !marketing) throw Error("[public-seo] Missing public participation marketing copy");
const supabaseUrl = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "").replace(/\/$/, "");
const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
const feedUrl = process.env.PUBLIC_MOMENT_FEED_URL || "https://api.promorang.co/api/moments/feed";
const dist = join(process.cwd(), "dist");
const shell = await readFile(join(dist, "index.html"), "utf8");
const escapeHtml = (value = "") => String(value ?? "").replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const slugify = (value = "") => String(value || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const absolute = (url) => {
  if (typeof url !== "string" || !url.trim()) return null;
  try { const result = new URL(url, site); return ["https:", "http:"].includes(result.protocol) ? result.href : null; } catch { return null; }
};
const imageOf = (images) => {
  const first = Array.isArray(images) ? images[0] : null;
  return absolute(typeof first === "string" ? first : first?.url);
};
const cleanText = value => typeof value === "string" ? value.trim() : "";
const safeSegment = value => typeof value === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(value);
const venueAlias = "ac-marriot-hotel-ff1b2ea5";
const canonicalVenue = "ac-marriott-hotel-3e96489d";
const canonicalVenuePath = venue => "/venues/" + ((venue.slug || venue.id) === venueAlias ? canonicalVenue : (venue.slug || venue.id));
const locales = {
  en: { prefix: "", hreflang: "en", view: "View on Promorang" },
  es: { prefix: "/es", hreflang: "es-419", view: "Ver en Promorang" },
  pt: { prefix: "/pt-br", hreflang: "pt-BR", view: "Ver na Promorang" },
};
const localizedPath = (path, locale) => `${locales[locale].prefix}${path === "/" ? "/" : path}`;



const staticCopy = {
  "/": ["Events, local businesses and offers", "Discover local events, places, products, experiences and offers on Promorang."],
  "/locations": ["All destinations on Promorang", "Browse publicly listed Moments, places and communities by country or city."],
  "/discover": ["Discover local events, places and offers", "Explore local events, businesses, experiences and offers near you."],
  "/discover/moments": ["Upcoming events and experiences", "Find upcoming events and real-world experiences on Promorang."],
  "/discover/venues": ["Discover local places and venues", "Explore places, businesses and the events happening at them."],
  "/discover/content": ["Discover local stories", "Explore creator stories connected to real events and places."],
  "/scenes": ["Find local communities and shared interests", "Find people, places and events that match your interests."],
  "/brands": ["Brand directory", "Discover brands and their public campaigns and events."],
  "/creators": ["Creator directory", "Explore creators and their participation in local events and experiences."],
  "/merchants": ["Merchant directory", "Discover local businesses and their public offerings."],
  "/for-communities": ["Community events and engagement", "Organize experiences and connect your community with relevant opportunities."],
  "/for-brands": ["Brand activations, product sampling and sponsorships", "Plan brand campaigns around customer actions, product trials, visits and recorded outcomes."],
  "/for-creators": ["Creator opportunities and participation campaigns", "Find opportunities to share experiences and track attributed customer actions."],
  "/for-merchants": ["Customer acquisition, bookings and leads for merchants", "Create offers, acquire leads, manage bookings and promote products to local customers."],
  "/for-agencies": ["Campaign tools for agencies", "Plan and coordinate participation campaigns for clients."],
  "/for-enterprise": ["Multi-location customer activation for enterprise", "Manage campaigns, team roles and recorded outcomes across locations."],
  "/for-causes": ["Community engagement for causes and non-profits", "Build participation around causes, communities and real-world activity."],
  "/hosting": ["Event ticketing, RSVPs and guest management", "Create events, set access terms and manage reservations, complimentary access and check-in."],
  "/solutions": ["Customer acquisition and activation solutions for businesses", "Explore merchant, event, creator and brand tools for customer participation."],
  "/pricing": ["Promorang business pricing", "Explore commercial routes and programme pricing based on the outcome you need."],
  "/shop": ["Shop local products, services and experiences", "Browse products, services and experiences from local merchants. Check each listing for pricing and booking details."],
  "/shop/category/products": ["Shop local products", "Browse products from local merchants and check each listing for pricing and availability."],
  "/shop/category/services": ["Book local services", "Explore merchant services and check each listing for booking details."],
  "/help": ["Help, FAQs and how to use Promorang", "Learn how to discover events, use PromoCard, claim offers and manage business participation."],
  "/what-is-promorang": ["What is Promorang?", "Learn how Promorang connects people with events, local businesses, offers and participation."],
  "/how-it-works": ["How Promorang works", "Learn how to discover, participate, claim offers and manage recorded activity on Promorang."],
  "/contact": ["Contact Promorang", "Contact Promorang about business, campaigns, support and participation."],
  "/campaigns/arla-whip-and-cook": ["Arla Pro Whip & Cook at PriceSmart Jamaica", "Explore the Arla Pro Whip & Cook campaign at PriceSmart Jamaica."],
};
// A localized route is not proof that the static document is translated.
// Keep all public paths for navigation/hydration, but only advertise locales
// whose generator has explicit reviewed copy. Do not translate source events,
// venue names, or merchant descriptions by inference.
const availableLocales = page => Object.keys(locales).filter(locale =>
  seoEquivalentLocales(page.path).includes(locales[locale].hreflang)
);
const snapshotLocale = (page, locale) => availableLocales(page).includes(locale) ? locale : "en";
const localizedLinks = {
  es: {
    "Explore Jamaica": "Explorar Jamaica",
    "Events and places in Kingston": "Eventos y lugares en Kingston",
    "Upcoming events": "Próximos eventos",
    "Shop local": "Comprar local",
    "Customer acquisition for merchants": "Captación de clientes para comercios",
    "Event organizer tools": "Herramientas para organizadores de eventos",
    "Brand campaigns": "Campañas de marcas",
  },
  pt: {
    "Explore Jamaica": "Explorar a Jamaica",
    "Events and places in Kingston": "Eventos e locais em Kingston",
    "Upcoming events": "Próximos eventos",
    "Shop local": "Comprar localmente",
    "Customer acquisition for merchants": "Aquisição de clientes para comerciantes",
    "Event organizer tools": "Ferramentas para organizadores de eventos",
    "Brand campaigns": "Campanhas de marcas",
  },
};
const pages = new Map();
const pageUrl = path => `${site}${path}`;
function add(page) {
  if (!page.path.startsWith("/") || page.path.includes("..") || !cleanText(page.title)) return;
  pages.set(page.path, page);
}
function webSchema(path, title, description, type = "WebPage") {
  return { "@context": "https://schema.org", "@type": type, url: pageUrl(path), name: title, description };
}
for (const [path, [title, description]] of Object.entries(staticCopy)) {
  add({ path, title, description, type: path === "/" ? "WebSite" : "WebPage",
    schema: path === "/" ? { "@context": "https://schema.org", "@graph": [
      { "@type": "WebSite", "@id": site + "/#website", name: "Promorang", url: site + "/" },
      { "@type": "Organization", "@id": site + "/#organization", name: "Promorang", url: site + "/", logo: site + "/promorang-favicon-v2.png" },
    ] } : webSchema(path, title, description, path.startsWith("/discover") || path === "/shop" ? "CollectionPage" : "WebPage"),
    links: path === "/" ? [
      { path: "/locations/jamaica", title: "Explore Jamaica" }, { path: "/locations/jamaica/kingston", title: "Events and places in Kingston" },
      { path: "/discover/moments", title: "Upcoming events" }, { path: "/shop", title: "Shop local" }, { path: "/for-merchants", title: "Customer acquisition for merchants" },
      { path: "/hosting", title: "Event organizer tools" }, { path: "/for-brands", title: "Brand campaigns" },
    ] : [],
  });
}
// Index only actual known public guide IDs. Missing/invalid or duplicate
// catalog entries are a build error rather than a fabricated snapshot.
const articles = getKnowledgeArticles("en");
const guideIds = new Set();
if (!Array.isArray(articles) || !articles.length) throw Error("[public-seo] Knowledge catalog is empty");
for (const article of articles) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.id) || guideIds.has(article.id)
    || !cleanText(article.title) || !cleanText(article.summary)
    || !cleanText(knowledgeEn[`knowledge.role.${article.role}`])
    || !Array.isArray(article.steps) || !article.steps.length || !article.steps.every(step => cleanText(step))
    || !cleanText(article.action) || typeof article.playbook !== "boolean") {
    throw Error("[public-seo] Invalid or duplicate Knowledge guide");
  }
  guideIds.add(article.id);
}
const k = key => {
  const text = cleanText(knowledgeEn[`knowledge.${key}`]);
  if (!text) throw Error(`[public-seo] Missing Knowledge copy: ${key}`);
  return text;
};
const guidePath = article => `/guides/${article.id}`;
const guideLink = article => ({ path: guidePath(article), title: article.title, description: article.summary });
const knowledgeLabels = key => ({
  es: knowledgeEs[`knowledge.${key}`],
  pt: knowledgePtBR[`knowledge.${key}`],
});
const knowledgeNav = [
  { path: "/help", title: k("faq") }, { path: "/guides", title: k("allGuides") },
  { path: "/academy", title: k("academy") }, { path: "/playbooks", title: k("playbooks") },
  { path: "/contact", title: k("support") },
];
const roles = [...new Set(articles.map(article => article.role))];
const collect = (path, seoTitle, heading, description, visibleDescription, sections) => ({
  path, title: seoTitle, heading, description, visibleDescription,
  sourceOnly: true, type: "WebPage", links: knowledgeNav.filter(link => link.path !== path),
  sections,
  schema: webSchema(path, seoTitle, description),
});
const guideSections = [{ title: k("practical"), items: articles.map(guideLink) }];
if (marketing) {
  if (![marketing.guideIntroTitle, marketing.guideIntro, marketing.guidePublic, marketing.guideSuggested].every(cleanText)
    || !Array.isArray(marketing.guideLinks) || !marketing.guideLinks.length
    || !marketing.guideLinks.every(id => guideIds.has(id))) throw Error("[public-seo] Invalid public learning catalog");
  guideSections.unshift(
    { title: marketing.guideIntroTitle, paragraphs: [marketing.guideIntro, marketing.guidePublic] },
    { title: marketing.guideSuggested, items: marketing.guideLinks.map(id => guideLink(articles.find(article => article.id === id))) },
  );
}
add(collect("/guides", k("centre"), k("heading"), k("description"), k("libraryDescription"), guideSections));
add(collect("/academy", k("articleTitle").replace("{{title}}", k("learnByRole")), k("learnByRole"),
  k("academyDescription"), k("academyDescription"),
  [{ title: k("learnByRole"), paragraphs: [k("intro")] },
    ...roles.map(role => ({ title: k(`role.${role}`), items: articles.filter(article => article.role === role).map(guideLink) }))]));
const playbooks = articles.filter(article => article.playbook);
add(collect("/playbooks", k("articleTitle").replace("{{title}}", k("commercial")), k("commercial"),
  k("playbookDescription"), k("playbookDescription"),
  [{ title: k("commercial"), items: playbooks.map(guideLink) }]));

// Only public action links belong in the crawlable snapshot; authenticated
// studio/workspace destinations remain available after hydration if appropriate.
const publicGuideActionPaths = new Set([
  "/discover/rewards", "/discover/moments", "/for-creators", "/for-merchants", "/for-brands",
  "/for-communities", "/for-agencies", "/business/start", "/promopush/info", "/organizer", "/hosts", "/pricing", "/contact",
]);
for (const article of articles) {
  const path = guidePath(article), seoTitle = k("articleTitle").replace("{{title}}", article.title);
  const related = articles.filter(other => other.role === article.role && other.id !== article.id).map(guideLink);
  const action = publicGuideActionPaths.has(article.href) ? [{ path: article.href, title: article.action }] : [];
  add({ path, title: seoTitle, heading: article.title, description: article.summary, sourceOnly: true, type: "WebPage",
    links: knowledgeNav.filter(link => link.path !== path),
    sections: [
      { title: k("getStarted"), ordered: article.steps, items: action },
      ...(related.length ? [{ title: k("related"), items: related }] : []),
    ],
    schema: webSchema(path, seoTitle, article.summary),
  });
}
// Connect indexed knowledge to existing genuine public entry pages.
pages.get("/").links.push({ path: "/guides", title: k("centre"), linkTitles: knowledgeLabels("centre") });
pages.get("/help").links.push(...knowledgeNav.filter(link => link.path !== "/help"));
pages.get("/for-merchants").links.push({ path: "/guides", title: k("allGuides"), linkTitles: knowledgeLabels("allGuides") }, { path: "/playbooks", title: k("playbooks"), linkTitles: knowledgeLabels("playbooks") });
pages.get("/hosting").links.push({ path: "/guides", title: k("allGuides"), linkTitles: knowledgeLabels("allGuides") });

// Actual V8 public marketing content only, not duplicate or aspirational
// claims. Existing UI catalog is authoritative for titles, summary and body.
if (marketing) {
  const required = ["businessSeo", "businessSeoDescription", "businessTitle", "businessDescription", "businessPlan",
    "pushSeo", "pushSeoDescription", "pushTitle", "pushDescription", "pushContext", "pushContextCopy",
    "pushWays", "pushHow", "pushNoteTitle", "pushNote"];
  if (!required.every(key => cleanText(marketing[key]))
    || ![marketing.pushRoutes, marketing.pushSteps].every(items => Array.isArray(items) && items.length
      && items.every(item => cleanText(item.title) && cleanText(item.copy)))) throw Error("[public-seo] Incomplete V8 marketing catalog");
  add({ path: "/business/start", title: marketing.businessSeo, heading: marketing.businessTitle,
    description: marketing.businessSeoDescription, visibleDescription: marketing.businessDescription, sourceOnly: true, type: "WebPage",
    schema: webSchema("/business/start", marketing.businessSeo, marketing.businessSeoDescription),
    sections: [{ title: marketing.businessKicker, paragraphs: [marketing.businessPlan], items: [
      { path: "/solutions", title: marketing.businessSolutions },
      { path: "/promopush/info", title: marketing.businessPromoPush },
      { path: "/guides", title: k("allGuides") },
    ] }],
  });
  add({ path: "/promopush/info", title: marketing.pushSeo, heading: marketing.pushTitle,
    description: marketing.pushSeoDescription, visibleDescription: marketing.pushDescription, sourceOnly: true, type: "WebPage",
    schema: webSchema("/promopush/info", marketing.pushSeo, marketing.pushSeoDescription),
    links: [{ path: "/business/start", title: marketing.pushPrimary }, { path: "/guides", title: marketing.pushGuides }],
    sections: [
      { title: marketing.pushContext, paragraphs: [marketing.pushContextCopy] },
      { title: marketing.pushWays, paragraphs: marketing.pushRoutes.map(item => `${item.title}: ${item.copy}`) },
      { title: marketing.pushHow, ordered: marketing.pushSteps.map(item => `${item.title}: ${item.copy}`) },
      { title: marketing.pushNoteTitle, paragraphs: [marketing.pushNote] },
    ],
  });
  pages.get("/solutions").links.push({ path: "/business/start", title: marketing.businessSeo }, { path: "/promopush/info", title: marketing.pushSeo });
}

// Retain the archived share preview and cancelled-event schema without indexing closed participation.
const AFTRHRS_OG = "/og/aftrhrs.jpg";
const aftrHrsShare = {
  title: "AftrHrs — Past event",
  description: "AftrHrs is no longer running. New RSVPs and pass claims are closed.",
  image: AFTRHRS_OG,
  imageAlt: "AftrHrs at Sea Deck",
  imageType: "image/jpeg",
  imageWidth: 941,
  imageHeight: 1672,
  type: "Event",
  location: "Sea Deck, Orchid Village, 20 Barbican Road, Kingston",
};
const aftrHrsSchema = (path) => ({
  "@context": "https://schema.org",
  "@type": "Event",
  name: "AftrHrs at Sea Deck",
  description: aftrHrsShare.description,
  image: [absolute(AFTRHRS_OG)],
  startDate: "2026-09-11T22:00:00-05:00",
  eventStatus: "https://schema.org/EventCancelled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: {
    "@type": "Place",
    name: "Sea Deck",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Orchid Village, 20 Barbican Road",
      addressLocality: "Kingston",
      addressCountry: "JM",
    },
  },
  url: `${site}${path}`,
  organizer: { "@type": "Organization", name: "PROMORANG", url: site },
});
const aftrHrsPages = [
  { path: "/aftrhrs", ...aftrHrsShare, schema: aftrHrsSchema("/aftrhrs") },
  { path: "/campaigns/aftrhrs", ...aftrHrsShare, canonicalPath: "/aftrhrs", schema: aftrHrsSchema("/aftrhrs") },
  { path: "/moments/aftrhrs", ...aftrHrsShare, schema: aftrHrsSchema("/moments/aftrhrs") },
];

for (const page of aftrHrsPages) {
  add({ ...page, noindex: true, links: [{ path: "/discover/moments", title: "Browse current events" }] });
}
add({ path: "/proposals/arla-pro", title: "PROMORANG × ARLA PRO — Commercial Proposal", description: "Commercial proposal for consumer discovery and sampling.", noindex: true, schema: webSchema("/proposals/arla-pro", "Commercial proposal", "Commercial proposal") });

async function rows(table, query) {
  if (!supabaseUrl || !supabaseKey) throw Error("Public database configuration unavailable");
  const all = [];
  const batch = 500;
  for (let offset = 0; ; offset += batch) {
    const response = await fetch(`${supabaseUrl}/rest/v1/${table}?${query}&limit=${batch}&offset=${offset}`, {
      headers: { apikey: supabaseKey, Authorization: `Bearer ${supabaseKey}` }, signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error(`${table}: HTTP ${response.status}`);
    const result = await response.json();
    if (!Array.isArray(result)) throw Error(`${table}: invalid list response`);
    all.push(...result);
    if (result.length < batch) break;
  }
  return all;
}
async function recover(label, fn) {
  try { return await fn(); } catch (error) { console.warn(`[public-seo] ${label} unavailable: ${error.message}`); return []; }
}
async function activeMoments() {
  const response = await fetch(feedUrl, { signal: AbortSignal.timeout(20000), headers: { Accept: "application/json" } });
  if (!response.ok) throw Error(`HTTP ${response.status}`);
  const payload = await response.json();
  if (!Array.isArray(payload?.data?.moments)) throw Error("Invalid canonical event-feed response");
  // Do not use old recurrence anchors from the directory view or copy sensitive fields.
  return payload.data.moments.filter(m => ["live", "starting_soon", "upcoming"].includes(m.lifecycle));
}

const [moments, scenes, discoveries, venues, commerce] = await Promise.all([
  // Set this only on a release with a verified production feed. CI/offline
  // builds retain the existing optional feed behavior; an unavailable feed
  // is different from a legitimate empty response.
  process.env.PUBLIC_SEO_REQUIRE_MOMENT_FEED === "true" ? activeMoments() : recover("current event feed", activeMoments),
  recover("scenes", () => rows("scenes", "select=*&visibility=eq.public&status=eq.active&order=updated_at.desc,id.asc")),
  recover("discoveries", () => rows("discoveries", "select=*&verification_status=eq.approved&order=updated_at.desc,id.asc")),
  recover("venues", () => rows("view_public_venue_directory", "select=*&order=name.asc,id.asc")),
  recover("commerce", () => rows("view_public_commerce_directory", "select=*&is_active=eq.true&visibility=eq.public&order=listing_id.asc"))
]);
const locationSets = new Map();
function includeInLocation(item, page, label) {
  if (!item.country) return;
  const c = item.country_slug || slugify(item.country);
  const ci = item.city_slug || slugify(item.city);
  if (!safeSegment(c)) return;
  for (const [path, name] of [[`/locations/${c}`, item.country], ...(safeSegment(ci) ? [[`/locations/${c}/${ci}`, `${item.city || ci}, ${item.country}`]] : [])]) {
    if (!locationSets.has(path)) locationSets.set(path, { name, groups: new Map() });
    const groups = locationSets.get(path).groups;
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push({ path: page.path, title: page.title });
  }
}
function eventSchema(moment, path) {
  const url = pageUrl(path);
  const address = cleanText(moment.location) || cleanText(moment.venue_name);
  if (!moment.starts_at || !Number.isFinite(Date.parse(moment.starts_at)) || !address || (moment.schedule_precision && moment.schedule_precision !== "exact") || (moment.moment_mode && moment.moment_mode !== "physical")) return webSchema(path, moment.title, moment.description || "");
  const image = absolute(moment.image_url || moment.banner_image_url);
  return { "@context": "https://schema.org", "@type": "Event", "@id": url + "#event", url, name: moment.title,
    ...(moment.description ? { description: moment.description } : {}), ...(image ? { image: [image] } : {}),
    startDate: moment.starts_at,
    ...(moment.ends_at && Date.parse(moment.ends_at) > Date.parse(moment.starts_at) ? { endDate: moment.ends_at } : {}),
    eventStatus: "https://schema.org/EventScheduled", eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
    location: { "@type": "Place", name: moment.venue_name || address, address: { "@type": "PostalAddress", streetAddress: address, ...(moment.city ? { addressLocality: moment.city } : {}), ...(moment.country ? { addressCountry: moment.country } : {}) } },
  };
}
for (const rawMoment of moments) {
  const matchedVenue = venues.find(v => v.id === rawMoment.venue_id || (rawMoment.venue_slug && v.slug === rawMoment.venue_slug));
  const moment = { ...rawMoment, city: rawMoment.city || matchedVenue?.city, city_slug: rawMoment.city_slug || matchedVenue?.city_slug, country: rawMoment.country || matchedVenue?.country, country_slug: rawMoment.country_slug || matchedVenue?.country_slug };
  const key = moment.slug || moment.id;
  if (!safeSegment(key) || !cleanText(moment.title)) continue;
  const path = `/moments/${key}`;
  const page = { path, title: moment.title, description: moment.description || "View event details and access on Promorang.", image: moment.image_url || moment.banner_image_url, location: [moment.venue_name || moment.location, moment.city, moment.country].filter(Boolean).join(", "), date: moment.starts_at, endDate: moment.ends_at, type: "Event", schema: eventSchema(moment, path),
    links: [{path:"/discover/moments", title:"Browse upcoming events"}, ...(safeSegment(moment.venue_slug) ? [{ path: canonicalVenuePath({slug:moment.venue_slug}), title: moment.venue_name || "View the venue" }] : [])] };
  add(page); includeInLocation(moment, page, "Upcoming events");
}
for (const scene of scenes) {
  if (!safeSegment(scene.slug) || !cleanText(scene.title)) continue;
  const path = `/scenes/${scene.slug}`;
  const page = { path, title: scene.title, description: scene.description, image: scene.image_url, location: [scene.city, scene.country].filter(Boolean).join(", "), schema: webSchema(path, scene.title, scene.description || "", "CollectionPage") };
  add(page); includeInLocation(scene, page, "Communities");
}
for (const discovery of discoveries) {
  if (!safeSegment(discovery.slug) || !cleanText(discovery.title)) continue;
  const path = `/discoveries/${discovery.slug}`;
  const page = { path, title: discovery.title, description: discovery.description, image: discovery.cover_image, location: [discovery.location_address, discovery.city, discovery.country].filter(Boolean).join(", "), schema: webSchema(path, discovery.title, discovery.description || "") };
  add(page); includeInLocation(discovery, page, "Discoveries");
}
const duplicateCandidates = new Map();
for (const venue of venues) {
  const key = venue.slug || venue.id;
  if (!safeSegment(key) || !cleanText(venue.name) || key === venueAlias) continue;
  const address = cleanText(venue.address) || cleanText(venue.location);
  const location = [venue.city, venue.country].filter(Boolean).join(", ");
  const path = canonicalVenuePath(venue);
  // An address plus a location makes a factual listing useful even without offers.
  // Empty placeholders and generic name-only entities must not be advertised for indexing.
  const indexable = Boolean(address && venue.country && (venue.city || venue.description));
  const title = `${venue.name}${location ? " in " + location : ""}`;
  const description = cleanText(venue.description) || `${venue.name}${venue.venue_type ? " (" + venue.venue_type + ")" : ""}${location ? " in " + location : ""}.${address ? " Address: " + address + "." : ""} Explore its public activity and related places on Promorang.`;
  const image = imageOf(venue.images);
  const cityPath = venue.country && (venue.country_slug || slugify(venue.country)) ? `/locations/${venue.country_slug || slugify(venue.country)}${venue.city ? "/" + (venue.city_slug || slugify(venue.city)) : ""}` : "/discover/venues";
  const venueMoments = moments.filter(m => m.venue_id === venue.id && safeSegment(m.slug || m.id)).slice(0, 12).map(m => ({ path: "/moments/" + (m.slug || m.id), title: m.title }));
  const page = { path, title, description, image, linkTitles: { es: `${venue.name}${location ? " en " + location : ""}`, pt: `${venue.name}${location ? " em " + location : ""}` }, location: [address, location].filter(Boolean).join(", "), noindex: !indexable,
    schema: { "@context": "https://schema.org", "@type": "Place", url: pageUrl(path), name: venue.name, ...(venue.description ? { description: venue.description } : {}), ...(image ? { image } : {}), address: { "@type": "PostalAddress", ...(address ? { streetAddress: address } : {}), ...(venue.city ? { addressLocality: venue.city } : {}), ...(venue.country ? { addressCountry: venue.country } : {}) } },
    links: [{ path: cityPath, title: location ? "Explore " + location : "Discover local places" }, ...venueMoments, ...(venue.listing_status === "unclaimed" ? [{ path: "/for-merchants", title: "Claim or manage your business" }] : [])] };
  add(page);
  if (indexable) includeInLocation(venue, page, "Places");
  if (address && venue.name) {
    const candidateKey = slugify(venue.name) + "|" + slugify(address) + "|" + slugify(venue.country);
    const matches = duplicateCandidates.get(candidateKey) || [];
    matches.push(path); duplicateCandidates.set(candidateKey, matches);
  }
}
function isSampleListing(listing) {
  const searchable = [listing.listing_id, listing.source_id, listing.name, listing.description, listing.merchant_name, listing.merchant_slug, listing.venue_name, listing.linked_moment_title, listing.sku].filter(Boolean).join(" ").toLowerCase();
  return /(^|[\s_./@-])(demo|sample|example|mock|test|preview|starter pack|creator hoodie|content template|strategy session|ultimate creator)([\s_./@-]|$)/i.test(searchable) ||
    searchable.includes("creator starter pack") ||
    searchable.includes("premium content templates") ||
    searchable.includes("promorang logo t-shirt") ||
    searchable.includes("creator hoodie") ||
    searchable.includes("content strategy session") ||
    searchable.includes("ultimate creator bundle");
}
// The view emits namespaced UUIDs (e.g. merchant_product:<uuid>).
// Keep URL encoding consistent with Marketplace, but emit the decoded static path.
const safeCommerceId = key => safeSegment(key) || (typeof key === "string" &&
  /^merchant_product:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(key));
// Only real public commerce listings; never index demo or restricted inventory.
for (const listing of commerce) {
  const key = listing.listing_id;
  if (!safeCommerceId(key) || !cleanText(listing.name) || !cleanText(listing.description) || isSampleListing(listing)) continue;
  if (listing.is_active !== true || listing.visibility !== "public" || listing.moment_exclusive === true) continue;
  if (listing.expires_at && !(Date.parse(listing.expires_at) > Date.now())) continue;
  // Require a real merchant identity; the live detail component applies the stricter provenance check.
  if (!listing.merchant_user_id) continue;
  const path = `/shop/${encodeURIComponent(key)}`;
  const title = `${listing.name}${listing.merchant_name ? " — " + listing.merchant_name : ""}`;
  add({ path, outputPath: `/shop/${key}`, title, description: listing.description, image: listing.image_url, schema: webSchema(path, title, listing.description), links: [{ path: "/shop", title: "Browse more products and services" }] });
}
for (const [path, group] of locationSets) {
  const links = [...group.groups.values()].flat();
  if (links.length < 3) continue; // Do not publish doorway pages with no meaningful inventory.
  const title = `Events, places & things to do in ${group.name}`;
  const description = `Find events, explore local places and discover experiences and communities in ${group.name}.`;
  add({ path, title, description, location: group.name, sections: [...group.groups].map(([title, items]) => ({ title, items })), schema: {
    ...webSchema(path, title, description, "CollectionPage"),
    mainEntity: { "@type": "ItemList", numberOfItems: links.length, itemListElement: links.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: item.title, url: pageUrl(item.path) })) }
  } });
}
// Directory snapshot discovers only location pages with catalog-backed inventory.
pages.get("/locations").links = [...locationSets].filter(([path]) => pages.has(path) && !pages.get(path).noindex).map(([path, group]) => ({path, title:group.name}));
// Connect collections to the actual public inventory; no hidden or keyword-stuffed links.
for (const [path, type] of [["/discover/moments", "/moments/"], ["/discover/venues", "/venues/"], ["/scenes", "/scenes/"], ["/shop", "/shop/"]]) {
  const page = pages.get(path);
  const items = [...pages.values()].filter(p => p.path.startsWith(type) && !p.noindex && p.path !== path).slice(0, 100);
  page.links = items.map(p => ({ path: p.path, title: p.title, linkTitles: p.linkTitles }));
  if (path === '/discover/venues') page.links.unshift(...[...locationSets].filter(([path]) => pages.has(path)).slice(0, 70).map(([path, group])=>({path, title: group.name})));
}
const cleanShell = shell.replace(/<title>[\s\S]*?<\/title>/gi, "").replace(/\s*<meta\b[^>]*(?:name="(?:description|robots|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/gi, "").replace(/\s*<link\b[^>]*rel="(?:canonical|alternate)"[^>]*>/gi, "").replace(/<script\b[^>]*type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>/gi, "");
// Fallback SPA must not inherit the home page's canonical or structured data.
await writeFile(join(dist, "spa.html"), shell.replace(/\s*<link\b[^>]*rel="canonical"[^>]*>/gi, "").replace(/\s*<meta\b[^>]*property="og:url"[^>]*>/gi, ""));
function alternateLinks(page, tag = "link") {
  const supported = availableLocales(page);
  if (supported.length < 2) return "";
  const path = page.path;
  return supported.map(locale => {
    const entry = locales[locale];
    return `<${tag} rel="alternate" hreflang="${entry.hreflang}" href="${escapeHtml(site + entry.prefix + path)}"${tag === "link" ? ' data-rh="true">' : '/>'}`;
  }).join("") +
    `<${tag} rel="alternate" hreflang="x-default" href="${escapeHtml(site + path)}"${tag === "link" ? ' data-rh="true">' : '/>'}`;
}
function snapshotSchema(page, language, canonical, title, description) {
  // Page identity follows the canonical document. Organization and WebSite
  // identifiers are shared entities, not language-specific pages.
  const schema = structuredClone(page.schema);
  const lang = locales[language].hreflang;
  if (Array.isArray(schema["@graph"])) {
    schema["@graph"].push({
      "@type": "WebPage", "@id": canonical + "#webpage", url: canonical,
      name: title, description, inLanguage: lang,
      isPartOf: { "@id": site + "/#website" },
    });
    return schema;
  }
  schema.url = canonical;
  if (schema["@id"] && typeof schema["@id"] === "string") {
    const oldId = new URL(schema["@id"], site);
    if (oldId.origin === site) schema["@id"] = canonical + oldId.hash;
  }
  schema.inLanguage = lang;
  if (language !== "en") {
    schema.name = title;
    schema.description = description;
  }
  return schema;
}
function inject(page, locale) {
  const language = snapshotLocale(page, locale);
  const localized = seoTranslatedMetadata(page.path, locales[language].hreflang);
  const pageTitle = localized?.[0] || page.title;
  const seoDescription = localized?.[1] || page.description || "";
  const visibleDescription = localized?.[1] || page.visibleDescription || seoDescription;
  const heading = localized?.[0] || page.heading || pageTitle;
  const description = seoDescription.slice(0, 200);
  const canonicalLanguage = seoDocumentLocale(page.canonicalPath || page.path, locales[locale].hreflang);
  const canonicalLocale = Object.keys(locales).find(key => locales[key].hreflang === canonicalLanguage) || "en";
  const canonical = site + localizedPath(page.canonicalPath || page.path, canonicalLocale);
  const image = absolute(page.image) || site + "/og-image.png";
  const rel = (name, value, attr = "name") => `<meta data-rh="true" ${attr}="${name}" content="${escapeHtml(value)}">`;
  const meta = [
    `<title>${escapeHtml(pageTitle)} | Promorang</title>`,
    rel("description", description),
    rel("robots", page.noindex ? "noindex, follow" : "index, follow, max-image-preview:large"),
    `<link data-rh="true" rel="canonical" href="${escapeHtml(canonical)}">`,
    !page.noindex && language === locale && (!page.canonicalPath || page.canonicalPath === page.path) ? alternateLinks(page) : "",
    rel("og:type", page.type === "Event" ? "article" : "website", "property"),
    rel("og:site_name", "Promorang", "property"), rel("og:url", canonical, "property"), rel("og:title", pageTitle, "property"), rel("og:description", description, "property"), rel("og:image", image, "property"), rel("og:image:alt", page.imageAlt || pageTitle, "property"),
    page.imageType ? rel("og:image:type", page.imageType, "property") : "",
    page.imageWidth ? rel("og:image:width", page.imageWidth, "property") : "",
    page.imageHeight ? rel("og:image:height", page.imageHeight, "property") : "",
    rel("twitter:site", "@promorang"), rel("twitter:card", "summary_large_image"), rel("twitter:title", pageTitle), rel("twitter:description", description), rel("twitter:image", image), rel("twitter:image:alt", page.imageAlt || pageTitle),
    `<script data-rh="true" type="application/ld+json">${JSON.stringify(snapshotSchema(page, language, canonical, pageTitle, seoDescription)).replace(/</g, "\\u003c")}</script>`,
  ].join("\n");
  const renderLinks = items => items?.length ? `<ul>${items.map(item => `<li><a href="${escapeHtml(localizedPath(item.path, page.sourceOnly ? language : locale))}">${escapeHtml(item.linkTitles?.[language] || localizedLinks[language]?.[item.title] || item.title)}</a>${item.description ? `<p>${escapeHtml(item.description)}</p>` : ""}</li>`).join("")}</ul>` : "";
  const visible = `<main data-public-seo-snapshot><article><h1>${escapeHtml(heading)}</h1><p>${escapeHtml(visibleDescription)}</p>${page.location ? `<p>${escapeHtml(page.location)}</p>` : ""}${page.date ? `<p><time datetime="${escapeHtml(page.date)}">${escapeHtml(page.date)}</time></p>` : ""}${renderLinks(page.links)}${(page.sections || []).map(section => `<section><h2>${escapeHtml(section.title)}</h2>${(section.paragraphs || []).map(text => `<p>${escapeHtml(text)}</p>`).join("")}${section.ordered?.length ? `<ol>${section.ordered.map(step => `<li>${escapeHtml(step)}</li>`).join("")}</ol>` : ""}${renderLinks(section.items)}</section>`).join("")}</article></main>`;
  return cleanShell.replace(/<html lang="[^"]+"/, `<html lang="${locales[language].hreflang}"`).replace("</head>", meta + "\n</head>").replace('<div id="root"></div>', `<div id="root">${visible}</div>`);
}
async function emit(page, locale) {
  const path = localizedPath(page.outputPath || page.path, locale);
  const destination = join(dist, path.replace(/^\//, ""), "index.html");
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, inject(page, locale));
}
// Bound filesystem writes for large inventories.
const jobs = [...pages.values()].flatMap(page => Object.keys(locales).map(locale => [page, locale]));
for (let i = 0; i < jobs.length; i += 50) await Promise.all(jobs.slice(i, i + 50).map(([page, locale]) => emit(page, locale)));
const indexable = [...pages.values()].filter(page => !page.noindex && (!page.canonicalPath || page.canonicalPath === page.path));
const urls = indexable.flatMap(page => availableLocales(page).map(locale => `<url><loc>${escapeHtml(site + locales[locale].prefix + page.path)}</loc>${alternateLinks(page, "xhtml:link")}</url>`));
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + urls.join("\n") + "\n</urlset>\n";
// Immutable per-deployment fallback for a later separately reviewed runtime
// overlay. No route points to a runtime generator yet; both files contain the
// exact same successfully generated canonical sitemap.
await writeFile(join(dist, "sitemap-snapshot.xml"), xml);
await writeFile(join(dist, "sitemap.xml"), xml);
console.log(`[public-seo] ${jobs.length} snapshots; ${urls.length} eligible sitemap URLs; ${moments.length} current events; ${venues.length} venue records; ${[...duplicateCandidates.values()].filter(v => v.length > 1).length} possible exact duplicate venue groups (review required).`);

