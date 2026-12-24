const flow = "promorang_jm_1";
const origin = "https://promorang.co/business/billing";
const isId = (x) =>
  typeof x === "string" &&
  /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
const id = (x) => x?.id || x;
function check(ok) {
  if (!ok) throw Error("Unconfirmed billing record");
}
async function ledger(op, d) {
  const { data, error } = await require("../lib/supabase").supabase.rpc(
    "commercial_jm",
    { op, d },
  );
  if (error) throw Error(error.message);
  return data;
}
function service(stripe, db = ledger) {
  const sessions = stripe.checkout.sessions;
  async function open(b) {
    check(b.state === "due");
    if (b.session_id) {
      const s = await sessions.retrieve(b.session_id);
      if (s.status === "open") return { url: s.url };
      return sync(b);
    }
    const plan = b.kind === "plan",
      metadata = { flow, due: b.id };
    const back =
      origin +
      (b.kind === "sponsor" ? "?tab=sponsor" : "?org=" + b.org) +
      "&due=" +
      b.id;
    const labels = {
      plan: "Organization reporting and exports",
      booking: "Fulfilled booking",
      lead: "Accepted lead",
      sponsor: "Offer sponsorship",
    };
    const payment = { metadata };
    if (b.kind === "sponsor") {
      const beneficiary = await stripe.accounts.retrieve(b.destination);
      check(
        beneficiary.payouts_enabled &&
          beneficiary.capabilities?.transfers === "active",
      );
      payment.transfer_data = {
        destination: b.destination,
        amount: b.amount - b.fee,
      };
    }
    const s = await sessions.create(
      {
        mode: plan ? "subscription" : "payment",
        payment_method_types: ["card"],
        metadata,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: "jmd",
              unit_amount: b.amount,
              product_data: { name: labels[b.kind] },
              ...(plan ? { recurring: { interval: "month" } } : {}),
            },
          },
        ],
        ...(plan
          ? { subscription_data: { metadata } }
          : { payment_intent_data: payment }),
        success_url: back,
        cancel_url: back,
      },
      { idempotencyKey: "jm:" + b.id + ":" + b.attempt },
    );
    await db("attach", { id: b.id, session: s.id });
    return { url: s.url };
  }
  async function sync(b, invoice) {
    if (!b.session_id || ["review", "ended", "expired"].includes(b.state))
      return { state: b.state };
    const s = await sessions.retrieve(b.session_id, {
      expand: ["payment_intent.latest_charge"],
    });
    check(
      s.metadata?.flow === flow &&
        s.metadata.due === b.id &&
        s.currency === "jmd" &&
        s.amount_total === b.amount,
    );
    if (s.status === "expired") {
      await db("expire", { id: b.id, session: s.id });
      return { state: "expired" };
    }
    if (s.payment_status !== "paid" || s.status !== "complete")
      return { state: "due" };
    let receipt = { id: b.id, amount: b.amount, session: s.id };
    if (b.kind === "plan") {
      const sub = await stripe.subscriptions.retrieve(id(s.subscription));
      check(sub.metadata?.due === b.id && sub.metadata.flow === flow);
      if (sub.status === "canceled") {
        await db("end", { id: b.id, sub: sub.id });
        return { state: "ended" };
      }
      const inv = await stripe.invoices.retrieve(
        invoice || id(sub.latest_invoice),
      );
      check(id(inv.subscription) === sub.id && inv.currency === "jmd");
      if (inv.status !== "paid") return { state: "due" };
      const line = inv.lines.data.find(
        (l) => l.type === "subscription" && !l.proration,
      );
      check(
        inv.amount_paid === b.amount &&
          line?.amount === b.amount &&
          line.period.end,
      );
      receipt = {
        ...receipt,
        sub: sub.id,
        until: line.period.end,
        time: inv.status_transitions.paid_at,
        reference: inv.id,
      };
    } else {
      const intent = s.payment_intent,
        c = intent?.latest_charge;
      check(
        intent?.status === "succeeded" &&
          intent.amount_received === b.amount &&
          intent.currency === "jmd" &&
          c?.paid &&
          c.captured,
      );
      if (c.amount_refunded || c.disputed) {
        await db("hold", { id: b.id });
        return { state: "review" };
      }
      if (b.kind === "sponsor")
        check(
          c.transfer &&
            id(intent.transfer_data?.destination) === b.destination &&
            intent.transfer_data.amount === b.amount - b.fee,
        );
      receipt = { ...receipt, time: c.created, reference: c.id };
    }
    return { state: (await db("paid", receipt)).state };
  }
  async function event(e) {
    let o = e.data.object,
      meta = o.metadata,
      invoice,
      charge;
    if (e.type.startsWith("invoice.")) {
      invoice = o.id;
      meta =
        o.subscription_details?.metadata ||
        o.parent?.subscription_details?.metadata;
    }
    if (e.type === "charge.dispute.created")
      charge = await stripe.charges.retrieve(id(o.charge));
    if (e.type === "transfer.reversed" && o.source_transaction)
      charge = await stripe.charges.retrieve(id(o.source_transaction));
    if (e.type === "charge.refunded") charge = o;
    if (charge) {
      meta = charge.metadata;
      if (charge.invoice)
        meta = (await stripe.invoices.retrieve(id(charge.invoice)))
          .subscription_details?.metadata;
    }
    if (meta?.flow !== flow || !isId(meta.due)) return false;
    const b = await db("lookup", { id: meta.due });
    if (charge) {
      check(b.session_id);
      const session = await sessions.retrieve(b.session_id);
      if (b.kind === "plan")
        check(
          charge.invoice &&
            id(
              (await stripe.invoices.retrieve(id(charge.invoice))).subscription,
            ) === id(session.subscription),
        );
      else check(id(session.payment_intent) === id(charge.payment_intent));
      await db("hold", { id: b.id, invoice: id(charge.invoice) });
    } else if (e.type === "customer.subscription.deleted") {
      await db("end", { id: b.id, sub: o.id });
    } else if (
      e.type.startsWith("checkout.session.") ||
      e.type === "invoice.paid" ||
      e.type === "invoice.payment_succeeded"
    ) {
      if (!b.session_id) throw Error("Pending attachment");
      if (!invoice && o.id !== b.session_id) return true;
      await sync(b, invoice);
    }
    return true;
  }
  async function action(actor, body) {
    check(isId(actor));
    const { op, org, offer, jmd, ref } = body;
    const args = { actor, org, offer };
    if (["desk", "enroll", "plan"].includes(op)) check(isId(org));
    if (op === "enroll" || op === "sponsor")
      check(body.accept === "jm-1" && isId(offer));
    if (op === "plan") check(body.accept === "jm-1");
    if (op === "sponsor") {
      check(Number.isInteger(jmd) && jmd >= 100 && jmd <= 999999);
      return open(await db(op, { actor, offer, jmd }));
    }
    if (op === "desk") {
      const snapshot = await db("desk", args);
      const plan = snapshot.bills.find(
        (x) => x.kind === "plan" && ["due", "paid"].includes(x.state),
      );
      if (plan && !snapshot.active) {
        const row = await db("lookup", { actor, id: plan.id });
        if (row.session_id) {
          try {
            await sync(row);
          } catch {
            return { result: snapshot };
          }
          return { result: await db("desk", args) };
        }
      }
      return { result: snapshot };
    }
    if (op === "plan") return open(await db(op, args));
    if (["mine", "sponsors", "founder", "enroll"].includes(op))
      return { result: await db(op, args) };
    check(isId(ref));
    const b = await db("lookup", { id: ref, actor });
    if (op === "sync") return sync(b);
    if (op === "pay") {
      check(["lead", "booking"].includes(b.kind));
      return open(b);
    }
    if (op === "cancel") {
      check(b.kind === "plan" && b.sub && body.accept === "cancel");
      await stripe.subscriptions.update(b.sub, { cancel_at_period_end: true });
      await db("canceling", { id: b.id, sub: b.sub });
      return { state: "canceling" };
    }
    throw Error("Unknown operation");
  }
  return { action, event, sync };
}
let instance;
function live() {
  return (instance ??= service(
    new (require("stripe"))(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2024-06-20",
    }),
  ));
}
module.exports = { service, live };
