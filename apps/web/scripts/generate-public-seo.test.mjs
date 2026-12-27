import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

async function localDataModule(path, optional = false) {
  let source;
  try { source = await readFile(new URL(path, import.meta.url), "utf8"); }
  catch (error) { if (optional && error.code === "ENOENT") return null; throw error; }
  const js = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, verbatimModuleSyntax: true },
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
}
const escaped = value => String(value).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);


test("SEO generator projects current feed, paginates, filters, and owns metadata", async () => {
  const root = await mkdtemp(join(tmpdir(), "promorang-seo-"));
  const previous = process.cwd(), originalFetch = globalThis.fetch;
  const env = { ...process.env };
  try {
    process.chdir(root);
    await mkdir("dist");
    await writeFile("dist/index.html", '<!doctype html><html lang="en"><head><title>Old</title><meta data-rh="true" name="description" content="Old"><link rel="canonical" href="https://promorang.co/"><meta data-rh="true" property="og:title" content="Old"></head><body><div id="root"></div></body></html>');
    process.env.VITE_SUPABASE_URL = "https://database.example";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "fixture";
    process.env.PUBLIC_MOMENT_FEED_URL = "https://feed.example/events";
    const venues = Array.from({ length: 502 }, (_, n) => ({ id: "v"+n, slug: "venue-"+n, name: "Venue "+n, address: "Address "+n, city: "Kingston", city_slug: "kingston", country: "Jamaica", country_slug: "jamaica", images: [{ url: "https://example.com/photo.jpg" }] }));
    venues.push({ id: "legacy", slug: "ac-marriot-hotel-ff1b2ea5", name: "AC Marriot Hotel", address: "38 Lady Musgrave", city: "Kingston", country: "Jamaica" });
    venues.push({ id: "canonical", slug: "ac-marriott-hotel-3e96489d", name: "AC Marriott Hotel", address: "38 Lady Musgrave", city: "Kingston", country: "Jamaica" });
    venues.push({ id: "thin", slug: "thin", name: "Thin" });
    const feed = [
      { id:"weekly", title:"Weekly event", description:"Verified event", starts_at:"2030-12-25T02:00:00Z", ends_at:"2030-12-25T08:00:00Z", lifecycle:"upcoming", location:"Kingston venue", city:"Kingston", country:"Jamaica", image_url:"https://example.com/flyer.jpg", check_in_code:"NEVER_EXPOSE" },
      { id:"old", title:"Expired event", starts_at:"2026-01-01T00:00:00Z", lifecycle:"recently_ended", location:"Old venue" }
    ];
    const publicListing = { listing_id: "merchant_product:778f5c39-21de-4202-9d0f-e7aa08cae4df", name: "Local product", description: "Genuine offering", merchant_user_id: "m", is_active: true, visibility: "public" };
    const privateIds = [
      "merchant_product:778f5c39-21de-4202-9d0f-e7aa08cae4da",
      "merchant_product:778f5c39-21de-4202-9d0f-e7aa08cae4db",
      "merchant_product:778f5c39-21de-4202-9d0f-e7aa08cae4dc",
    ];
    const requests = [];
    globalThis.fetch = async (url) => {
      const u = new URL(url); requests.push(u);
      if (u.hostname === "feed.example") return Response.json({ data: { moments: feed } });
      const offset = Number(u.searchParams.get("offset")), limit = Number(u.searchParams.get("limit"));
      const table = u.pathname.split("/").pop();
      let rows = table === "view_public_venue_directory" ? venues : table === "view_public_commerce_directory" ? [
        { ...publicListing, listing_id: "fixture-product", name: "Demo product", description: "Demo listing" },
        publicListing,
        { ...publicListing, listing_id: privateIds[0], visibility: "moment_participants", description: "Restricted participation" },
        { ...publicListing, listing_id: privateIds[1], moment_exclusive: true },
        { ...publicListing, listing_id: privateIds[2], expires_at: "2020-01-01T00:00:00Z" },
        { ...publicListing, listing_id: "merchant_product:../escape" }
      ] : [];
      return Response.json(rows.slice(offset, offset+limit));
    };
    await import(pathToFileURL(join(previous, "scripts/generate-public-seo.mjs")).href + "?fixture=1");
    const file = path => readFile(join(root,"dist",path),"utf8");
    const sitemap = await file("sitemap.xml");
    assert.ok(sitemap.includes("/moments/weekly"));
    assert.ok(!sitemap.includes("/moments/old"));
    // The public test Moment is a standalone noindex document, never inventory.
    for (const prefix of ["", "/es", "/pt-br"]) assert.ok(!sitemap.includes(prefix + "/moments/demo-experience"));
    assert.ok(!sitemap.includes("/moment-demo.html"));
    const demo = await readFile(join(previous, "moment-demo.html"), "utf8");
    assert.ok(demo.includes('name="robots" content="noindex,nofollow,noarchive"'));
    assert.ok(demo.includes("connect-src 'none'"));
    assert.ok(!demo.includes("application/ld+json"));
    assert.ok(sitemap.includes("/venues/venue-501"));
    assert.ok(sitemap.includes("/for-merchants"));
    assert.ok(sitemap.includes("/hosting"));
    assert.ok(sitemap.includes("/help"));
    const listingPath = "/shop/" + encodeURIComponent(publicListing.listing_id);
    assert.ok(sitemap.includes(listingPath));
    for (const id of privateIds) assert.ok(!sitemap.includes(encodeURIComponent(id)));
    assert.ok(!sitemap.includes("escape"));
    assert.ok(requests.some(url => url.pathname.endsWith("/view_public_commerce_directory") && url.searchParams.get("visibility") === "eq.public"));
    const listing = await file("shop/" + publicListing.listing_id + "/index.html");
    assert.ok(listing.includes('rel="canonical" href="https://www.promorang.co' + listingPath + '"'));
    assert.ok(listing.includes("Genuine offering"));
    assert.ok((await file("shop/index.html")).includes(listingPath));
    assert.ok(!sitemap.includes("/shop/fixture-product"));
    assert.ok(!sitemap.includes("/proposals/"));
    assert.ok(!sitemap.includes("/venues/thin"));
    assert.ok(!sitemap.includes("/venues/ac-marriot-hotel-ff1b2ea5"));
    assert.ok(sitemap.includes("/venues/ac-marriott-hotel-3e96489d"));
    assert.ok(requests.some(url => url.searchParams.get("offset") === "500"));
    const event = await file("moments/weekly/index.html");
    assert.equal((event.match(/rel="canonical"/g)||[]).length,1);
    assert.equal((event.match(/name="description"/g)||[]).length,1);
    assert.ok(event.includes('data-rh="true" type="application/ld+json"'));
    const schema = JSON.parse(event.match(/<script data-rh="true" type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    assert.equal(schema.startDate, feed[0].starts_at);
    assert.equal(schema.endDate, feed[0].ends_at);
    assert.ok(!event.includes("NEVER_EXPOSE"));
    const venue = await file("venues/venue-501/index.html");
    assert.ok(venue.includes("Address 501"));
    assert.ok(venue.includes("https://example.com/photo.jpg"));
    const city = await file("locations/jamaica/kingston/index.html");
    assert.ok(city.includes("/venues/venue-501"));
    assert.ok(city.includes("/moments/weekly"));
    const thin = await file("venues/thin/index.html");
    assert.ok(thin.includes("noindex, follow"));
    const proposal = await file("proposals/arla-pro/index.html");
    assert.ok(proposal.includes("noindex, follow"));
    for (const path of ["/aftrhrs", "/campaigns/aftrhrs", "/moments/aftrhrs"]) {
      assert.ok(!sitemap.includes(path));
      const archive = await file(path.slice(1) + "/index.html");
      assert.ok(archive.includes("noindex, follow"));
      assert.ok(archive.includes('property="og:image" content="https://www.promorang.co/og/aftrhrs.jpg"'));
      assert.ok(archive.includes('property="og:image:width" content="941"'));
      assert.ok(archive.includes('property="og:image:height" content="1672"'));
      assert.ok(archive.includes('property="og:image:alt" content="AftrHrs at Sea Deck"'));
      const archivedSchema = JSON.parse(archive.match(/<script data-rh="true" type="application\/ld\+json">([^<]+)<\/script>/)[1]);
      assert.equal(archivedSchema["@type"], "Event");
      assert.equal(archivedSchema.eventStatus, "https://schema.org/EventCancelled");
      const canonicalPath = path === "/campaigns/aftrhrs" ? "/aftrhrs" : path;
      assert.equal(archivedSchema.url, "https://www.promorang.co" + canonicalPath);
      assert.ok(archive.includes('rel="canonical" href="https://www.promorang.co' + canonicalPath + '"'));
    }
    // Localized snapshots qualify only when explicit localized static
    // content is available. Their visible copy, canonical, OG and schema
    // must agree. All genuine source pages remain eligible in English.
    const readSchema = h => JSON.parse(h.match(/<script data-rh="true" type="application\/ld\+json">([^<]+)<\/script>/)[1]);
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
    assert.equal(locs.length, new Set(locs).size);
    for (const [prefix, lang, title, detail] of [
      ["es", "es-419", "Captación de clientes, reservas y prospectos", "Crea ofertas, gestiona reservas y promociona productos a clientes locales."],
      ["pt-br", "pt-BR", "Aquisição de clientes, reservas e contatos", "Crie ofertas, gerencie reservas e promova produtos para clientes locais."],
    ]) {
      const localized = await file(prefix + "/for-merchants/index.html");
      const canonical = "https://www.promorang.co/" + prefix + "/for-merchants";
      assert.ok(locs.includes(canonical));
      assert.ok(localized.includes('<html lang="' + lang + '"'));
      assert.ok(localized.includes('<h1>' + title + '</h1><p>' + detail + '</p>'));
      assert.ok(localized.includes('name="description" content="' + detail + '"'));
      assert.ok(localized.includes('rel="canonical" href="' + canonical + '"'));
      assert.ok(localized.includes('property="og:url" content="' + canonical + '"'));
      assert.deepEqual(readSchema(localized), {
        "@context": "https://schema.org", "@type": "WebPage", url: canonical,
        name: title, description: detail, inLanguage: lang,
      });
      const alternatives = [...localized.matchAll(/hreflang="([^"]+)"/g)].map(m => m[1]);
      assert.deepEqual(alternatives, ["en", "es-419", "pt-BR", "x-default"]);
      const home = await file(prefix + "/index.html");
      const graph = readSchema(home)["@graph"];
      const homePath = "https://www.promorang.co/" + prefix + "/";
      assert.equal(graph.find(x => x["@type"] === "WebPage")["@id"], homePath + "#webpage");
      assert.equal(graph.find(x => x["@type"] === "Organization")["@id"], "https://www.promorang.co/#organization");
      assert.equal(graph.find(x => x["@type"] === "WebSite")["@id"], "https://www.promorang.co/#website");
      // Untranslated events continue rendering and linking to their source
      // but are not advertised as translated content.
      const localizedEvent = await file(prefix + "/moments/weekly/index.html");
      assert.ok(localizedEvent.includes('<html lang="en"'));
      assert.ok(localizedEvent.includes("Verified event"));
      assert.ok(localizedEvent.includes('rel="canonical" href="https://www.promorang.co/moments/weekly"'));
      assert.ok(!localizedEvent.includes('hreflang='));
      assert.equal(readSchema(localizedEvent)["@id"], "https://www.promorang.co/moments/weekly#event");
      assert.ok(!locs.includes("https://www.promorang.co/" + prefix + "/moments/weekly"));
      const localizedVenue = await file(prefix + "/venues/venue-501/index.html");
      assert.ok(localizedVenue.includes("Address 501"));
      assert.ok(localizedVenue.includes('rel="canonical" href="https://www.promorang.co/venues/venue-501"'));
      assert.ok(!locs.includes("https://www.promorang.co/" + prefix + "/venues/venue-501"));
    }
    for (const prefix of ["es", "pt-br"]) {
      for (const path of ["/brands", "/contact", "/shop/category/products", "/shop/category/services"]) {
        const link = "https://www.promorang.co/" + prefix + path;
        assert.ok(locs.includes(link));
        assert.ok((await file(prefix + path + "/index.html")).includes('rel="canonical" href="' + link + '"'));
      }
      const help = await file(prefix + "/help/index.html");
      assert.ok(help.includes('rel="canonical" href="https://www.promorang.co/help"'));
      assert.ok(!help.includes("hreflang="));
      assert.ok(!locs.includes("https://www.promorang.co/" + prefix + "/help"));
      // No assertion of language equivalence for the mixed market narrative.
      const loc = await file(prefix + "/locations/jamaica/kingston/index.html");
      assert.ok(loc.includes('rel="canonical" href="https://www.promorang.co/locations/jamaica/kingston"'));
      assert.ok(!loc.includes("hreflang="));
    }
    assert.ok(locs.includes("https://www.promorang.co/moments/weekly"));
    assert.ok(locs.includes("https://www.promorang.co/venues/venue-501"));
    assert.ok(!event.includes("hreflang="));
    assert.ok(!sitemap.includes('href="https://www.promorang.co/es/moments/weekly"'));
    assert.ok(sitemap.includes('hreflang="es-419" href="https://www.promorang.co/es/for-merchants"/>'));
    assert.ok((await file("es/discover/venues/index.html")).includes("Venue 0 en Kingston, Jamaica"));
    assert.ok((await file("pt-br/discover/venues/index.html")).includes("Venue 0 em Kingston, Jamaica"));
    // Knowledge and marketing snapshots use the actual public source catalog.
    assert.equal(await file("sitemap-snapshot.xml"), sitemap);
    const knowledge = await localDataModule("../src/i18n/knowledge-copy.ts");
    const { getKnowledgeArticles } = await localDataModule("../src/i18n/knowledge-content.ts");
    const articles = getKnowledgeArticles("en");
    const kb = knowledge.knowledgeEn;
    const guideLocs = locs.filter(url => /^https:\/\/www\.promorang\.co\/guides\/[^/]+$/.test(url));
    assert.equal(guideLocs.length, articles.length);
    assert.equal(articles.length, 30);
    assert.equal(new Set(articles.map(article => article.id)).size, 30);
    const guides = await file("guides/index.html");
    const academy = await file("academy/index.html");
    const playbooks = await file("playbooks/index.html");
    for (const [path, snapshot, title, description] of [
      ["/guides", guides, kb["knowledge.heading"], kb["knowledge.description"]],
      ["/academy", academy, kb["knowledge.learnByRole"], kb["knowledge.academyDescription"]],
      ["/playbooks", playbooks, kb["knowledge.commercial"], kb["knowledge.playbookDescription"]],
    ]) {
      assert.ok(locs.includes("https://www.promorang.co" + path));
      assert.ok(snapshot.includes(`<h1>${escaped(title)}</h1>`));
      assert.ok(snapshot.includes(`name="description" content="${escaped(description)}"`));
      assert.ok(snapshot.includes(`rel="canonical" href="https://www.promorang.co${path}"`));
      assert.equal((snapshot.match(/<h1>/g) || []).length, 1);
      assert.ok(!snapshot.includes("hreflang="));
      assert.equal(readSchema(snapshot)["@type"], "WebPage");
    }
    assert.ok(academy.includes(escaped(kb["knowledge.intro"])));
    for (const role of new Set(articles.map(a => a.role))) {
      assert.ok(academy.includes(`<h2>${escaped(kb["knowledge.role." + role])}</h2>`));
    }
    for (const article of articles) {
      const path = "/guides/" + article.id;
      const articleHtml = await file(path.slice(1) + "/index.html");
      assert.ok(locs.includes("https://www.promorang.co" + path), article.id);
      assert.ok(guides.includes(`href="${path}"`), article.id);
      assert.ok(academy.includes(`href="${path}"`), article.id);
      assert.equal(playbooks.includes(`href="${path}"`), article.playbook, article.id);
      assert.ok(articleHtml.includes(`<h1>${escaped(article.title)}</h1>`), article.id);
      assert.ok(articleHtml.includes(`<title>${escaped(kb["knowledge.articleTitle"].replace("{{title}}", article.title))} | Promorang</title>`), article.id);
      assert.ok(articleHtml.includes(`name="description" content="${escaped(article.summary)}"`), article.id);
      assert.ok(articleHtml.includes(`<ol>${article.steps.map(step => "<li>" + escaped(step) + "</li>").join("")}</ol>`), article.id);
      assert.ok(!articleHtml.includes('href="/offers"') && !articleHtml.includes('href="/organizer/tickets"'), article.id);
      assert.ok(!articleHtml.includes("hreflang="), article.id);
      assert.equal(readSchema(articleHtml).url, "https://www.promorang.co" + path);
      assert.equal(readSchema(articleHtml).inLanguage, "en");
      for (const locale of ["es", "pt-br"]) {
        const alias = await file(locale + path + "/index.html");
        assert.ok(alias.includes('<html lang="en"'));
        assert.ok(alias.includes(`rel="canonical" href="https://www.promorang.co${path}"`));
        assert.ok(!alias.includes("hreflang="));
        assert.ok(!locs.includes("https://www.promorang.co/" + locale + path));
      }
    }
    assert.ok(!locs.some(loc => loc.includes("/guides/not-a-real-guide")));
    await assert.rejects(file("guides/not-a-real-guide/index.html"), { code: "ENOENT" });
    assert.ok(!locs.some(loc => /\/(es|pt-br)\/(guides|academy|playbooks)(?:\/|$)/.test(loc)));
    const marketingModule = await localDataModule("../src/i18n/public-participation-copy.ts", true);
    if (marketingModule) {
      const marketing = marketingModule.publicParticipationCopy.en;
      for (const [path, title, desc, heading, intro] of [
        ["/business/start", marketing.businessSeo, marketing.businessSeoDescription, marketing.businessTitle, marketing.businessDescription],
        ["/promopush/info", marketing.pushSeo, marketing.pushSeoDescription, marketing.pushTitle, marketing.pushDescription],
      ]) {
        assert.ok(locs.includes("https://www.promorang.co" + path));
        const snapshot = await file(path.slice(1) + "/index.html");
        assert.ok(snapshot.includes(`<title>${escaped(title)} | Promorang</title>`));
        assert.ok(snapshot.includes(`<h1>${escaped(heading)}</h1><p>${escaped(intro)}</p>`));
        assert.ok(snapshot.includes(`name="description" content="${escaped(desc)}"`));
        assert.ok(snapshot.includes(`rel="canonical" href="https://www.promorang.co${path}"`));
        assert.ok(!snapshot.includes("hreflang="));
        for (const locale of ["es", "pt-br"]) {
          const alias = await file(locale + path + "/index.html");
          assert.ok(alias.includes('<html lang="en"'));
          assert.ok(alias.includes(`rel="canonical" href="https://www.promorang.co${path}"`));
          assert.ok(!locs.includes("https://www.promorang.co/" + locale + path));
        }
      }
      assert.ok(guides.includes(escaped(marketing.guideIntro)));
      assert.ok(guides.includes(escaped(marketing.guidePublic)));
      assert.ok((await file("business/start/index.html")).includes(escaped(marketing.businessPlan)));
      assert.ok((await file("promopush/info/index.html")).includes(escaped(marketing.pushNote)));
    } else {
      assert.ok(!locs.includes("https://www.promorang.co/business/start"));
      assert.ok(!locs.includes("https://www.promorang.co/promopush/info"));
    }
    const robots = await readFile(new URL("../public/robots.txt", import.meta.url), "utf8");
    const llms = await readFile(new URL("../public/llms.txt", import.meta.url), "utf8");
    assert.ok(robots.includes("User-agent: *\nAllow: /"));
    assert.ok(robots.includes("Sitemap: https://www.promorang.co/sitemap.xml"));
    assert.ok(!robots.includes("Disallow:"));
    assert.ok(llms.includes("https://www.promorang.co/discover/venues"));
    assert.ok(llms.includes("https://www.promorang.co/guides"));
    assert.ok(!llms.includes("/explore/venues") && !llms.includes("/rewards") && !llms.includes("/dashboard") && !llms.includes("/api/sitemap.xml"));
    const spa = await file("spa.html");
    assert.ok(!spa.includes("data-public-seo-snapshot"));
    assert.ok(!spa.includes('rel="canonical"'));
  } finally {
    process.chdir(previous); globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in env)) delete process.env[key];
    Object.assign(process.env, env);
    await rm(root,{recursive:true,force:true});
  }
});


test("required canonical feed distinguishes a failed dependency from a legitimate empty feed", async () => {
  const root = await mkdtemp(join(tmpdir(), "promorang-seo-feed-gate-"));
  const previous = process.cwd(), originalFetch = globalThis.fetch;
  const env = { ...process.env };
  try {
    process.chdir(root);
    await mkdir("dist");
    await writeFile("dist/index.html", '<!doctype html><html lang="en"><head><title>Fixture</title></head><body><div id="root"></div></body></html>');
    await writeFile("dist/sitemap.xml", "previous verified sitemap");
    await writeFile("dist/sitemap-snapshot.xml", "previous immutable snapshot");
    process.env.VITE_SUPABASE_URL = "https://database.example";
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY = "fixture";
    process.env.PUBLIC_MOMENT_FEED_URL = "https://feed.example/events";
    process.env.PUBLIC_SEO_REQUIRE_MOMENT_FEED = "true";
    const moduleUrl = pathToFileURL(join(previous, "scripts/generate-public-seo.mjs")).href;
    globalThis.fetch = async url => new URL(url).hostname === "feed.example"
      ? new Response("unavailable", {status: 503})
      : Response.json([]);
    await assert.rejects(import(moduleUrl + "?fixture=failed-feed"), /HTTP 503/);
    assert.equal(await readFile("dist/sitemap.xml", "utf8"), "previous verified sitemap");
    assert.equal(await readFile("dist/sitemap-snapshot.xml", "utf8"), "previous immutable snapshot");
    globalThis.fetch = async url => new URL(url).hostname === "feed.example"
      ? Response.json({ data: { moments: null } })
      : Response.json([]);
    await assert.rejects(import(moduleUrl + "?fixture=invalid-feed"), /Invalid canonical event-feed response/);
    assert.equal(await readFile("dist/sitemap.xml", "utf8"), "previous verified sitemap");
    assert.equal(await readFile("dist/sitemap-snapshot.xml", "utf8"), "previous immutable snapshot");
    globalThis.fetch = async url => new URL(url).hostname === "feed.example"
      ? Response.json({ data: { moments: [] } })
      : Response.json([]);
    await import(moduleUrl + "?fixture=valid-empty-feed");
    assert.match(await readFile("dist/sitemap.xml", "utf8"), /<urlset/);
    assert.equal(await readFile("dist/sitemap.xml", "utf8"), await readFile("dist/sitemap-snapshot.xml", "utf8"));
  } finally {
    process.chdir(previous); globalThis.fetch = originalFetch;
    for (const key of Object.keys(process.env)) if (!(key in env)) delete process.env[key];
    Object.assign(process.env, env);
    await rm(root, {recursive:true,force:true});
  }
});
