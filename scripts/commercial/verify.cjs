// Run from repository root after installing the web dependencies.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const local = require("node:module").createRequire(
  path.resolve("apps/web/package.json"),
);
const ts = local("typescript");
const React = local("react");
const { renderToStaticMarkup } = local("react-dom/server");
const { StaticRouter } = local("react-router-dom/server");
const root = "apps/web/src/";
function load(file, modules = {}) {
  const out = ts.transpileModule(fs.readFileSync(root + file, "utf8"), {
    fileName: file,
    reportDiagnostics: true,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX,
    },
  });
  assert.equal(out.diagnostics.length, 0, file);
  const result = {};
  new Function("exports", "require", out.outputText)(
    result,
    (name) => modules[name] || local(name),
  );
  return result;
}
let locale = "en";
const language = load("lib/useCommercialCopy.ts", {
  "@/i18n/I18nContext": { useI18n: () => ({ locale }) },
});
const logic = load("lib/commercial.ts");
const auth = load("lib/post-auth-next.ts", {
  "@promorang/shared": { inferStakeholderRoleFromPath: () => null },
});
const { CommercialRoutes } = load("components/business/CommercialRoutes.tsx", {
  "../../lib/commercial": logic,
  "../../lib/useCommercialCopy": language,
  "../../lib/marketing-attribution": { trackGrowthEvent: () => {} },
});
const html = renderToStaticMarkup(
  React.createElement(
    StaticRouter,
    { location: "/pricing" },
    React.createElement(CommercialRoutes),
  ),
);
const routes = fs.readFileSync(root + "App.tsx", "utf8");
const links = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const kinds = [];
for (const href of links) {
  const { pathname, search } = new URL(href, "https://promorang.co");
  assert.ok(routes.includes('path="' + pathname + '"'), href);
  if (search.includes("kind=")) {
    const kind = logic.requestedKind(search);
    assert.ok(kind);
    kinds.push(kind);
    const login = new URL(auth.authPathForReturn(href), "https://promorang.co");
    assert.equal(login.searchParams.get("next"), href);
    assert.equal(
      login.searchParams.get("role"),
      ["paid", "ticket", "gate", "rsvp"].includes(kind) ? "host" : "merchant",
    );
  }
  if (pathname === "/contact") assert.ok(logic.contactSubject(search));
}
assert.deepEqual(kinds.sort(), Object.keys(logic.actions).sort());
for (const unsafe of ["__proto__", "constructor", "bogus", ""]) {
  assert.equal(logic.contactSubject("?service=" + unsafe), "");
  assert.equal(logic.requestedKind("?kind=" + unsafe), "");
}
const sale = {
  status: "paid",
  gross: 200000,
  fee: 6000,
  commission: 10000,
  pack: false,
};
assert.deepEqual(
  logic.summarizeCards([
    sale,
    { ...sale, status: "settled", commission: 0 },
    { ...sale, pack: true, status: "settled", gross: 100000 },
    ...["expired", "review", "open"].map((status) => ({ ...sale, status })),
  ]),
  {
    gross: 400000,
    fee: 12000,
    commission: 10000,
    transferred: 194000,
    pending: 184000,
    blocks: 100000,
    review: 1,
  },
);
console.log(
  links.length,
  "links,",
  kinds.length,
  "offer types, login returns, inquiry subjects and payment totals passed",
);
const blank = () => null;
const desk = load("pages/Acquisition.tsx", {
  "../lib/commercial": logic,
  "../lib/useCommercialCopy": language,
  "../lib/marketing-attribution": { trackGrowthEvent: blank },
  "./TicketBilling": {
    PayoutSetup: blank,
    BillingReturn: blank,
    Pay: blank,
    Revenue: blank,
  },
  "@tanstack/react-query": {
    useQuery: ({ queryKey }) => ({
      data:
        queryKey[0] === "businesses"
          ? [{ id: "org", name: "Test" }]
          : queryKey[0] === "acquisition"
            ? [
                {
                  id: "existing",
                  kind: "table",
                  ends: new Date().toISOString(),
                  title: "Existing",
                },
              ]
            : [],
    }),
  },
  "@/integrations/supabase/client": {},
  "@/contexts/AuthContext": {
    useAuth: () => ({ session: { user: { id: "operator" } } }),
  },
  "@/components/ui/button": { Button: "button" },
  "qrcode.react": { QRCodeSVG: blank },
}).default;
for (const kind of kinds) {
  const url = new URL("https://promorang.co/merchant/acquisition?kind=" + kind);
  global.location = url;
  const output = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: url.pathname + url.search },
      React.createElement(desk),
    ),
  );
  assert.match(output, new RegExp('value="' + kind + '" selected=""'));
  assert.match(output, /<details [^>]*open=""/);
  assert.equal(output.includes('name="price"'), kind === "paid");
  assert.equal(
    output.includes('name="sku"'),
    ["purchase", "sample", "coupon"].includes(kind),
  );
}
console.log(
  "All 12 signed-in form renders with existing inventory passed using fixture data",
);

for (const [lang, expected] of [
  ["es-419", "Vender entradas"],
  ["pt-BR", "Vender ingressos"],
]) {
  locale = lang;
  const translated = renderToStaticMarkup(
    React.createElement(
      StaticRouter,
      { location: "/pricing" },
      React.createElement(CommercialRoutes),
    ),
  );
  assert.ok(translated.includes(expected));
  assert.deepEqual(
    [...translated.matchAll(/href="([^"]+)"/g)].map((m) => m[1]),
    links,
  );
}
