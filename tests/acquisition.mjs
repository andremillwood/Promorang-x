import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(`create role anon; create role authenticated; create schema auth;
create function auth.uid() returns uuid language sql as $$ select nullif(current_setting('app.actor',true),'')::uuid $$;
create table moments(id uuid primary key,organization_id uuid, is_active boolean,visibility text);
create table organizations(id uuid primary key,name text,status text);
create table organization_members(organization_id uuid,user_id uuid,role text);`);
await db.exec(
  readFileSync("supabase/migrations/202612220001_acquisition.sql", "utf8"),
);
await db.exec("create role service_role");
await db.exec(readFileSync("supabase/migrations/202612220002_ticket_checkout.sql", "utf8"));
await db.exec("create table public.user_roles(user_id uuid,role text,revoked_at timestamptz); create table public.commerce_orders(currency text,platform_fee numeric,payment_status text)");
await db.exec(readFileSync("supabase/migrations/202612220003_commercial.sql", "utf8"));
await db.exec(readFileSync("supabase/migrations/20261224152915_acquisition_distribution_growth.sql", "utf8"));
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
await assert.rejects(call(customer, "create", base));
await assert.rejects(call(owner, "create", { ...base, capacity: 101 }));
for (const kind of [
  "ticket",
  "gate",
  "rsvp",
  "table",
  "hotel",
  "appointment",
  "quote",
  "callback",
  "purchase",
  "sample",
  "coupon",
]) {
  const offer = (
    await call(owner, "create", {
      ...base,
      kind,
      capacity: kind === "purchase" ? 3 : 1,
    })
  ).id;
  const d = {
    offer,
    arrival: "2098-01-01",
    departure: "2098-01-03",
    slot: "18:00",
    party: 2,
    details: "Friday 6pm",
    contact: "5551234",
    proof: "INV-33",
    consent: "yes",
  };
  assert.equal((await call(null, "view", d)).business, "Munchies");
  await assert.rejects(call(null, "submit", d));
  await assert.rejects(call(customer, "submit", { ...d, consent: "" }));
  if (kind === "hotel")
    await assert.rejects(
      call(customer, "submit", { ...d, departure: d.arrival }),
    );
  const request = (await call(customer, "submit", d)).id;
  await assert.rejects(call(other, "submit", d));
  await assert.rejects(call(other, "inbox", d));
  assert.deepEqual(await call(other, "mine", d), []);
  assert.equal((await call(owner, "inbox", d))[0].credential, undefined);
  const code = (await call(customer, "mine", d))[0].credential;
  if (["ticket", "sample", "coupon"].includes(kind)) {
    assert.ok(code);
    await call(owner, "scan", { offer, code });
    await assert.rejects(call(owner, "scan", { offer, code }));
  } else {
    assert.equal(code, null);
    const review = (state) =>
      call(owner, "review", { offer, request, state, value: 100 });
    await assert.rejects(review("completed"));
    await review("accepted");
    await review("completed");
    if (kind === "purchase")
      await call(customer, "submit", { ...d, proof: "INV-34" });
  }
  await call(owner, "close", d);
  await assert.rejects(call(other, "submit", { ...d, proof: "INV-35" }));
  console.log(kind, "passed");
}
assert.equal((await call(customer, "wallet")).length, 12);
assert.equal((await call(other, "wallet")).length, 0);
await assert.rejects(call(owner, "create", { ...base, kind: "paid" }));
const offer = (
  await call(owner, "create", {
    ...base,
    kind: "paid",
    price: 2000,
    capacity: 2,
  })
).id;
for (const who of [customer, other]) {
  const request = (
    await call(who, "submit", { offer, contact: "5551234", consent: "yes" })
  ).id;
  const data = { offer, request, reference: "ABC-123", value: 1 };
  await assert.rejects(call(owner, "collect", data));
  await call(owner, "review", { ...data, state: "accepted" });
  await assert.rejects(call(owner, "review", { ...data, state: "completed" }));
  await assert.rejects(call(who, "collect", data));
  if (who === other) {
    await assert.rejects(call(owner, "collect", data));
    data.reference = "ABC-234";
  }
  assert.equal((await call(who, "mine", { offer }))[0].credential, null);
  await call(owner, "collect", data);
  await assert.rejects(call(owner, "collect", data));
  const ticket = (await call(who, "mine", { offer }))[0];
  assert.equal(ticket.value_jmd, 2000);
  await call(owner, "scan", { offer, code: ticket.credential });
  await assert.rejects(call(owner, "scan", { offer, code: ticket.credential }));
}
console.log("paid passed");
const moment = crypto.randomUUID();
await db.exec("reset role");
await db.query("insert into moments values ($1,$2,true,'open')", [moment, org]);
const item = await call(owner, "create", { ...base, capacity: 2 });
const o = { offer: item.id };
const publish = { ...o, listed: "yes", moment };
assert.deepEqual(await call(null, "board"), []);
await assert.rejects(call(other, "publish", publish));
await assert.rejects(
  call(owner, "publish", { ...publish, moment: crypto.randomUUID() }),
);
await call(owner, "publish", publish);
assert.equal((await call(null, "moment_actions", { moment }))[0].id, item.id);
await call(customer, "follow", { ...o, enabled: "yes" });
assert.equal((await call(customer, "following")).length, 1);
await call(customer, "follow", { ...o, enabled: "no" });
assert.deepEqual(await call(customer, "following"), []);
await call(other, "apply", { ...o, label: "Crew A" });
const link = (await call(owner, "partners", o))[0].id;
const approval = { ...o, link, rate: 250 };
const claim = { ...o, contact: "5551234", consent: "yes", partner: link };
await assert.rejects(call(customer, "submit", claim));
await assert.rejects(call(other, "approve", approval));
await call(owner, "approve", approval);
await assert.rejects(call(owner, "approve", { ...approval, rate: 1000 }));
await assert.rejects(call(other, "submit", claim));
await assert.rejects(call(owner, "submit", claim));
const sponsor = crypto.randomUUID(),
  brandManager = crypto.randomUUID();
await db.exec("reset role");
await db.query("insert into organizations values($1,'Test sponsor','active')", [
  sponsor,
]);
await db.query("insert into organization_members values($1,$2,'manager')", [
  sponsor,
  brandManager,
]);
const pitch = {
  ...o,
  sponsor,
  objective: "Count verified entries",
  budget: 5000,
};
await assert.rejects(call(customer, "pitch", pitch));
await call(brandManager, "pitch", pitch);
await assert.rejects(call(brandManager, "pitch", pitch));
const proposal = (await call(owner, "reports"))[0].id;
await assert.rejects(
  call(brandManager, "decide", { proposal, decision: "accepted" }),
);
await call(owner, "decide", { proposal, decision: "accepted" });
assert.deepEqual(await call(customer, "reports"), []);
assert.equal((await call(brandManager, "reports"))[0].completed, 0);
const request = (await call(customer, "submit", claim)).id;
const credit = { ...approval, request, rate: 9000 };
await assert.rejects(call(owner, "credit", credit));
const code = (await call(customer, "mine", o))[0].credential;
await call(owner, "scan", { ...o, code });
await assert.rejects(call(other, "credit", credit));
await call(owner, "credit", credit);
await assert.rejects(call(owner, "credit", credit));
assert.equal((await call(brandManager, "reports"))[0].completed, 1);
assert.equal((await call(brandManager, "reports"))[0].contact, undefined);
await assert.rejects(call(brandManager, "inbox", o));
const ledger = (await call(other, "portfolio"))[0];
assert.equal(ledger.credit, 250);
assert.equal(ledger.completed, 1);
assert.ok(!JSON.stringify(ledger).includes("5551234"));
assert.deepEqual(await call(customer, "portfolio"), []);
await call(owner, "disable", approval);
await assert.rejects(call(crypto.randomUUID(), "submit", claim));
assert.equal((await call(null, "view", o)).remaining, 1);
await call(owner, "close", o);
assert.equal(
  (await call(null, "moment_actions", { moment }))[0].unavailable,
  true,
);
assert.deepEqual(await call(null, "board"), []);
await assert.rejects(db.query("select * from acquisition.credits"));
console.log(
  "Discovery, consent, link ownership, attribution, approval and privacy passed",
);
await db.close();
