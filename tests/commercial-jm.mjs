import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.actor',true),'')::uuid $$;
create table organizations(id uuid primary key,name text,status text);
create table organization_members(organization_id uuid,user_id uuid,role text);`);
await db.exec(
  readFileSync("supabase/migrations/202612220001_acquisition.sql", "utf8"),
);
const [org, owner, customer, other] = Array.from({ length: 4 }, () =>
  crypto.randomUUID(),
);
await db.query("insert into organizations values($1,'Munchies','active')", [
  org,
]);
await db.query("insert into organization_members values($1,$2,'owner')", [
  org,
  owner,
]);
async function call(actor, op, d = {}) {
  await db.exec(actor ? "set role authenticated" : "set role anon");
  await db.query("select set_config('app.actor',$1,false)", [actor || ""]);
  return (
    await db.query("select acquisition_action($1,$2) as result", [
      op,
      JSON.stringify(d),
    ])
  ).rows[0].result;
}
const base = {
  org,
  kind: "ticket",
  capacity: 1,
  ends: "2099-01-01",
  title: "Pilot",
  terms: "One per person",
  outlet: "Kingston",
  brand: "Test",
  sku: "001",
};
await db.exec("create role service_role");
await db.exec(
  readFileSync("supabase/migrations/202612220002_ticket_checkout.sql", "utf8"),
);
await db.exec(
  "create table public.user_roles(user_id uuid,role text,revoked_at timestamptz); create table public.commerce_orders(currency text,platform_fee numeric,payment_status text)",
);
await db.exec(
  readFileSync("supabase/migrations/202612220003_commercial.sql", "utf8"),
);
await db.exec("create table public.moments(id uuid primary key,organization_id uuid, is_active boolean,visibility text)");
await db.exec(readFileSync("supabase/migrations/20261224152915_acquisition_distribution_growth.sql", "utf8"));
await db.query(
  "insert into public.user_roles values ($1,'master_admin',null)",
  [other],
);
await db.query(
  "insert into acquisition.recipients(org,owner_id,account) values($1,$2,'acct_test')",
  [org, owner],
);
async function ledger(op, d) {
  await db.exec("set role service_role");
  return (
    await db.query("select public.commercial_jm($1,$2) v", [
      op,
      JSON.stringify(d),
    ])
  ).rows[0].v;
}
const sessions = [],
  invoices = {},
  subscriptions = {};
const stripe = {
  accounts: {
    retrieve: async () => ({
      payouts_enabled: true,
      capabilities: { transfers: "active" },
    }),
  },
  checkout: {
    sessions: {
      create: async (input) => {
        const id = "cs_" + sessions.length,
          amount = input.line_items[0].price_data.unit_amount;
        const s = {
          id,
          url: id,
          metadata: input.metadata,
          currency: "jmd",
          amount_total: amount,
          status: "open",
        };
        if (input.mode === "subscription") {
          s.subscription = "sub";
          subscriptions.sub = {
            id: "sub",
            metadata: input.metadata,
            status: "active",
            latest_invoice: "inv",
          };
          invoices.inv = {
            id: "inv",
            subscription: "sub",
            subscription_details: { metadata: input.metadata },
            status: "paid",
            amount_paid: amount,
            currency: "jmd",
            status_transitions: { paid_at: 1700000000 },
            lines: {
              data: [
                { type: "subscription", amount, period: { end: 4102444800 } },
              ],
            },
          };
        } else
          s.payment_intent = {
            id: "pi_" + id,
            ...input.payment_intent_data,
            status: "succeeded",
            amount_received: amount,
            currency: "jmd",
            latest_charge: {
              id: "ch_" + id,
              created: 1700000000,
              paid: true,
              captured: true,
              transfer: "tr_test",
            },
          };
        sessions.push(s);
        return s;
      },
      retrieve: async (id) => sessions.find((x) => x.id === id),
    },
  },
  subscriptions: {
    retrieve: async (id) => subscriptions[id],
    update: async (id, data) => Object.assign(subscriptions[id], data),
  },
  invoices: { retrieve: async (id) => invoices[id] },
};
const { service } = (await import("../backend/services/commercialJm.js"))
  .default;
const svc = service(stripe, ledger);
const use = (op, d = {}, actor = owner) => svc.action(actor, { op, org, ...d });
const desk = async () => (await use("desk")).result;
const accept = "jm-1";
await assert.rejects(use("desk", {}, customer));
await assert.rejects(use("founder"));
await assert.rejects(use("lookup"));
await assert.rejects(use("plan"));
await db.exec("set role authenticated");
await assert.rejects(db.query("select public.commercial_jm('founder','{}')"));
for (const kind of [
  "quote",
  "callback",
  "appointment",
  "table",
  "hotel",
  "sample",
]) {
  const offer = (await call(owner, "create", { ...base, kind, capacity: 4 }))
    .id;
  await assert.rejects(use("enroll", { offer, accept }, customer));
  const details = {
    offer,
    consent: "yes",
    contact: "Test Contact",
    details: "test",
    arrival: "2098-01-01",
    departure: "2098-01-02",
    slot: "13:00",
    party: 2,
  };
  const prior = await call(other, "submit", details);
  await use("enroll", { offer, accept });
  if (kind === "sample") {
    await assert.rejects(use("sponsor", { offer, jmd: 1000, accept }));
    await assert.rejects(use("sponsor", { offer, jmd: -1, accept }, customer));
    await use("sponsor", { offer, jmd: 1000, accept }, customer);
    const s = sessions.at(-1);
    assert.equal(s.payment_intent.transfer_data.amount, 85000);
    s.payment_status = "paid";
    s.status = "complete";
    await svc.event({
      type: "checkout.session.completed",
      data: { object: s },
    });
    assert.equal((await use("mine", {}, customer)).result[0].state, "paid");
    continue;
  }
  await call(owner, "review", { offer, request: prior.id, state: "accepted" });
  const request = (await call(customer, "submit", details)).id;
  const review = (state) => call(owner, "review", { offer, request, state });
  const before = (await desk()).bills.length;
  await review("accepted");
  const lead = ["quote", "callback"].includes(kind);
  assert.equal((await desk()).bills.length, before + Number(lead));
  await review("completed");
  await assert.rejects(review("completed"));
  const rows = (await desk()).bills;
  assert.equal(rows.length, before + 1);
  const b = rows[0];
  assert.equal(b.amount, lead ? 50000 : 20000);
  const ref = b.id;
  await assert.rejects(use("pay", { ref }, customer));
  await use("pay", { ref, amount: 1 });
  await use("pay", { ref });
  const s = sessions.at(-1);
  assert.equal(s.amount_total, b.amount);
  s.status = "complete";
  s.payment_status = "paid";
  s.amount_total++;
  await assert.rejects(use("sync", { ref }));
  s.amount_total--;
  await use("sync", { ref });
  await use("sync", { ref });
  assert.equal((await desk()).bills[0].state, "paid");
}
assert.equal((await desk()).report, null);
await use("plan", { accept });
const plan = sessions.at(-1);
plan.status = "complete";
plan.payment_status = "paid";
await svc.event({ type: "invoice.paid", data: { object: invoices.inv } });
await svc.event({
  type: "invoice.payment_succeeded",
  data: { object: invoices.inv },
});
assert.equal((await desk()).report.length, 6);
await assert.rejects(use("plan", { accept }));
const report = (await use("founder", {}, other)).result;
assert.equal(
  report.streams.reduce((s, x) => s + x.fees, 0),
  675000,
);
const payment = sessions[0].payment_intent;
await svc.event({
  type: "charge.refunded",
  data: { object: { metadata: payment.metadata, payment_intent: payment.id } },
});
assert.equal((await use("founder", {}, other)).result.review, 1);
await use("cancel", { ref: plan.metadata.due, accept: "cancel" });
assert.equal(subscriptions.sub.cancel_at_period_end, true);
await svc.event({
  type: "customer.subscription.deleted",
  data: { object: subscriptions.sub },
});
assert.equal((await desk()).report, null);
console.log(
  "Commercial SQL, isolation, attribution, price, receipt replay, plan lifecycle, sponsor split, refund and reporting passed",
);
await db.close();
