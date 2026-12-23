import {useI18n} from "@/i18n/I18nContext";
import { useCommercialCopy } from "../lib/useCommercialCopy";
import { trackGrowthEvent } from "../lib/marketing-attribution";
import { Pay, PayoutSetup, BillingReturn, Revenue } from "./TicketBilling";
import { requestedKind, actions as supportedActions } from "../lib/commercial";
import { useSearchParams } from "react-router-dom";
import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
const actions: Record<string, string> = supportedActions;
type Offer = {
  id: string;
  business: string;
  kind: string;
  title: string;
  terms: string;
  brand: string;
  sku: string;
  outlet: string;
  ends: string;
  closed: boolean;
  price_jmd: number;
  capacity: number;
};
type Entry = {
  id: string;
  customer: string;
  source: string;
  contact: string;
  details: string;
  reference?: string;
  proof: string;
  credential: string;
  state: string;
  submitted: string;
  value_jmd: number | null;
};
async function run<T>(op: string, d: object) {
  const { data, error } = await supabase.rpc(
    "acquisition_action" as never,
    { op, d } as never,
  );
  if (error)
    throw new Error(
      error.code === "23505"
        ? "Receipt or payment reference already used"
        : error.code === "P0001"
          ? error.message
          : "Unable to process this request. Check the fields and try again.",
    );
  return data as T;
}
const field =
  "block my-2 rounded-lg border bg-background p-3 w-full text-foreground";
const panel = "rounded-2xl border bg-card text-card-foreground p-5 space-y-3";
function input(
  name: string,
  label: string,
  type = "text",
  maxLength = 100,
  required = true,
) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input
        className={field}
        name={name}
        type={type}
        maxLength={maxLength}
        required={required}
      />
    </label>
  );
}
export default function Acquisition() {
  const { session } = useAuth();
  const { offer } = useParams();
  const [params] = useSearchParams();
  const intent = offer ? "" : requestedKind(params.toString());
  if (location.pathname.replace(/\/$/, "") === "/my-requests")
    return <Wallet actor={session?.user.id} />;
  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-10">
      <header className="rounded-2xl bg-zinc-950 p-6 text-white">
        <p className="font-bold uppercase tracking-widest text-orange-400">
          Promorang
        </p>
        <h1 className="mt-3 text-3xl font-bold">
          {offer ? "Offer details" : "Customer acquisition"}
        </h1>
      </header>
      <BillingReturn actor={session?.user.id} />
      <Desk
        key={(session?.user.id || "guest") + offer + intent}
        intent={intent}
        actor={session?.user.id}
        offer={offer}
      />
    </main>
  );
}
function Desk({
  actor,
  offer,
  intent,
}: {
  actor?: string;
  offer?: string;
  intent: string;
}) {
  const copy = useCommercialCopy();
 const {t}=useI18n();
  const [org, setOrg] = useState("");
  const [selected, setSelected] = useState("");
  const [kind, setKind] = useState(intent || "ticket");
  const [published, setPublished] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const businesses = useQuery({
    queryKey: ["businesses", actor],
    enabled: !!actor && !offer,
    queryFn: () => run<{ id: string; name: string }[]>("businesses", {}),
  });
  const business = org || businesses.data?.[0]?.id;
  const list = useQuery({
    queryKey: ["acquisition", actor, business, offer],
    enabled: !!business || !!offer,
    queryFn: async () =>
      offer
        ? [await run<Offer>("view", { offer })]
        : run<Offer[]>("list", { org: business }),
  });
  const f = list.data?.find((x) => x && x.id === selected) || list.data?.[0];
  const entries = useQuery({
    queryKey: ["requests", actor, offer, f?.id],
    enabled: !!actor && !!f,
    queryFn: () => run<Entry[]>(offer ? "mine" : "inbox", { offer: f?.id }),
    gcTime: 0,
  });
  const rows = entries.data || [];
  const complete = rows.filter((x) => x.state === "completed");
  const active = rows.filter((x) => x.state !== "declined");
  async function save(op: string, d: object, form?: HTMLFormElement) {
    setBusy(true);
    setError("");
    try {
      const result = await run<Offer>(op, {
        offer: f?.id,
        org: business,
        ...d,
      });
      form?.reset();
      if (op === "create") {
        setSource("");
        setSelected(result.id);
        void trackGrowthEvent({
          eventName: "cta_clicked",
          journey: "commercial",
          stage: "activated",
          entityType: "acquisition_offer",
          entityId: result.id,
          idempotencyKey: "acquisition:create:" + result.id,
          properties: { kind, action: "offer_created" },
        });
        setPublished(true);
        setKind(intent || "ticket");
      }
      if (op === "create" || op === "close") await list.refetch();
      else await entries.refetch();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function submit(op: string) {
    return (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const form = e.currentTarget;
      const data = Object.fromEntries(new FormData(form));
      if (op === "create")
        data.ends = new Date(String(data.ends)).toISOString();
      if (op === "submit")
        data.source = (
          new URLSearchParams(location.search).get("ref") || "direct"
        ).slice(0, 60);
      void save(op, data, form);
    };
  }
  const pass = f && ["ticket", "sample", "coupon"].includes(f.kind);
  const sources = new Map<string, { total: number; completed: number }>();
  for (const row of rows) {
    const key = row.source || "direct";
    const summary = sources.get(key) || { total: 0, completed: 0 };
    summary.total++;
    if (row.state === "completed") summary.completed++;
    sources.set(key, summary);
  }
  const url =
    location.origin +
    "/participate/" +
    f?.id +
    "?ref=" +
    encodeURIComponent(source || "direct");
  const problem =
    error ||
    businesses.error?.message ||
    list.error?.message ||
    entries.error?.message;
  return (
    <>
      {problem && (
        <div
          role="alert"
          className="sticky top-16 z-10 rounded-xl bg-red-100 p-4 text-red-900"
        >
          {problem}
        </div>
      )}
      {!offer && (
        <>
          {businesses.data?.length === 0 && (
            <p>
              {copy(
                "You need owner or manager access to an active organization to publish.",
              )}{" "}
              <a className="underline" href="/contact?service=access">
                {copy("Request access")}
              </a>
              <a className="block underline mt-2" href={`/onboarding/brand?type=merchant&next=${encodeURIComponent(location.pathname+location.search)}`}>{t("activation.createWorkspace")}</a>
 <span className="block">
                {copy(
                  "Include your organization name and the email you use to sign in.",
                )}
              </span>
            </p>
          )}
          {business && (
            <>
              <label>
                Business
                <select
                  className={field}
                  value={business}
                  onChange={(e) => {
                    setSource("");
                    setOrg(e.target.value);
                    setPublished(false);
                    setSelected("");
                  }}
                >
                  {businesses.data?.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </label>
              <a
                className="block font-bold underline"
                href={"/business/billing?org=" + business}
              >
                {copy("Manage fees, sponsor listings and reports")}
              </a>
              <PayoutSetup
                key={business}
                org={business}
                actor={actor}
                expand={intent === "paid" && !published}
              />
              {published && selected === f?.id && (
                <p role="status" className={panel}>
                  {copy(
                    "Published. Share the link below and track responses by source.",
                  )}
                </p>
              )}
              <details
                key={business}
                className={panel}
                open={!published && (!!intent || !f)}
              >
                <summary className="cursor-pointer font-bold">
                  Create an offer
                </summary>
                <form onSubmit={submit("create")}>
                  <label>
                    Customer action
                    <select
                      className={field}
                      name="kind"
                      value={kind}
                      onChange={(e) => setKind(e.target.value)}
                    >
                      {Object.entries(actions).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                  {kind === "ticket" && (
                    <p>
                      {copy(
                        "Start with up to 100 complimentary passes. After publishing, add blocks of 100 for J$1,000 each.",
                      )}
                    </p>
                  )}
                  {kind === "paid" && (
                    <p>
                      {copy(
                        "Connect organizer payouts before sharing card checkout. Promorang takes 3% of card sales. An approved promoter link allocates another 5% on eligible sales. Direct payments are verified separately.",
                      )}
                    </p>
                  )}
                  {kind === "paid" && (
                    <label>
                      Ticket price in JMD
                      <input
                        className={field}
                        type="number"
                        min={1}
                        max={10000000}
                        name="price"
                        required
                      />
                    </label>
                  )}
                  {input("title", "Offer name")}
                  {input("outlet", "Location or service area")}
                  {["purchase", "sample", "coupon"].includes(kind) && (
                    <>
                      {input("brand", "Brand")}
                      {input("sku", "Product code or SKU", "text", 80)}
                    </>
                  )}
                  <label>
                    Terms, dates, benefit and fulfilment instructions
                    <textarea
                      className={field}
                      name="terms"
                      required
                      minLength={5}
                      maxLength={500}
                    />
                  </label>
                  <label>
                    Maximum claims or requests
                    <input
                      className={field}
                      type="number"
                      name="capacity"
                      min={1}
                      max={kind === "ticket" ? 100 : 5000}
                      required
                      defaultValue={100}
                    />
                  </label>
                  {input(
                    "ends",
                    "Claim deadline (local time)",
                    "datetime-local",
                  )}
                  <Button disabled={busy}>Publish offer</Button>
                </form>
              </details>
              {!!list.data?.length && (
                <label>
                  Manage offer
                  <select
                    className={field}
                    value={f?.id}
                    onChange={(e) => (
                      setSource(""),
                      setSelected(e.target.value)
                    )}
                  >
                    {list.data.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.title} · {actions[x.kind]}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          )}
        </>
      )}
      {(list.isLoading || businesses.isLoading) && <p>Loading…</p>}
      {offer && list.isSuccess && !f && <p>Offer unavailable.</p>}
      {f && (
        <section className={panel} key={f.id}>
          <p className="font-semibold text-orange-600">
            {f.business} · {f.outlet}
          </p>
          <h2 className="text-2xl font-bold">{f.title}</h2>
          {f.kind === "paid" && (
            <p>
              J${f.price_jmd.toLocaleString()} per ticket. Reserve first, then
              select Pay by card below. The QR ticket is issued after Stripe
              confirms payment. For direct payments wait for the organizer to
              accept and verify funds.
            </p>
          )}
          {!offer && f.kind === "paid" && (
            <p>
              Confirmed collections J$
              {rows
                .reduce((n, x) => n + Number(x.value_jmd || 0), 0)
                .toLocaleString()}{" "}
              · {rows.filter((x) => x.state === "issued").length} awaiting entry
            </p>
          )}
          <p>
            {f.brand} {f.sku}
          </p>
          <p className="whitespace-pre-wrap">{f.terms}</p>
          <p>Claims close {new Date(f.ends).toLocaleString()}</p>
          {!offer && (
            <>
              {["paid", "ticket"].includes(f.kind) && (
                <Revenue
                  key={f.id}
                  actor={actor}
                  kind={f.kind}
                  capacity={f.capacity}
                  offer={f.id}
                  onLink={setSource}
                />
              )}
              <label>
                Distribution source
                <input
                  className={field}
                  value={source}
                  maxLength={60}
                  placeholder="e.g. crew-01"
                  onChange={(e) => setSource(e.target.value)}
                />
              </label>
              <a className="block break-all underline" href={url}>
                {url}
              </a>
              <a
                href={
                  "https://wa.me/?text=" +
                  encodeURIComponent(f.title + " " + url)
                }
                className="font-semibold text-orange-600"
              >
                Share via WhatsApp ↗
              </a>
              <p>
                {active.length} / {f.capacity} claimed or requested ·{" "}
                {complete.length} completed ·{" "}
                {complete.length -
                  new Set(complete.map((x) => x.customer)).size}{" "}
                repeat completions
              </p>
              <p>
                Reported value J$
                {complete
                  .reduce((sum, x) => sum + Number(x.value_jmd || 0), 0)
                  .toLocaleString()}
              </p>
              <details>
                <summary>Results by referral link</summary>
                {Array.from(sources, ([name, stats]) => (
                  <p key={name}>
                    {name} · {stats.completed} completed / {stats.total}{" "}
                    submitted
                  </p>
                ))}
              </details>
              <Button variant="outline" onClick={() => entries.refetch()}>
                Refresh inbox
              </Button>
              {!f.closed && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() =>
                    confirm("Stop new requests permanently?") &&
                    save("close", {})
                  }
                >
                  Stop claims
                </Button>
              )}
              {(pass || f.kind === "paid") && (
                <form onSubmit={submit("scan")}>
                  {input(
                    "code",
                    "Scan QR with a keyboard scanner or paste credential",
                  )}
                  <Button disabled={busy}>Redeem once</Button>
                </form>
              )}
            </>
          )}
          {offer &&
            (f.closed || Date.parse(f.ends) <= Date.now() ? (
              <p>Closed to new requests.</p>
            ) : !actor ? (
              <a
                className="underline"
                href={
                  "/auth?next=" +
                  encodeURIComponent(location.pathname + location.search)
                }
              >
                Sign in to continue
              </a>
            ) : (
              entries.isSuccess &&
              !active.some(
                (x) => f.kind !== "purchase" || x.state !== "completed",
              ) && (
                <form onSubmit={submit("submit")} className="space-y-4">
                  {input("contact", "Email or phone")}
                  {f.kind === "purchase" &&
                    input("proof", "Receipt number", "text", 60)}
                  {["table", "hotel", "appointment"].includes(f.kind) && (
                    <>
                      {input("arrival", "Requested date", "date")}
                      {f.kind === "hotel"
                        ? input("departure", "Departure date", "date")
                        : input("slot", "Local time at venue", "time")}
                      <label>
                        Party size
                        <input
                          className={field}
                          type="number"
                          name="party"
                          min={1}
                          max={100}
                          required
                          defaultValue={1}
                        />
                      </label>
                    </>
                  )}
                  {f.kind === "quote" &&
                    input(
                      "details",
                      "Product and preferred callback time. Exclude sensitive information.",
                      "text",
                      300,
                    )}
                  {!pass && (
                    <p>
                      Subject to business review. No payment or guaranteed
                      admission.
                    </p>
                  )}
                  <label className="block">
                    <input
                      type="checkbox"
                      name="consent"
                      value="yes"
                      required
                    />{" "}
                    I agree to share my details with {f.business} for this
                    request and related follow-up.
                  </label>
                  <Button disabled={busy}>{actions[f.kind]}</Button>
                </form>
              )
            ))}
          {rows.map((x) => (
            <article className="space-y-2 border-t py-4 break-words" key={x.id}>
              <strong className="uppercase">{x.state}</strong> ·{" "}
              {new Date(x.submitted).toLocaleString()}
              <p>
                {x.contact} · {x.details} {x.proof} {x.reference} · {x.source}
              </p>
              {offer &&
                f.kind === "paid" &&
                ["pending", "accepted", "checkout"].includes(x.state) && (
                  <Pay
                    label={"Pay by card · J$" + f.price_jmd.toLocaleString()}
                    data={{ op: "ticket", offer: f.id, request: x.id }}
                  />
                )}
              {offer && x.credential && x.state === "issued" && (
                <>
                  <QRCodeSVG value={x.credential} size={190} marginSize={4} />
                  <code className="break-all">{x.credential}</code>
                  <p>Keep this pass private. Save this page to return.</p>
                </>
              )}
              {!offer && ["pending", "accepted"].includes(x.state) && (
                <form
                  onSubmit={submit(
                    f.kind === "paid" && x.state === "accepted"
                      ? "collect"
                      : "review",
                  )}
                >
                  <input type="hidden" name="request" value={x.id} />
                  <input
                    type="hidden"
                    name="state"
                    value={x.state === "pending" ? "accepted" : "completed"}
                  />
                  {x.state === "accepted" &&
                    f.kind === "paid" &&
                    input(
                      "reference",
                      "Verified payment reference (no card details)",
                      "text",
                      60,
                    )}
                  {x.state === "accepted" &&
                    f.kind !== "paid" &&
                    input(
                      "value",
                      "Confirmed sale value in JMD, if applicable",
                      "number",
                      12,
                      false,
                    )}
                  <Button disabled={busy}>
                    {x.state === "pending"
                      ? "Accept request"
                      : f.kind === "paid"
                        ? "Confirm funds received and issue ticket"
                        : "Confirm completion"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      save("review", { request: x.id, state: "declined" })
                    }
                  >
                    Decline
                  </Button>
                </form>
              )}
            </article>
          ))}
        </section>
      )}
    </>
  );
}

function Wallet({ actor }: { actor?: string }) {
  const items = useQuery({
    queryKey: ["acquisition-wallet", actor],
    enabled: !!actor,
    gcTime: 0,
    queryFn: () =>
      run<
        {
          id: string;
          offer: string;
          title: string;
          business: string;
          state: string;
        }[]
      >("wallet", {}),
  });
  return (
    <main className="mx-auto max-w-2xl p-6 space-y-4">
      <a href="/vault">← Vault</a>
      <h1 className="text-3xl font-bold">Tickets and requests</h1>
      <PayoutSetup
        actor={actor}
        expand={
          new URLSearchParams(location.search).get("setup") === "promoter"
        }
      />
      {items.isLoading && <p>Loading…</p>}
      {items.error && <p role="alert">{items.error.message}</p>}
      {items.data?.length === 0 && (
        <p>Your claims and bookings will appear here.</p>
      )}
      {items.data?.map((x) => (
        <a
          key={x.id}
          className={"block " + panel}
          href={"/participate/" + x.offer}
        >
          <strong>{x.title}</strong>
          <p>
            {x.business} · {x.state} →
          </p>
        </a>
      ))}
    </main>
  );
}
