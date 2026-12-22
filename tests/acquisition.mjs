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
await db.close();
