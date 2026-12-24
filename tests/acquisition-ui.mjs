// Run from repository root with tests/acquisition.mjs dependencies plus
// React, Testing Library, jsdom, esbuild, qrcode.react and TanStack Query.
import { build } from "esbuild";
import { JSDOM } from "jsdom";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
const db = new PGlite();
await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
create function auth.uid() returns uuid language sql as $$select nullif(current_setting('app.actor',true),'')::uuid$$;
create table organizations(id uuid primary key,name text,status text);
create table organization_members(organization_id uuid,user_id uuid,role text);
create table moments(id uuid primary key,organization_id uuid,is_active boolean,visibility text);`);
for (const name of ["202612220001_acquisition", "202612220002_ticket_checkout", "20261224145835_acquisition_distribution_growth"])
  await db.exec(readFileSync("supabase/migrations/" + name + ".sql", "utf8"));
const [org, manager, buyer] = Array.from({ length: 3 }, () =>
  crypto.randomUUID(),
);
await db.query("insert into organizations values($1,'Club','active')", [org]);
await db.query("insert into organization_members values($1,$2,'owner')", [
  org,
  manager,
]);
const dom = new JSDOM("<body></body>", {
  url: "https://example.org/opportunities",
});
for (const key of [
  "window",
  "document",
  "HTMLElement",
  "Node",
  "FormData",
  "location",
  "MutationObserver",
])
  globalThis[key] = dom.window[key];
// Node 20 has no global navigator; newer Node versions may expose a read-only one.
Object.defineProperty(globalThis, "navigator", { configurable: true, value: dom.window.navigator });
const require = createRequire(import.meta.url);
const React = require("react");
const {
  render,
  screen,
  fireEvent,
  cleanup,
} = require("@testing-library/react");
const { QueryClient, QueryClientProvider } = require("@tanstack/react-query");
const bundle = await build({
  entryPoints: ["apps/web/src/pages/Acquisition.tsx"],
  bundle: true,
  write: false,
  platform: "node",
  format: "cjs",
  packages: "external",
  jsx: "automatic",
  tsconfigRaw: {},
});
const catalog = await build({
  entryPoints: ["apps/web/src/i18n/translations.ts"], bundle: true, write: false,
  platform: "node", format: "cjs", packages: "external", tsconfigRaw: {},
});
const catalogModule = { exports: {} };
new Function("module","require",catalog.outputFiles[0].text)(catalogModule, require);
let locale = "en";
const t = (key, values = {}) => Object.entries(values).reduce(
  (text, [name,value]) => text.replaceAll("{{"+name+"}}",String(value)),
  catalogModule.exports.translations[locale][key] ?? catalogModule.exports.translations.en[key] ?? key);
let actor = manager;
async function rpc(_, { op, d }) {
  try {
    await db.query("select set_config('app.actor',$1,false)", [actor || ""]);
    return {
      data: (
        await db.query("select acquisition_action($1,$2) as r", [
          op,
          JSON.stringify(d),
        ])
      ).rows[0].r,
    };
  } catch (error) {
    return { error };
  }
}
const mocks = {
  "@/contexts/AuthContext": {
    useAuth: () => ({ session: actor ? { user: { id: actor } } : null }),
  },
  "@/integrations/supabase/client": { supabase: { rpc, auth:{getSession:async()=>({data:{session:null}})} } },
  "@/i18n/I18nContext": { useLocalizedText:()=>t, translate:t, useI18n:()=>({locale,t}) },
  "@/i18n/locale-routing": {stripLocalePrefix:(p)=>p.replace(/^\/(es|pt-br)(?=\/)/,"")},
  "@/lib/api": {API_BASE_URL:"https://example.org/api"},

  "@/components/ui/button": { Button: "button" },
  "@/lib/marketing-attribution": { trackGrowthEvent: async () => {} },
  "react-router-dom": {
    useSearchParams: () => [new URLSearchParams(location.search)],
    useParams: () => ({
      offer:
        (location.pathname.startsWith("/participate/") &&
          location.pathname.split("/")[2]) ||
        undefined,
    }),
  },
};
const mod = { exports: {} };
new Function("module", "require", bundle.outputFiles[0].text)(
  mod,
  (n) => mocks[n] ?? require(n),
);
const { data } = await rpc("", {
  op: "create",
  d: {
    org,
    kind: "ticket",
    capacity: 2,
    ends: "2099-01-01",
    title: "Thursday guest list",
    terms: "Single entry",
    outlet: "Kingston",
  },
});
const offer = data.id;
await rpc("", { op: "publish", d: { offer, listed: "yes" } });
let client;
function visit(path, user) {
  cleanup();
  client?.clear();
  dom.reconfigure({ url: "https://example.org" + path });
  actor = user;
  client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  render(
    React.createElement(
      QueryClientProvider,
      { client },
      React.createElement(mod.exports.default),
    ),
  );
}
locale="es-419";
visit("/es/opportunities", null);
await screen.findByRole("heading", {name:"Entradas, reservas y ofertas"});
locale="pt-BR";
visit("/pt-br/opportunities", null);
await screen.findByRole("heading", {name:"Ingressos, reservas e ofertas"});
locale="en";
visit("/opportunities", null);
const href = (await screen.findByText("Thursday guest list"))
  .closest("a")
  .getAttribute("href");
assert.equal(href, "/participate/" + offer + "?channel=board");
visit(href, null);
await screen.findByRole("button", { name: "Claim complimentary admission" });
assert.equal(screen.queryByLabelText("Email or phone"), null);
visit(href, buyer);
fireEvent.change(await screen.findByLabelText("Email or phone"), {
  target: { value: "5551234" },
});
fireEvent.click(screen.getByRole("checkbox"));
fireEvent.click(
  screen.getByRole("button", { name: "Claim complimentary admission" }),
);
await screen.findByText("Your pass is ready");
const credential = document.querySelector("code").textContent;
assert.ok(!screen.getByText(/Invite friends/).href.includes(credential));
visit("/my-requests", buyer);
await screen.findByText("Thursday guest list");
visit("/merchant/acquisition", manager);
fireEvent.change(await screen.findByLabelText(/Scan QR/), {
  target: { value: credential },
});
fireEvent.click(screen.getByRole("button", { name: "Redeem once" }));
await screen.findByText("Completed");
visit(href, buyer);
await screen.findByText("Completed");
assert.equal(document.querySelector("code"), null);
cleanup();
client.clear();
dom.window.close();
await db.close();
console.log(
  "Public listing → guest CTA → authenticated claim → wallet → staff scan → completed pass OK",
);
