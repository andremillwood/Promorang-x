import { trackGrowthEvent } from "@/lib/marketing-attribution";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
export const actions: Record<string, string> = {
  paid: "Reserve a paid ticket",
  ticket: "Claim complimentary admission",
  gate: "Request pay-at-gate access",
  rsvp: "RSVP",
  table: "Request a table",
  hotel: "Request a stay",
  appointment: "Request an appointment",
  quote: "Request a quote",
  callback: "Request a callback",
  purchase: "Verify a purchase",
  sample: "Claim a sample",
  coupon: "Claim a coupon",
};
export async function run<T>(op: string, d: object) {
  const { data, error } = await supabase.rpc(
    "acquisition_action" as never,
    { op, d } as never,
  );
  if (error)
    throw new Error(
      error.code === "23505"
        ? "This record already exists. Check the existing submission."
        : error.code === "P0001"
          ? error.message
          : "Unable to process this request. Check the fields and try again.",
    );
  return data as T;
}
export const field =
  "block my-2 rounded-lg border bg-background p-3 w-full text-foreground";
export const panel =
  "rounded-2xl border bg-card text-card-foreground p-5 space-y-3";
type Item = {
  id: string;
  title: string;
  unavailable?: boolean;
  kind: string;
  business: string;
  price_jmd: number;
  outlet: string;
  ends: string;
};
type LinkStats = {
  id: string;
  rate: number | null;
  disabled: boolean;
  submitted: number;
  completed: number;
  credit: number;
};
type Partner = LinkStats & { label: string; review: string[] };
type Result = LinkStats & {
  offer: string;
  title: string;
  closed: boolean;
  ends: string;
  approved: number;
};
const button =
  "inline-flex min-h-11 items-center rounded-xl bg-orange-400 px-4 font-semibold text-black disabled:opacity-50";
const direct = (id: string) => "/participate/" + id;

function useAction(refresh: () => void) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function act(op: string, d: object, message = "Saved") {
    setBusy(true);
    setNotice("");
    try {
      await run(op, d);
      refresh();
      setNotice(message);
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, act, notice };
}

export function StartAction({ kind, offer }: { kind: string; offer: string }) {
  async function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const params = new URLSearchParams();
    const source = new URLSearchParams(location.search);
    for (const key of ["channel", "ref", "partner"])
      if (source.get(key)) params.set(key, source.get(key)!);
    new FormData(e.currentTarget).forEach((v, k) => params.set(k, String(v)));
    const next = location.pathname + "?" + params;
    await Promise.race([
      trackGrowthEvent({
        eventName: "cta_clicked",
        journey: "participant",
        stage: "acquired",
        entityType: "acquisition_offer",
        entityId: offer,
        properties: { action: kind, destination: direct(offer) },
      }),
      new Promise((resolve) => setTimeout(resolve, 300)),
    ]);
    location.assign("/auth?role=participant&next=" + encodeURIComponent(next));
  }
  return (
    <form onSubmit={start} className="space-y-3">
      {["table", "hotel", "appointment"].includes(kind) && (
        <>
          <label>
            Requested date
            <input className={field} name="arrival" type="date" required />
          </label>
          {kind === "hotel" ? (
            <label>
              Check out
              <input className={field} name="departure" type="date" required />
            </label>
          ) : (
            <label>
              Time at venue
              <input className={field} name="slot" type="time" required />
            </label>
          )}
        </>
      )}
      <p className="text-sm">
        Sign in or create an account to confirm your details and retrieve your
        request later. Nothing is reserved until you submit.
      </p>
      <button className={button}>{actions[kind]}</button>
    </form>
  );
}

export function Board({ following = false }: { following?: boolean }) {
  const { session } = useAuth();
  const [filter, setFilter] = useState("");
  const q = useQuery({
    queryKey: ["live-actions", following, session?.user.id],
    enabled: !following || !!session,
    queryFn: () => run<Item[]>(following ? "following" : "board", {}),
  });
  if (following && q.isSuccess && !q.data?.length) return null;
  const list = (q.data || []).filter((x) => !filter || x.kind === filter);
  const Container = following ? "section" : "main";
  return (
    <Container className="mx-auto max-w-3xl p-5 space-y-4">
      {following ? (
        <h2 className="font-bold">New from businesses you follow</h2>
      ) : (
        <>
          <h1 className="text-3xl font-bold">Tickets, bookings and offers</h1>
          <nav className="flex flex-wrap gap-4 underline">
            <a href="/discover">Discover</a>
            <a href="/my-requests">My tickets and requests</a>
            <a href="/my-distribution">My referral links</a>
            <a href="/merchant/acquisition">Publish</a>
          </nav>
          <select
            aria-label="Filter by action"
            className={field}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">All actions</option>
            {Object.entries(actions).map(([k, v]) => (
              <option value={k} key={k}>
                {v}
              </option>
            ))}
          </select>
        </>
      )}
      {q.isLoading && <p>Loading…</p>}
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.isSuccess && !list.length && (
        <p>
          No matching offers right now.{" "}
          <a className="underline" href="/discover/moments">
            Browse upcoming events
          </a>
        </p>
      )}
      {list.map((x) => (
        <a
          key={x.id}
          href={
            direct(x.id) + "?channel=" + (following ? "following" : "board")
          }
          className={"block " + panel}
        >
          <p>
            {x.business} · {x.outlet}
          </p>
          <h2 className="text-xl font-bold">{x.title}</h2>
          <p>Closes {new Date(x.ends).toLocaleString()}</p>
          <span className={button}>
            {actions[x.kind]}{" "}
            {x.price_jmd ? " · J$" + x.price_jmd.toLocaleString() : ""} →
          </span>
        </a>
      ))}
    </Container>
  );
}

export function MomentActions({
  id,
  fallback = null,
}: {
  id: string;
  fallback?: React.ReactNode;
}) {
  const q = useQuery({
    queryKey: ["moment-actions", id],
    queryFn: () => run<Item[]>("moment_actions", { moment: id }),
    retry: false,
    enabled: /^[0-9a-f-]{36}$/i.test(id),
  });
  if (q.isLoading) return <p role="status">Checking access…</p>;
  if (q.error)
    return (
      <button className="underline" onClick={() => void q.refetch()}>
        Unable to check access. Retry
      </button>
    );
  if (!q.data?.length) return <>{fallback}</>;
  return (
    <div className="space-y-2">
      {q.data.map((x) => (
        <a
          key={x.id}
          className={button + " w-full"}
          href={direct(x.id) + "?channel=moment"}
        >
          {x.unavailable ? "Closed to new requests" : actions[x.kind]} ·{" "}
          {x.title} {x.price_jmd ? "J$" + x.price_jmd : ""} →
        </a>
      ))}
    </div>
  );
}

export function ParticipantNext({
  item,
  active,
  refresh,
}: {
  item: Item & {
    listed: boolean;
    following: boolean;
    closed: boolean;
    remaining: number;
  };
  active: boolean;
  refresh: () => void;
}) {
  const { busy, act, notice } = useAction(refresh);
  return (
    <div className="space-y-3 text-sm">
      {active &&
        item.listed &&
        !item.closed &&
        item.remaining > 0 &&
        Date.parse(item.ends) > Date.now() && (
          <a
            className="block underline"
            href={
              "https://wa.me/?text=" +
              encodeURIComponent(
                item.title +
                  " " +
                  location.origin +
                  direct(item.id) +
                  "?channel=friend",
              )
            }
          >
            Invite friends with the public link
          </a>
        )}
      {active && (
        <a href="/my-requests" className="block underline">
          My tickets and requests →
        </a>
      )}
      {(active || item.following) && (
        <button
          disabled={busy}
          className="underline"
          onClick={() =>
            act("follow", {
              offer: item.id,
              enabled: item.following ? "no" : "yes",
            })
          }
        >
          {item.following ? "Stop following" : "Show new offers from"}{" "}
          {item.business} in My requests
        </button>
      )}
      {item.listed &&
        !item.closed &&
        item.remaining > 0 &&
        Date.parse(item.ends) > Date.now() && (
          <details>
            <summary className="cursor-pointer">Promote this offer</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void act(
                  "apply",
                  {
                    offer: item.id,
                    label: new FormData(e.currentTarget).get("label"),
                  },
                  "Check My referral links for approval and terms.",
                );
              }}
            >
              <label>
                Partner name agreed with the organizer
                <input
                  required
                  minLength={2}
                  maxLength={40}
                  name="label"
                  className={field}
                />
              </label>
              <button disabled={busy} className="underline">
                Request a referral link
              </button>{" "}
              · <a href="/my-distribution">My referral links</a>
            </form>
          </details>
        )}
      <p role="status">{notice}</p>
    </div>
  );
}

export function PartnerDesk({
  item,
  actor,
  refresh,
}: {
  item: Item & { listed: boolean; moment_id?: string };
  actor?: string;
  refresh: () => void;
}) {
  const offer = item.id;
  const q = useQuery({
    queryKey: ["partners", actor, offer],
    queryFn: () => run<Partner[]>("partners", { offer }),
    gcTime: 0,
  });
  const { busy, act, notice } = useAction(() => {
    void q.refetch();
    refresh();
  });
  return (
    <details className="rounded-xl border p-4 space-y-3">
      <summary className="cursor-pointer font-semibold">
        Public listing and partner approvals
      </summary>
      <form
        key={String(item.listed) + item.moment_id}
        onSubmit={(e) => {
          e.preventDefault();
          void act("publish", {
            offer,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        }}
      >
        <label>
          <input
            type="checkbox"
            name="listed"
            value="yes"
            defaultChecked={item.listed}
          />{" "}
          Show publicly and accept partner requests
        </label>
        <label className="block">
          Optional public Moment ID owned by this business
          <input
            name="moment"
            className={field}
            defaultValue={item.moment_id || ""}
          />
        </label>
        <button className={button} disabled={busy}>
          Update listing
        </button>
      </form>
      <p className="text-sm">
        Verify the partner and link ID independently. Agree the fee per
        completion in whole JMD before approval. Approve credits only after
        reconciling evidence and funding. Credits record decisions without
        moving money.
      </p>
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.data?.map((l) => (
        <div className="border-t py-3 space-y-2" key={l.id}>
          <strong>{l.label}</strong>
          <small className="block break-all">{l.id}</small>
          <p>
            {l.submitted} requests · {l.completed} completed · J${l.credit}{" "}
            approved
          </p>
          {!l.disabled && l.rate === null && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void act("approve", {
                  offer,
                  link: l.id,
                  rate: new FormData(e.currentTarget).get("rate"),
                });
              }}
            >
              <label>
                JMD per verified completion
                <input
                  className={field}
                  name="rate"
                  type="number"
                  min="0"
                  max="1000000"
                  required
                />
              </label>
              <button className={button} disabled={busy}>
                Approve rate and link
              </button>
            </form>
          )}
          {l.disabled ? (
            <p>Link disabled</p>
          ) : (
            <button
              disabled={busy}
              className="underline"
              onClick={() => void act("disable", { offer, link: l.id })}
            >
              Disable link
            </button>
          )}
          {l.review.map((request) => (
            <button
              key={request}
              disabled={busy}
              className="block break-all text-left underline"
              onClick={() => {
                if (
                  window.confirm(
                    "Record J$" + l.rate + " credit for " + request + "?",
                  )
                )
                  void act("credit", { offer, link: l.id, request });
              }}
            >
              Approve J${l.rate} for request {request}
            </button>
          ))}
        </div>
      ))}
      <p role="status">{notice}</p>
    </details>
  );
}

export function Portfolio({ actor }: { actor?: string }) {
  const q = useQuery({
    queryKey: ["portfolio", actor],
    enabled: !!actor,
    queryFn: () => run<Result[]>("portfolio", {}),
    gcTime: 0,
  });
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-3xl font-bold">My referral links</h1>
      <p>
        Request a link under “Promote this offer”. Share only after approval.
        Credits require review and do not confirm payment.
      </p>
      <a href="/opportunities" className="underline">
        Find an opportunity →
      </a>
      {q.isLoading && <p>Loading…</p>}
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.data?.map((x) => {
        const url =
          location.origin +
          direct(x.offer) +
          "?channel=partner&partner=" +
          x.id;
        return (
          <article className={panel} key={x.id}>
            <h2 className="font-bold">{x.title}</h2>
            <small className="block break-all">Link ID {x.id}</small>
            <p>
              {x.submitted} submitted · {x.completed} completed · {x.approved}{" "}
              approved · J${x.credit} credit
            </p>
            {x.disabled || x.closed || Date.parse(x.ends) <= Date.now() ? (
              <p>Inactive</p>
            ) : x.rate === null ? (
              <p>Awaiting approval</p>
            ) : (
              <>
                <p>J${x.rate} per approved completion</p>
                <QRCodeSVG value={url} size={160} marginSize={4} />
                <a className="block break-all underline" href={url}>
                  {url}
                </a>
                <a
                  className={button}
                  href={
                    "https://wa.me/?text=" +
                    encodeURIComponent(x.title + " " + url)
                  }
                >
                  Share via WhatsApp
                </a>
              </>
            )}
          </article>
        );
      })}
    </main>
  );
}

type Proposal = {
  id: string;
  state: string;
  objective: string;
  budget: number;
  title: string;
  sponsor: string;
  host: string;
  incoming: boolean;
  completed: number | null;
};
export function Sponsors({ actor }: { actor?: string }) {
  const q = useQuery({
    queryKey: ["sponsor-reports", actor],
    enabled: !!actor,
    queryFn: () => run<Proposal[]>("reports", {}),
    gcTime: 0,
  });
  const businesses = useQuery({
    queryKey: ["businesses", actor],
    enabled: !!actor,
    queryFn: () => run<{ id: string; name: string }[]>("businesses", {}),
  });
  const inventory = useQuery({
    queryKey: ["live-actions", false, actor],
    queryFn: () => run<Item[]>("board", {}),
  });
  const { act, busy, notice } = useAction(() => void q.refetch());
  return (
    <main className="mx-auto max-w-2xl p-5 space-y-5">
      <h1 className="text-3xl font-bold">Sponsor an opportunity</h1>
      <p>
        Propose a budget and an outcome to a host. Acceptance shares aggregate
        completions for requests made from that point onward. Agree funding and
        fulfilment separately. No money moves here.
      </p>
      {businesses.data?.length === 0 && (
        <a href="/business/start" className="underline">
          Set up a business to propose sponsorship
        </a>
      )}
      {businesses.data?.length ? (
        <form
          className={panel}
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              "pitch",
              Object.fromEntries(new FormData(e.currentTarget)),
              "Proposal sent to the host inbox.",
            );
          }}
        >
          <label>
            Your organization
            <select name="sponsor" className={field}>
              {businesses.data.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Opportunity
            <select required name="offer" className={field}>
              <option value="">Select a different organization's offer</option>
              {inventory.data?.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.business} · {x.title} · {actions[x.kind]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Outcome and terms
            <input
              className={field}
              name="objective"
              required
              minLength={5}
              maxLength={200}
              placeholder="e.g. 50 verified product trials at the store"
            />
          </label>
          <label>
            Proposed budget in JMD
            <input
              className={field}
              type="number"
              min="1"
              max="100000000"
              required
              name="budget"
            />
          </label>
          <button className={button} disabled={busy || !inventory.data?.length}>
            Submit proposal
          </button>
        </form>
      ) : null}
      <p role="status">{notice}</p>
      {inventory.data?.length === 0 && <p>No open listings to sponsor yet.</p>}
      {(q.error || inventory.error || businesses.error) && (
        <p role="alert">Could not load sponsorship data. Please refresh.</p>
      )}
      <h2 className="font-bold">Proposals and results</h2>
      {q.data?.map((x) => (
        <article className={panel} key={x.id}>
          <strong>
            {x.title} · {x.state}
          </strong>
          <p>
            {x.sponsor} → {x.host} · J${x.budget.toLocaleString()}
          </p>
          <p>{x.objective}</p>
          {x.completed !== null && (
            <p>
              {x.completed} verified completions since acceptance. Counts may
              overlap across sponsors.
            </p>
          )}
          {x.incoming && x.state === "pending" && (
            <div className="flex gap-4">
              {["accepted", "declined"].map((decision) => (
                <button
                  key={decision}
                  disabled={busy}
                  className={button}
                  onClick={() =>
                    void act("decide", { proposal: x.id, decision })
                  }
                >
                  {decision === "accepted"
                    ? "Accept and share counts"
                    : "Decline"}
                </button>
              ))}
            </div>
          )}
        </article>
      ))}
      <a href="/merchant/acquisition" className="underline">
        Open acquisition desk
      </a>
    </main>
  );
}
