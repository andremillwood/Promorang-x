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
await db.exec("create table public.moments(id uuid primary key,organization_id uuid, is_active boolean,visibility text)");
await db.exec(readFileSync("supabase/migrations/20261224152915_acquisition_distribution_growth.sql", "utf8"));
async function api(op, d) {
  await db.exec("set role service_role");
  return (
    await db.query("select ticket_billing($1,$2) as result", [
      op,
      JSON.stringify(d),
    ])
  ).rows[0].result;
}
const { service } = (
  await import(process.cwd() + "/backend/services/ticketBilling.js")
).default;
const sessions = [],
  transfers = [];
let fail = true;
const stripe = {
  accounts: {
    retrieve: async () => ({
      payouts_enabled: true,
      capabilities: { transfers: "active" },
    }),
  },
  checkout: {
    sessions: {
      create: async (data) => {
        const id = "cs_" + sessions.length;
        const s = {
          ...data,
          id,
          status: "open",
          currency: "jmd",
          amount_total: data.line_items[0].price_data.unit_amount,
          url: id,
        };
        sessions.push(s);
        return s;
      },
      retrieve: async (id) => sessions.find((x) => x.id === id),
    },
  },
  transfers: {
    list: async ({ transfer_group }) => ({
      data: transfers.filter((t) => t.transfer_group === transfer_group),
    }),
    create: async (data) => {
      if (data.destination === "promoter" && fail) {
        fail = false;
        throw Error("transient");
      }
      const t = { ...data, id: "tr_" + transfers.length };
      transfers.push(t);
      return t;
    },
  },
};
const svc = service(stripe, api);
function pay(s) {
  s.status = "complete";
  s.payment_status = "paid";
  s.payment_intent = {
    latest_charge: {
      paid: true,
      captured: true,
      id: "ch_" + s.id,
      currency: "jmd",
      amount: s.amount_total,
      balance_transaction: { amount: 1200, currency: "usd" },
    },
  };
  return { type: "checkout.session.completed", data: { object: s } };
}
const offer = (
  await call(owner, "create", { ...base, kind: "paid", price: 2000 })
).id;
await assert.rejects(api("register", { actor: customer, org, account: "bad" }));
await api("register", { actor: owner, org, account: "organizer" });
const recipient = (await api("register", { actor: other, account: "promoter" }))
  .id;
const source = (await svc.action(owner, { op: "link", offer, recipient }))
  .result;
await call(owner, "publish", { offer, listed: "yes" });
await call(other, "apply", { offer, label: "Community partner" });
const distributionLink = (await call(owner, "partners", { offer }))[0].id;
assert.notEqual(distributionLink, source);
await call(owner, "approve", { offer, link: distributionLink, rate: 250 });
const request = (
  await call(customer, "submit", {
    offer,
    partner: distributionLink,
    contact: "5551234",
    consent: "yes",
    source,
  })
).id;
await assert.rejects(db.query("select ticket_billing('due','{}')"));
const args = { op: "ticket", offer, request, fee: 0, actor: other };
await assert.rejects(svc.action(other, args));
await svc.action(customer, args);
await svc.action(customer, args);
assert.equal(sessions.length, 1);
await assert.rejects(
  call(owner, "collect", { offer, request, reference: "REF" }),
);
const s = sessions[0];
assert.equal(s.amount_total, 200000);
const e = pay(s);
s.amount_total++;
await assert.rejects(svc.event(e));
s.amount_total--;
await assert.rejects(svc.event(e), /transient/);
assert.ok((await call(customer, "mine", { offer }))[0].credential);
await svc.event(e);
await svc.event(e);
assert.deepEqual(
  transfers.map((t) => t.amount),
  [1104, 60],
);
const bill = (await svc.action(owner, { op: "summary", offer })).result[0];
assert.equal(bill.fee, 6000);
assert.equal(bill.commission, 10000);
const requestRecord = (await call(customer, "mine", { offer }))[0];
assert.equal(requestRecord.source, source);
assert.equal(requestRecord.distribution_link_id, distributionLink);
assert.equal((await call(other, "portfolio"))[0].credit, 0);
assert.equal(transfers.length, 2); // Reviewed distribution credits do not initiate transfers.

assert.equal(bill.status, "settled");
await svc.event({
  type: "charge.refunded",
  data: { object: { metadata: s.metadata } },
});
assert.equal((await call(customer, "mine", { offer }))[0].credential, null);
const free = (await call(owner, "create", { ...base, capacity: 100 })).id;
await assert.rejects(svc.action(customer, { op: "pack", offer: free }));
await svc.action(owner, { op: "pack", offer: free });
assert.equal(sessions[1].amount_total, 100000);
const pack = pay(sessions[1]);
await svc.event(pack);
await svc.event(pack);
assert.equal((await call(null, "view", { offer: free })).capacity, 200);
console.log("Ticket, split, retry, refund hold and overage checks passed");
const direct = (
  await call(owner, "create", { ...base, kind: "paid", price: 2000 })
).id;
const reserve = (
  await call(customer, "submit", {
    offer: direct,
    contact: "5551234",
    consent: "yes",
    source,
  })
).id;
await svc.action(customer, { op: "ticket", offer: direct, request: reserve });
const expired = sessions.at(-1);
expired.status = "expired";
await svc.event({
  type: "checkout.session.expired",
  data: { object: expired },
});
assert.equal(
  (await call(customer, "mine", { offer: direct }))[0].state,
  "declined",
);
const next = (
  await call(customer, "submit", {
    offer: direct,
    contact: "5551234",
    consent: "yes",
    source,
  })
).id;
await svc.action(customer, { op: "ticket", offer: direct, request: next });
await svc.event(pay(sessions.at(-1)));
assert.equal(transfers.length, 3);
assert.equal(transfers[2].amount, 1164);
console.log(
  "Ticket expiry, capacity release and foreign referral rejection passed",
);
await db.close();
