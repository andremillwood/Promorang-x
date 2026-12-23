const Stripe = require("stripe");
const home = "https://promorang.co";
const rates = { fee: 300, commission: 500, pack: 100000 };
const flow = "acquisition_v1";
async function ledger(op, d) {
  const { data, error } = await require("../lib/supabase").supabase.rpc(
    "ticket_billing",
    { op, d },
  );
  if (error) throw new Error(error.message);
  return data;
}
function service(stripe, db = ledger) {
  const change = (b, op, data = {}) => db(op, { bill: b.id, ...data });
  async function ready(id) {
    const account = await stripe.accounts.retrieve(id);
    return (
      account.payouts_enabled && account.capabilities?.transfers === "active"
    );
  }
  async function settle(b, charge) {
    if (b.status !== "paid") return;
    const balance = charge.balance_transaction;
    if (!balance?.amount || !balance.currency)
      throw Error("Awaiting balance transaction");
    const split = {
      organizer: b.amount - b.fee - b.commission,
      promoter: b.commission,
    };
    for (const role of ["organizer", "promoter"]) {
      const key = role + "_transfer";
      if (!split[role] || b[key]) continue;
      const amount = Math.round((balance.amount * split[role]) / b.amount);
      if (!amount) throw Error("Amount below transfer minimum");
      const metadata = { flow, bill: b.id, role };
      // Stripe may prune idempotency keys. Recover an accepted transfer before retrying.
      const group = "ticket_" + b.id;
      const prior = await stripe.transfers.list({
        transfer_group: group,
        limit: 10,
      });
      let transfer = prior.data.find((t) => t.metadata?.role === role);
      if (!transfer)
        transfer = await stripe.transfers.create(
          {
            amount,
            currency: balance.currency,
            destination: b[role],
            source_transaction: charge.id,
            transfer_group: group,
            metadata,
          },
          { idempotencyKey: group + "_" + role },
        );
      if (
        transfer.reversed ||
        transfer.amount !== amount ||
        transfer.destination !== b[role]
      )
        throw Error("Review transfer");
      b = await change(b, "record", { [key]: transfer.id });
    }
  }
  async function sync(b) {
    if (!["open", "paid"].includes(b.status)) return b.status;
    const session = await stripe.checkout.sessions.retrieve(b.session_id, {
      expand: ["payment_intent.latest_charge.balance_transaction"],
    });
    if (
      session.metadata?.bill !== b.id ||
      session.metadata.flow !== flow ||
      session.currency !== "jmd" ||
      session.amount_total !== b.amount
    )
      throw Error("Checkout mismatch");
    if (session.status === "expired" && b.status === "open") {
      await change(b, "expire");
      return "expired";
    }
    if (session.payment_status !== "paid") return "open";
    const charge = session.payment_intent?.latest_charge;
    if (
      !charge?.paid ||
      !charge.captured ||
      charge.amount !== b.amount ||
      charge.currency !== "jmd"
    )
      throw Error("Unconfirmed charge");
    if (charge.amount_refunded || charge.disputed) {
      await change(b, "hold");
      return "review";
    }
    b = await change(b, "paid", {
      session: session.id,
      charge: charge.id,
      amount: session.amount_total,
    });
    await settle(b, charge);
    return "paid";
  }
  async function checkout(b) {
    if (b.status === "opening") {
      const back =
        home +
        (b.request_id ? "/participate/" + b.offer : "/merchant/acquisition");
      const metadata = { flow, bill: b.id };
      let session;
      try {
        for (const id of [b.organizer, b.promoter].filter(Boolean))
          if (!(await ready(id))) throw Error("Recipient not ready");
      } catch (e) {
        if (e.message === "Recipient not ready") await change(b, "expire");
        throw e;
      }
      const until = Math.floor(Date.parse(b.created) / 1000) + 3600;
      if (until <= Date.now() / 1000 + 1800)
        throw Error("Reconciliation pending");
      session = await stripe.checkout.sessions.create(
        {
          mode: "payment",
          payment_method_types: ["card"],
          metadata,
          payment_intent_data: { metadata, transfer_group: "ticket_" + b.id },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: "jmd",
                unit_amount: b.amount,
                product_data: {
                  name: b.request_id
                    ? "PROMORANG admission · " + b.offer.slice(0, 8)
                    : "100 additional complimentary passes",
                },
              },
            },
          ],
          expires_at: until,
          success_url: back + "?billing=" + b.id,
          cancel_url: back + "?billing=" + b.id,
        },
        { idempotencyKey: "checkout_" + b.id },
      );
      b = await change(b, "attach", { session: session.id });
    }
    const session = await stripe.checkout.sessions.retrieve(b.session_id);
    if (session.status !== "open") return { status: await sync(b) };
    return { url: session.url };
  }
  async function action(actor, body) {
    const { op, org, offer, request, bill, recipient, country } = body;
    const p = {
      actor,
      org: org || null,
      offer,
      request,
      bill,
      recipient,
      ...rates,
    };
    if (op === "country") return { listed: await route(country) };
    if (op === "onboard" || op === "profile") {
      let rec = await db("recipient", p);
      if (op === "profile")
        return {
          recipient: rec?.id,
          ready: !!rec && (await ready(rec.account)),
        };
      if (!rec) {
        if (!/^[A-Z]{2}$/.test(country)) throw Error("Country required");
        const account = await stripe.accounts.create(
          {
            type: "express",
            country,
            capabilities: { transfers: { requested: true } },
            metadata: { actor, org: org || "" },
          },
          { idempotencyKey: "acquisition_account_" + (org || actor) },
        );
        rec = await db("register", { ...p, account: account.id });
      }
      const back = home + (org ? "/merchant/acquisition" : "/my-requests");
      const link = await stripe.accountLinks.create({
        account: rec.account,
        type: "account_onboarding",
        refresh_url: back,
        return_url: back,
      });
      return { url: link.url };
    }
    if (op === "link" || op === "summary") return { result: await db(op, p) };
    if (op === "sync")
      return { status: await sync(await db("find", { bill, actor })) };
    if (op === "pack" || op === "ticket") return checkout(await db(op, p));
    throw Error("Unknown operation");
  }
  async function event(e) {
    const obj = e.data.object;
    let info = obj.metadata;
    if (e.type === "charge.dispute.created")
      info = (await stripe.charges.retrieve(obj.charge)).metadata;
    if (info?.flow !== flow || !info.bill) return false;
    const b = await db("find", { bill: info.bill });
    if (
      e.type === "charge.refunded" ||
      e.type === "charge.dispute.created" ||
      e.type === "transfer.reversed"
    ) {
      await change(b, "hold");
    } else if (e.type.startsWith("checkout.session.")) {
      if (obj.id !== b.session_id) throw Error("Checkout not attached");
      await sync(b);
    }
    return true;
  }
  async function retry() {
    const due = await db("due", {});
    let failed = 0;
    for (const b of due) {
      try {
        await change(b, "touch");
        if (b.status !== "opening") await sync(b);
        else if (Date.now() - Date.parse(b.created) > 3700000) {
          // No checkout URL is returned to a buyer before the session is attached.
          await change(b, "expire");
        }
      } catch {
        failed++;
      }
    }
    return { checked: due.length, failed };
  }
  async function route(country, account) {
    if (!/^[A-Z]{2}$/.test(country)) throw Error("Country required");
    const platform = account || (await stripe.accounts.retrieve());
    const spec = await stripe.countrySpecs.retrieve(platform.country);
    return spec.supported_transfer_countries?.includes(country) ?? null;
  }
  async function status() {
    const a = await stripe.accounts.retrieve();
    return {
      chargesEnabled: a.charges_enabled,
      jamaicaTransferListed: await route("JM", a).catch(() => null),
      payoutsEnabled: a.payouts_enabled,
      webhookConfigured: !!(
        process.env.WEBHOOK_SECRET_STRIPE || process.env.STRIPE_WEBHOOK_SECRET
      ),
    };
  }
  return { action, event, retry, sync, status };
}
let instance;
function live() {
  if (!instance) instance = service(new Stripe(process.env.STRIPE_SECRET_KEY));
  return instance;
}
module.exports = { service, live, rates };
