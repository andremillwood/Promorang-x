// Outgoing links owned by each reviewed page. Keep shell navigation out of the checks.
const edges = {
  "discover/moments": ["discover/content", "discover/venues", "discover/rewards", "create/moment"],
  "discover/content": ["for-you", "discover/moments"],
  "discover/venues": ["discover/moments", "scenes", "discover/rewards"],
  scenes: ["start", "crews", "discover/moments", "discover/venues", "creators"],
  vault: ["my-requests", "card"],
  music: [], // No access to a catalogue in the offline fixture.
};

async function verify(page, route) {
  const scope = page.locator(".moments-directory-inner, .directory-body, .discovery-workspace-inner, .participant-vault, .mu").first();
  // In light mode the parent shell still uses white text. Test the final inherited colors.
  if (["discover/content", "discover/venues", "music"].includes(route)) {
    const ratio = await scope.locator(route === "music" ? "[role=alert]" : "h2").first().evaluate(el => {
      function luminance(rgb) {
        const [r, g, b] = rgb.match(/[0-9.]+/g).map(Number).slice(0, 3).map(c => {
          c /= 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      }
      let node = el;
      while (node && getComputedStyle(node).backgroundColor === "rgba(0, 0, 0, 0)") node = node.parentElement;
      if (!node) throw Error("No solid background");
      const ink = luminance(getComputedStyle(el).color);
      const background = luminance(getComputedStyle(node).backgroundColor);
      return (Math.max(ink, background) + 0.05) / (Math.min(ink, background) + 0.05);
    });
    if (ratio < 4.5) throw Error(route + " text contrast " + ratio);
  }
  for (const destination of edges[route]) {
    const extra = route === "scenes" && !["start","crews"].includes(destination);
    if (extra && !await page.getByRole("dialog").count()) await scope.locator("[data-directory-tools] > button").click();
    const link = (extra ? page.getByRole("dialog") : scope).locator('a[href="/' + destination + '"]').first();
    await link.waitFor({ state: "visible", timeout: 4000 });
    if (!(await link.innerText()).trim()) throw Error("Unnamed link to " + destination);
  }
  if (route === "music") {
    const retry = scope.locator('[role=alert] button');
    await retry.click({ timeout: 6000 });
    await page.waitForFunction(() => document.querySelector('.mu [role=alert] button:enabled'), null, {timeout:6000});
  }
  if (route === "vault") {
    const tabs = scope.locator("[role=tablist] [role=tab]");
    await tabs.nth(1).click();
    await page.waitForURL("**/vault?tab=perks", {timeout: 4000});
    await page.goBack();
    await scope.locator('[role=tablist] [role=tab]:first-child[aria-selected="true"]').waitFor({ timeout: 4000 });
  }
  if (route === "discover/content" || route === "discover/moments") {
    const input = scope.locator("input").first();
    await input.fill("review");
    await page.waitForURL(/q=review/, {timeout:4000});
    await scope.locator('a[href="/' + edges[route][1] + '"]').first().click();
    await page.waitForURL("**/" + edges[route][1], {timeout:6000});
    await page.goBack();
    await page.waitForFunction(() => [...document.querySelectorAll(".directory-body input,.moments-directory-search input")].some(el => el.value === "review"), null, {timeout:6000});
  }
  if (route === "discover/venues") {
    const filters = scope.locator(".directory-options button");
    await filters.nth(1).click();
    await scope.locator('[role=status] button').click({timeout:5000});
    await scope.locator('.directory-options button:first-child[aria-pressed="true"]').waitFor({timeout:4000});
  }
  console.log(JSON.stringify({verified:route, edges:edges[route].length}));
}

if (require.main === module) {
  console.log("flowchart LR");
  for (const [from, destinations] of Object.entries(edges)) {
    const node = route => route.replaceAll(/[^a-z]/g,"_") + '["/' + route + '"]';
    if (!destinations.length) console.log("  " + node(from));
    for (const to of destinations) console.log("  " + node(from) + " --> " + node(to));
  }
}
module.exports = { edges, verify };
