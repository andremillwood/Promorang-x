const { chromium } = require("playwright");
// Local fixtures only. Use Vite without configured credentials.
const heights = {
  320: 720,
  375: 812,
  390: 844,
  430: 932,
  768: 1024,
  1024: 768,
  1366: 768,
  1440: 900,
  1920: 1080,
};
const stage = process.argv[2];
if (!["before", "after", "light", "matrix"].includes(stage))
  throw Error("Choose before, after, light or matrix");
const operations = process.env.REVIEW_OPERATIONS === "1";
const graph = process.env.REVIEW_GRAPH === "1" ? require("./journeys.cjs") : null;
const host = process.env.REVIEW_HOST === "1";
const guestRoute = "host/moments/11111111-1111-4111-8111-111111111111/guests";
const browse = process.env.REVIEW_BROWSE === "1";
const tasks = process.env.REVIEW_TASKS === "1";
const media = process.env.REVIEW_MEDIA === "1";
const culture = media || tasks || process.env.REVIEW_CULTURE === "1";
const cycle = ["music", "discover/content", "content-drops", ...(media ? [] : ["pulse"])];
const people = tasks || process.env.REVIEW_PEOPLE === "1";
const memberId = "22222222-2222-4222-8222-222222222222";
const access = process.env.REVIEW_ACCESS === "1";
const review = browse ? ["discover?tab=moments","discover/moments","scenes"] : tasks ? ["crews","pulse","profile","today"] : access ? ["card","vault"] : people ? ["scenes", "crews", "profile"] : culture ? cycle : host ? ["organizer/events", "organizer/check-ins", guestRoute] : graph ? Object.keys(graph.edges) : process.env.REVIEW_ROUTES?.split(",");
const origin = "http://127.0.0.1:" + (process.env.REVIEW_PORT || "5287");
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw Error("Invalid review port");
const routes = review || (operations
  ? ["merchant/scan", "organizer/tickets", "organizer/check-ins", "discover", "auth?mode=signup&next=%2Fmoments%2Fkingston-live"]
  : ["today", "discover", "moments/kingston-live", "auth", "card"]);
const moment = {
  id: "11111111-1111-4111-8111-111111111111",
  title: "Kingston Live · Review",
  slug: "kingston-live",
  starts_at: "2027-04-10T23:00:00Z",
  venue_name: "Kingston",
  category: "Music",
  city: "Kingston",
  country: "JM",
  image_url: "/src/assets/moment-concert.jpg",
  status: "published",
  description: "An evening of live music.",
};
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  for (const width of process.argv.slice(3).map(Number)) {
    await Promise.all(
      routes.map(
        async (route, i) => {
          const p = await browser.newPage({
            viewport: { width, height: heights[width] },
            serviceWorkers: "block",
          });
          let n = 0;
          p.on("pageerror", (e) => {
            process.exitCode = 1;
            console.error(route, e.message.slice(0, 100));
          });
          await p.addInitScript(
            ([member, processTheme, locale]) => {
              localStorage.theme = processTheme;
              localStorage["promorang:locale"] = locale;
              if (member)
                localStorage["sb-unavailable-auth-token"] = JSON.stringify({
                  access_token: "local-review",
                  refresh_token: "local",
                  expires_at: 2000000000,
                  token_type: "bearer",
                  user: {
                    id: "22222222-2222-4222-8222-222222222222",
                    email: "review@example.test",
                    user_metadata: { full_name: "Review Member" },
                    app_metadata: {},
                  },
                });
            },
            [
              review ? true : operations ? i !== 4 : i === 0 || i === 4,
              stage === "light" ? "light" : "dark",
              process.env.REVIEW_LOCALE || "en",
            ],
          );
          await p.route("**/*", (r) => {
            const u = new URL(r.request().url()),
              path = u.pathname;
            n++;
            if (u.origin === origin && r.request().resourceType() === "script") return r.continue();
            if (people && path.endsWith("/rpc/music_library"))
              return r.fulfill({json:{week:"2027-04-05", lists:[], songs:[]}});
            if ((people || browse) && path === "/rest/v1/scenes")
              return r.fulfill({json:[{...moment,visibility:"public",status:"active",title:"Kingston After Dark",slug:"kingston-after-dark"}]});
            if (people && path.endsWith("/experience/crew"))
              return r.fulfill({json:{success:true,data:null}});
            if (people && path === "/rest/v1/profiles")
              return r.fulfill({json:[{user_id:memberId,full_name:"Review Member",location:"Kingston, Jamaica"}]});
            if (culture && path.endsWith("/rpc/music_library"))
              return r.fulfill({json:{week:"2027-04-05", lists:[], songs:[{
                id:moment.id, publisher:"22222222-2222-4222-8222-222222222222",
                title:"Kingston session",artist:"Review artist",url:"https://review.invalid/song",
                votes:0,voted:false,following:false,
              }]}});
            if (culture && path.endsWith("/content-distribution/campaigns"))
              return r.fulfill({json:{success:true,data:[{
                id:moment.id,title:moment.title,status:"active",objective_type:"content_launch",description:moment.description,
                content_distribution_assets:[{media_url:"https://review.invalid/src/assets/moment-concert.jpg"}],
              }]}});
            if (path.includes("moments/feed"))
              return r.fulfill({
                json: {
                  data: {
                    moments: browse ? Array.from({length:14}, (_, i) => ({...moment, id:moment.id.slice(0,-2)+String(i+10), slug:"kingston-"+i, title:"Kingston "+i, lifecycle:"upcoming", effective_ends_at:"2027-04-11T02:00:00Z",participant_count:0})) : [
                      {
                        ...moment,
                        host_id: host || operations ? "22222222-2222-4222-8222-222222222222" : undefined,
                        lifecycle: "upcoming",
                        effective_ends_at: "2027-04-11T02:00:00Z",
                        participant_count: 0,
                      },
                    ],
                    live: [],
                    upcoming: [],
                  },
                },
              });
            if ((operations || review) && (path.endsWith("/experience/nearby") || path.endsWith("/experience/perks") || path.endsWith("/offers/pending")))
              return r.fulfill({json:{success:true,data:[]}});
            if (path.includes("/experience/"))
              return r.fulfill({
                json: {
                  data: {
                    name: "Review Member",
                    role: "member",
                    memberships: [],
                    perks: [],
                  },
                },
              });
            if (host && path === "/rest/v1/user_roles")
              return r.fulfill({ json: [{ role: "host" }] });
            if (host && path.endsWith("/guest-rsvp/moments/" + moment.id + "/operations"))
              return r.fulfill({json:{moment, summary:{reservations:0, places_held:0, checked_in:0, checked_in_passes:0, cancelled:0, capacity:null, delivery_failures:0}, guests:[], deliveries:[]}});
            if (operations && path === "/rest/v1/user_roles")
              return r.fulfill({json:[{role:i===0?"merchant":i===1||i===2?"host":"participant"}]});
            if (culture && route === "pulse" && path === "/rest/v1/moments")
              return r.fulfill({json:(tasks ? ["live","forming","cooling"] : ["live"]).map((state,index)=>({...moment,id:index ? moment.id.slice(0,-1)+(index+5) : moment.id,pulse_state:state,content_origin:"stakeholder_created"}))});
            if (route === "saved" && path === "/rest/v1/saved_moments")
              return r.fulfill({json: [{moment_id: moment.id, collection_name: "Kingston nights"}]});
            if (route === "saved" && path === "/rest/v1/moments")
              return r.fulfill({json: [moment]});
            if (media && stage === "matrix" && path === "/rest/v1/view_public_content_directory")
              return r.fulfill({json:["Instagram","YouTube"].map((platform,i)=>({
                id:moment.id.slice(0,-1)+(i+2), title:"Review story "+i, platform,
                description:"Review story "+i, posted_at:"2020-01-01T00:00:00Z",
              }))});
            if (path.startsWith("/rest/"))
              return r.fulfill({
                json: /\/(moments|view_public_moment_directory)$/.test(path)
                  ? u.searchParams.has("slug") || u.searchParams.has("id")
                    ? moment
                    : [moment]
                  : [],
              });
            if (path === "/src/assets/moment-concert.jpg")
              return r.fulfill({
                path: "apps/web/src/assets/moment-concert.jpg",
              });
            if (
              u.origin !== origin ||
              path.startsWith("/api/")
            )
              return r.fulfill({ json: [] });
            return r.continue();
          });
          await p.goto(origin + "/" + route, { timeout: 90000 });
          await p.waitForSelector("h1:visible", { timeout: 12000 }).catch(() => {});
          await p.waitForTimeout(1800);
          const result = await p.evaluate(() => ({
            overflow: document.documentElement.scrollWidth - innerWidth,
            heading: Array.from(document.querySelectorAll("h1")).find(node => node.offsetWidth)?.textContent,
            theme: document.documentElement.className,
            lang: document.documentElement.lang,
          }));
          console.log(JSON.stringify({ route, width, n, ...result }));
          if (result.overflow > 0 || !result.heading || ["Something went wrong","Couldn't load this screen"].includes(result.heading)) process.exitCode = 1;
          if (stage !== "matrix")
            await p.screenshot({
              path:
                "docs/design/v3/evidence/" +
                process.argv[2] +
                "-" +
                (review ? (browse ? "browse-" : tasks ? "tasks-" : access ? "access-" : people ? "people-" : media ? "media-" : culture ? "culture-" : "journey-") + route.replace(/[^a-z0-9-]/gi, "-") : operations ? "ops-" + route.split("?")[0].replace("/", "-") : route.split("/")[0]) +
                "-" +
                width +
                ".jpg",
              quality: 85,
            });
          if (!review && !operations && i === 0 && width >= 1100 && stage !== "before") {
            const control = p.locator(".participant-collapse");
            await control.click();
            if ((await control.getAttribute("aria-expanded")) !== "false")
              throw Error("Rail failed to collapse");
            await control.click();
          }
          if (route === "saved" && stage !== "before") {
            const view = p.locator("[data-saved-view]");
            const folder = view.getByRole("button", {name:/Kingston nights/});
            const card = view.locator('a[href="/moments/kingston-live"]');
            await card.waitFor({timeout:8000});
            if (await card.count() !== 1 || !(await view.locator('[aria-pressed=true]').innerText()).endsWith("1"))
              throw Error("Incorrect saved count");
            await folder.click();
            await view.locator("button[aria-label]").first().click();
            await p.locator('[data-saved-view=list]').waitFor({timeout:3000});
            await card.click();
            await p.waitForURL("**/moments/kingston-live",{timeout:5000});
            await p.goBack();
            await folder.waitFor({timeout:8000});
            if (await folder.getAttribute("aria-pressed") !== "true" || await view.getAttribute("data-saved-view") !== "list")
              throw Error("Lost saved view on Back");
            console.log("Saved return passed", width);
          }
          if (access && stage !== "before") {
            const tabs = p.locator('[role=tablist] [role=tab]');
            const card = route === "card";
            const views = card ? ["access", "nearby", "account"] : ["memories", "perks", "tickets", "liquidity"];
            if (await tabs.count() !== views.length) throw Error("Missing tabs");
            for (const tab of await tabs.all()) {
              const box = await tab.boundingBox();
              if (!box || box.x < 0 || box.x + box.width > width || box.height < 44) throw Error("Tab bounds");
            }
            await tabs.first().focus();
            for (const view of views.slice(1)) {
              await p.keyboard.press("ArrowRight");
              await p.waitForFunction(i => document.querySelectorAll('[role=tablist] [role=tab]')[i] === document.activeElement, views.indexOf(view), {timeout:4000});
              await p.keyboard.press("Enter");
              await p.waitForURL("**/" + route + "?tab=" + view, {timeout:4000});
              if (await p.getByRole("tabpanel").count() !== 1) throw Error("Panel visibility");
            }
            for (const _ of views.slice(1)) await p.goBack();
            await p.locator('[role=tab]:first-child[aria-selected=true]').waitFor({timeout:4000});
            if (card) {
              await p.locator(".card-present-trigger").click();
              await p.getByRole("dialog").waitFor({timeout:4000});
              await p.keyboard.press("Escape");
              await p.locator(".card-present-trigger:focus").waitFor({timeout:4000});
            }
          }
          if (browse && stage !== "before") {
            const trigger = p.locator("[data-directory-tools] > button");
            await trigger.click({timeout:6000});
            const dialog = p.getByRole("dialog");
            await dialog.waitFor({timeout:4000});
            if (route === "scenes") {
              if (await dialog.getByRole("link").count() !== 4) throw Error("Missing destinations");
              await p.keyboard.press("Escape");
              await p.locator("[data-directory-tools] > button:focus").waitFor({timeout:4000});
            } else {
              const moments = route === "discover/moments";
              await dialog.locator("button[aria-pressed]").nth(moments ? 1 : 2).click({timeout:4000});
              await p.waitForURL(/category=music/i,{timeout:4000});
              if (!moments) {
                const more = p.locator(".discovery-switcher [aria-haspopup=menu]");
                await more.click({timeout:4000});
                if (await p.getByRole("menuitem").count() !== 5) throw Error("Missing navigation");
                await p.keyboard.press("Escape");
                await p.locator(".discovery-switcher button:focus").waitFor({timeout:4000});
              }
              if (moments) {
                await p.locator(".moments-directory-more").click({timeout:5000});
                const card = p.locator(".moments-directory-grid article").nth(13).locator("a").first();
                await card.click({timeout:5000});
                await p.waitForURL("**/moments/kingston-*",{timeout:5000});
                await p.goBack();
                await card.waitFor({timeout:6000});
                await p.waitForFunction(() => document.querySelector(".moments-directory-grid article:nth-child(14) a") === document.activeElement, null, {timeout:4000});
              }
            }
          }
          if (tasks && route === "today" && stage !== "before") {
            for (const target of ["/saved","/vault"]) {
              await p.locator('.member-kept a[href="' + target + '"]').waitFor({timeout:5000});
            }
          }
          if ((tasks || people) && stage !== "before" && route === "profile") {
            await p.locator("[data-profile-link]").click({timeout:6000});
            const url = await p.locator("#profile-public-url").inputValue({timeout:5000});
            if (url !== origin + "/profile/" + memberId) throw Error("Unexpected public link");
            await p.keyboard.press("Escape");
            await p.locator("[data-profile-link]:focus").waitFor({timeout:4000});
          }
          if (stage !== "before" && (route === "crews" || (tasks && route === "pulse"))) {
            const crew = route === "crews";
            const scope = p.locator("[data-task-tabs]");
            const tabs = scope.getByRole("tab");
            await tabs.first().waitFor({timeout:6000});
            if (await tabs.count() !== (crew ? 2 : 3)) throw Error("Task choices missing");
            const input = scope.locator("input");
            if (crew) {
              if (await input.count() !== 1 || await input.inputValue()) throw Error("Unexpected crew defaults");
              await input.fill("Review crew");
            }
            await tabs.nth(1).click();
            await p.waitForURL("**/" + route + "?view=" + (crew ? "join" : "forming"), {timeout:4000});
            if (await scope.getByRole("tabpanel").count() !== 1) throw Error("Overlapping panels");
            if (crew && (await input.count() !== 1 || await input.inputValue())) throw Error("Unexpected join form");
            if (!crew) await p.locator("#forming").waitFor({timeout:4000});
            await p.goBack();
            await scope.locator('[role=tab]:first-child[aria-selected=true]').waitFor({timeout:4000});
            if (crew && await input.inputValue() !== "Review crew") throw Error("Lost draft");
          }
          if (!tasks && people && stage !== "before") {
            const next = review[(i + 1) % review.length];
            const scope = route === "profile" ? ".profile-social-links" : ".directory-cover";
            const link = p.locator(scope + ' a[href="/' + next + '"]');
            if (route === "scenes") {
              await p.locator(".discovery-workspace-search input").fill("Kingston");
              await p.locator('a[href="/scenes/kingston-after-dark"]').first().waitFor({timeout:6000});
            }
            await link.click({timeout:6000});
            await p.waitForURL(origin + "/" + next, {timeout:6000});
            await p.locator(next === "profile" ? "[data-profile-link]" : ".directory-cover").waitFor({timeout:8000});
            await p.goBack();
            await link.waitFor({timeout:8000});
            if (route === "scenes" && await p.locator(".discovery-workspace-search input").inputValue() !== "Kingston")
              throw Error("Lost scene search on return");
            console.log(route, "→", next, "→ Back", width);
          }
          if (!tasks && culture && stage !== "before") {
            const nav = p.locator("nav.culture-links");
            const active = nav.locator('a[aria-current="page"]');
            await active.waitFor({timeout:8000});
            if (await active.getAttribute("href") !== "/" + route || await nav.locator("a").count() !== 4)
              throw Error("Incorrect navigation on " + route);
            if (route === "pulse") {
              await p.locator('[data-task-tabs] [role=tab][aria-selected=true]').waitFor({timeout:5000});
              if (await p.locator("section#live").count() !== 1 || await p.locator("[data-task-tabs] [role=tab]:disabled").count() !== 2)
                throw Error("Pulse availability mismatch");
            }
            if (route === "content-drops")
              await p.locator('a[href="/content-drops/' + moment.id + '"]').first().waitFor({timeout:5000});
            if (route === "music") {
              const input = p.getByRole("searchbox");
              await input.fill("Kingston", {timeout:5000});
              await p.getByText("Kingston session",{exact:true}).first().waitFor({timeout:5000});
            }
            if (media && route === "music") {
              const views = p.locator(".mu-views");
              if (await views.evaluate(el => el.scrollWidth > el.clientWidth)) throw Error("Library overflow");
              const more = p.locator(".mu-more").first();
              await more.click({timeout:4000});
              await p.getByRole("dialog").locator('a[href="/content-drops/'+moment.id+'"]').waitFor({timeout:4000});
              await p.keyboard.press("Escape");
              await p.locator(".mu-more:focus").waitFor({timeout:4000});
              await views.locator("button").nth(2).click();
              if (await p.getByRole("searchbox").inputValue() !== "Kingston") throw Error("Lost query on tab change");
              await p.goBack();
              await more.waitFor({timeout:5000});
            }
            if (media && route === "discover/content" && stage === "matrix") {
              await p.locator("[data-directory-tools] > button").click({timeout:5000});
              await p.getByRole("button",{name:"Instagram",exact:true}).click({timeout:4000});
              await p.waitForURL(/platform=Instagram/,{timeout:4000});
              if (await p.getByText("Review story 1",{exact:true}).count()) throw Error("Unexpected platform");
              await p.getByText("Review story 0",{exact:true}).first().waitFor({timeout:4000});
            }
            if (media && route === "content-drops" && await p.getByRole("tab").count() === 1)
              throw Error("Redundant single tab");
            const next = cycle[(i + 1) % cycle.length];
            await nav.locator('a[href="/' + next + '"]').click({timeout:5000});
            await p.waitForURL(origin + "/" + next, {timeout:8000});
            await p.goBack();
            await nav.locator('a[aria-current="page"][href="/' + route + '"]').waitFor({timeout:8000});
            if (route === "music" && await p.getByRole("searchbox").inputValue() !== "Kingston")
              throw Error("Music search was lost");
            console.log(route, "→", next, "→ Back", width);
          }
          if (graph) await graph.verify(p, route);
          if (host && stage !== "before" && route !== guestRoute) {
            const guestLink = p.locator('a[href="/' + guestRoute + '"]');
            await guestLink.click({timeout:5000});
            await p.getByRole("heading", { name: moment.title, exact:true }).waitFor({timeout:8000});
            await p.goBack();
            await guestLink.waitFor({timeout:5000});
          }
          await p.close();
        },
      ),
    );
  }
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
