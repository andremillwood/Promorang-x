import { useLocalizedText, translate as localizedText } from "@/i18n/I18nContext";
import type { TranslationKey } from "@/i18n/translations";
import { trackGrowthEvent } from "@/lib/marketing-attribution";
import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
export const actions: Record<string, string> = {
  paid: "growth.reserve-a-paid-ticket",
  ticket: "growth.claim-complimentary-admission",
  gate: "growth.request-pay-at-gate-access",
  rsvp: "growth.rsvp",
  table: "growth.request-a-table",
  hotel: "growth.request-a-stay",
  appointment: "growth.request-an-appointment",
  quote: "growth.request-a-quote",
  callback: "growth.request-a-callback",
  purchase: "growth.verify-a-purchase",
  sample: "growth.claim-a-sample",
  coupon: "growth.claim-a-coupon",
};
export async function run<T>(op: string, d: object) {
  const { data, error } = await supabase.rpc(
    "acquisition_action" as never,
    { op, d } as never,
  );
  if (error)
    throw new Error(
      error.code === "23505"
        ? localizedText("growth.this-record-already-exists-check-the-existing-submissio")
        : error.code === "P0001"
          ? error.message
          : localizedText("growth.unable-to-process-this-request-check-the-fields-and-try"),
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
  const localizedText = useLocalizedText();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  async function act(op: string, d: object, message?: string) {
    setBusy(true);
    setNotice("");
    try {
      await run(op, d);
      refresh();
      setNotice(message ?? localizedText("growth.saved"));
    } catch (e) {
      setNotice((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return { busy, act, notice };
}

export function StartAction({ kind, offer }: { kind: string; offer: string }) {
  const localizedText = useLocalizedText();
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
          <label>{localizedText("growth.requested-date")}<input className={field} name="arrival" type="date" required />
          </label>
          {kind === "hotel" ? (
            <label>{localizedText("growth.check-out")}<input className={field} name="departure" type="date" required />
            </label>
          ) : (
            <label>{localizedText("growth.time-at-venue")}<input className={field} name="slot" type="time" required />
            </label>
          )}
        </>
      )}
      <p className="text-sm">{localizedText("growth.sign-in-or-create-an-account-to-confirm-your-details-an")}</p>
      <button className={button}>{localizedText(actions[kind] as TranslationKey)}</button>
    </form>
  );
}

export function Board({ following = false }: { following?: boolean }) {
  const localizedText = useLocalizedText();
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
        <h2 className="font-bold">{localizedText("growth.new-from-businesses-you-follow")}</h2>
      ) : (
        <>
          <h1 className="text-3xl font-bold">{localizedText("growth.tickets-bookings-and-offers")}</h1>
          <nav className="flex flex-wrap gap-4 underline">
            <a href="/discover">{localizedText("growth.discover")}</a>
            <a href="/my-requests">{localizedText("growth.my-tickets-and-requests")}</a>
            <a href="/my-distribution">{localizedText("growth.my-referral-links")}</a>
            <a href="/merchant/acquisition">{localizedText("growth.publish")}</a>
          </nav>
          <select
            aria-label={localizedText("growth.filter-by-action")}
            className={field}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">{localizedText("growth.all-actions")}</option>
            {Object.entries(actions).map(([k, v]) => (
              <option value={k} key={k}>
                {localizedText(v as TranslationKey)}
              </option>
            ))}
          </select>
        </>
      )}
      {q.isLoading && <p>{localizedText("growth.loading")}</p>}
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.isSuccess && !list.length && (
        <p>{localizedText("growth.no-matching-offers-right-now")}{" "}
          <a className="underline" href="/discover/moments">{localizedText("growth.browse-upcoming-events")}</a>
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
          <p>{localizedText("growth.closes")}{new Date(x.ends).toLocaleString()}</p>
          <span className={button}>
            {localizedText(actions[x.kind] as TranslationKey)}{" "}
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
  const localizedText = useLocalizedText();
  const q = useQuery({
    queryKey: ["moment-actions", id],
    queryFn: () => run<Item[]>("moment_actions", { moment: id }),
    retry: false,
    enabled: /^[0-9a-f-]{36}$/i.test(id),
  });
  if (q.isLoading) return <p role="status">{localizedText("growth.checking-access")}</p>;
  if (q.error)
    return (
      <button className="underline" onClick={() => void q.refetch()}>{localizedText("growth.unable-to-check-access-retry")}</button>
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
          {x.unavailable ? localizedText("growth.closed-to-new-requests") : localizedText(actions[x.kind] as TranslationKey)} ·{" "}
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
  const localizedText = useLocalizedText();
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
          >{localizedText("growth.invite-friends-with-the-public-link")}</a>
        )}
      {active && (
        <a href="/my-requests" className="block underline">{localizedText("growth.my-tickets-and-requests-88fd8")}</a>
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
          {localizedText(item.following ? "growth.follow-stop" : "growth.follow-start", {business:item.business})}
        </button>
      )}
      {item.listed &&
        !item.closed &&
        item.remaining > 0 &&
        Date.parse(item.ends) > Date.now() && (
          <details>
            <summary className="cursor-pointer">{localizedText("growth.promote-this-offer")}</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void act(
                  "apply",
                  {
                    offer: item.id,
                    label: new FormData(e.currentTarget).get("label"),
                  },
                  localizedText("growth.check-my-referral-links-for-approval-and-terms"),
                );
              }}
            >
              <label>{localizedText("growth.partner-name-agreed-with-the-organizer")}<input
                  required
                  minLength={2}
                  maxLength={40}
                  name="label"
                  className={field}
                />
              </label>
              <button disabled={busy} className="underline">{localizedText("growth.request-a-referral-link")}</button>{" "}
              · <a href="/my-distribution">{localizedText("growth.my-referral-links")}</a>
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
  const localizedText = useLocalizedText();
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
      <summary className="cursor-pointer font-semibold">{localizedText("growth.public-listing-and-partner-approvals")}</summary>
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
          />{" "}{localizedText("growth.show-publicly-and-accept-partner-requests")}</label>
        <label className="block">{localizedText("growth.optional-public-moment-id-owned-by-this-business")}<input
            name="moment"
            className={field}
            defaultValue={item.moment_id || ""}
          />
        </label>
        <button className={button} disabled={busy}>{localizedText("growth.update-listing")}</button>
      </form>
      <p className="text-sm">{localizedText("growth.verify-the-partner-and-link-id-independently-agree-the-")}</p>
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.data?.map((l) => (
        <div className="border-t py-3 space-y-2" key={l.id}>
          <strong>{l.label}</strong>
          <small className="block break-all">{l.id}</small>
          <p>
            {localizedText("growth.partner-stats", {submitted:l.submitted,completed:l.completed,credit:l.credit})}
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
              <label>{localizedText("growth.jmd-per-verified-completion")}<input
                  className={field}
                  name="rate"
                  type="number"
                  min="0"
                  max="1000000"
                  required
                />
              </label>
              <button className={button} disabled={busy}>{localizedText("growth.approve-rate-and-link")}</button>
            </form>
          )}
          {l.disabled ? (
            <p>{localizedText("growth.link-disabled")}</p>
          ) : (
            <button
              disabled={busy}
              className="underline"
              onClick={() => void act("disable", { offer, link: l.id })}
            >{localizedText("growth.disable-link")}</button>
          )}
          {l.review.map((request) => (
            <button
              key={request}
              disabled={busy}
              className="block break-all text-left underline"
              onClick={() => {
                if (
                  window.confirm(
                    localizedText("growth.confirm-credit",{rate:l.rate ?? 0,request}),
                  )
                )
                  void act("credit", { offer, link: l.id, request });
              }}
            >
              {localizedText("growth.approve-credit",{rate:l.rate ?? 0,request})}
            </button>
          ))}
        </div>
      ))}
      <p role="status">{notice}</p>
    </details>
  );
}

export function Portfolio({ actor }: { actor?: string }) {
  const localizedText = useLocalizedText();
  const q = useQuery({
    queryKey: ["portfolio", actor],
    enabled: !!actor,
    queryFn: () => run<Result[]>("portfolio", {}),
    gcTime: 0,
  });
  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-3xl font-bold">{localizedText("growth.my-referral-links")}</h1>
      <p>{localizedText("growth.request-a-link-under-promote-this-offer-share-only-afte")}</p>
      <a href="/opportunities" className="underline">{localizedText("growth.find-an-opportunity")}</a>
      {q.isLoading && <p>{localizedText("growth.loading")}</p>}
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
            <small className="block break-all">{localizedText("growth.link-id")}{x.id}</small>
            <p>
              {localizedText("growth.portfolio-stats",{submitted:x.submitted,completed:x.completed,approved:x.approved,credit:x.credit})}
            </p>
            {x.disabled || x.closed || Date.parse(x.ends) <= Date.now() ? (
              <p>{localizedText("growth.inactive")}</p>
            ) : x.rate === null ? (
              <p>{localizedText("growth.awaiting-approval")}</p>
            ) : (
              <>
                <p>{localizedText("growth.per-approved",{rate:x.rate})}</p>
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
                >{localizedText("growth.share-via-whatsapp")}</a>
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
  const localizedText = useLocalizedText();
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
      <h1 className="text-3xl font-bold">{localizedText("growth.sponsor-an-opportunity")}</h1>
      <p>{localizedText("growth.propose-a-budget-and-an-outcome-to-a-host-acceptance-sh")}</p>
      {businesses.data?.length === 0 && (
        <a href="/business/start" className="underline">{localizedText("growth.set-up-a-business-to-propose-sponsorship")}</a>
      )}
      {businesses.data?.length ? (
        <form
          className={panel}
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              "pitch",
              Object.fromEntries(new FormData(e.currentTarget)),
              localizedText("growth.proposal-sent-to-the-host-inbox"),
            );
          }}
        >
          <label>{localizedText("growth.your-organization")}<select name="sponsor" className={field}>
              {businesses.data.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
          <label>{localizedText("growth.opportunity")}<select required name="offer" className={field}>
              <option value="">{localizedText("growth.select-a-different-organization-s-offer")}</option>
              {inventory.data?.map((x) => (
                <option value={x.id} key={x.id}>
                  {x.business} · {x.title} · {localizedText(actions[x.kind] as TranslationKey)}
                </option>
              ))}
            </select>
          </label>
          <label>{localizedText("growth.outcome-and-terms")}<input
              className={field}
              name="objective"
              required
              minLength={5}
              maxLength={200}
              placeholder={localizedText("growth.e-g-50-verified-product-trials-at-the-store")}
            />
          </label>
          <label>{localizedText("growth.proposed-budget-in-jmd")}<input
              className={field}
              type="number"
              min="1"
              max="100000000"
              required
              name="budget"
            />
          </label>
          <button className={button} disabled={busy || !inventory.data?.length}>{localizedText("growth.submit-proposal")}</button>
        </form>
      ) : null}
      <p role="status">{notice}</p>
      {inventory.data?.length === 0 && <p>{localizedText("growth.no-open-listings-to-sponsor-yet")}</p>}
      {(q.error || inventory.error || businesses.error) && (
        <p role="alert">{localizedText("growth.could-not-load-sponsorship-data-please-refresh")}</p>
      )}
      <h2 className="font-bold">{localizedText("growth.proposals-and-results")}</h2>
      {q.data?.map((x) => (
        <article className={panel} key={x.id}>
          <strong>
            {x.title} · {localizedText(("growth." + x.state) as TranslationKey)}
          </strong>
          <p>
            {x.sponsor} → {x.host} · J${x.budget.toLocaleString()}
          </p>
          <p>{x.objective}</p>
          {x.completed !== null && (
            <p>
              {localizedText("growth.completed-sponsor",{count:x.completed})}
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
                    ? localizedText("growth.accept-and-share-counts")
                    : localizedText("growth.decline")}
                </button>
              ))}
            </div>
          )}
        </article>
      ))}
      <a href="/merchant/acquisition" className="underline">{localizedText("growth.open-acquisition-desk")}</a>
    </main>
  );
}
