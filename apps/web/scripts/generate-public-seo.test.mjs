import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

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

