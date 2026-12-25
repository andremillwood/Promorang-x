import { useLocalizedText } from "@/i18n/I18nContext";
import { useState } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { ReturnCard } from "@/components/offers/ReturnCard";
import {
  metrics,
  nextSteps,
  choices,
  neighbors,
  partnerPath,
  pitch,
  type Partner,
  type Prospect,
  type Proposal,
  type Results,
} from "@/lib/merchant-growth";
import "./merchant-growth.css";

async function rpc<T>(name: string, args = {}): Promise<T> {
  const { data, error } = await (supabase as any).rpc(name, args);
  if (error) throw new Error(error.message);
  return data;
}
const when = (s?: string) => (s ? new Date(s).toLocaleString() : "—");
const labels: Record<string, string> = {
  add: "Add prospect",
  assign: "Assign to me",
  qualify: "Verify fit",
  proposal: "Edit concept or phone",
  contact: "Log conversation",
  invite: "Prepare invitation",
  reject: "Withdraw invitation",
  approve: "Approve ownership",
  followup: "Schedule follow-up",
  review: "Record review",
  payment: "Record payment",
  renew: "Record paid renewal",
  lost: "Close opportunity",
  suppress: "Do not contact",
};
const guidance: Record<string, string> = {
  qualify: "Check the listing, independence and fit. Record what you verified.",
  contact:
    "Record who you spoke with and what they agreed to. This does not send a message.",
  invite:
    "Record permission to share a proposal and the confirmed business contact. Reissuing replaces access. No email is sent.",
  approve:
    "Verify the applicant independently using a known business contact. Approval creates a merchant workspace and grants owner access. Record how authority was checked.",
  renew: "Use only for a new paid term, with a unique receipt. Record instalments as payments.",
  payment:
    "Reconcile a received JMD payment against a receipt first. This entry does not charge the merchant.",
  suppress:
    "Removes this business from all contact queues and cancels pending invitations. This is permanent here.",
  review:
    "Record campaign costs, confirmed sales, customer feedback and the next experiment. Avoid personal customer data.",
};
function Concept({ p }: { p: Proposal }) {
  const localizedText = useLocalizedText();
  return (
    <>
      <ReturnCard
        merchant={p.name}
        title={p.perk}
        terms={p.terms}
        finish="Promorang"
        label={localizedText("reliability.proposal-only.ef97ff6")}
      />
      <p>
        {p.goal} · {p.terms}
      </p>
    </>
  );
}
function Copy({ value, label }: { value: string; label: string }) {
  const [msg, set] = useState("");
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set("Copied");
          } catch {
            set("Select text below");
          }
        }}
      >
        {label}
      </button>
      {msg && <small role="status"> {msg}</small>}
      {msg.startsWith("Select") && (
        <textarea readOnly value={value} onFocus={(e) => e.target.select()} />
      )}
    </>
  );
}
function Outcomes({ o }: { o: Results }) {
  const localizedText = useLocalizedText();
  return (
    <section>
      <h3>{localizedText("reliability.campaign-results.de42483")}</h3>
      <p>
        {o.claims}{" "}{localizedText("reliability.claims.f7b0649")}{" "}{o.redeemed}{" "}{localizedText("reliability.redeemed.42e7e5f")}{" "}{o.repeaters}{" "}{localizedText("reliability.customers-redeemed-across-multiple-offers.0f07a23")}
      </p>
      {o.channels?.map((c) => (
        <div key={c.channel}>
          {c.channel} · {c.redeemed}{" "}{localizedText("web.of")}{" "}{c.claims}{" "}{localizedText("reliability.redeemed.ef22ec5")}
        </div>
      ))}
      <small>
        {localizedText("reliability.channel-comes-from-the-claim.721b0d7")}
      </small>
      {o.campaigns?.map((c) => (
        <article key={c.id}>
          <strong>{c.title}</strong> ·{" "}
          {new Date(c.end).getTime() < Date.now() ? localizedText("reliability.ended.286ba91") : c.status} ·{" "}
          {c.reserved}{" "}{localizedText("reliability.reserved.436cde0")}{" "}{c.redeemed}{" "}{localizedText("reliability.redeemed.ef22ec5")}
          {c.status === "active" && new Date(c.end).getTime() > Date.now() && (
            <div className="mg-actions">
              {["community", "social", "store", "referral"].map((ch) => (
                <Copy
                  key={ch}
                  label={"Copy " + ch + " link"}
                  value={location.origin + "/offers/" + c.id + "?via=" + ch}
                />
              ))}
            </div>
          )}
        </article>
      ))}
    </section>
  );
}
function Portal({ id }: { id: string }) {
  const localizedText = useLocalizedText();
  const { user } = useAuth(),
    client = useQueryClient(),
    key = ["pilot", user?.id, id];
  const [note, set] = useState("");
  const read = useQuery({
    queryKey: key,
    queryFn: () => rpc<Partner>("external_partner", { p_id: id }),
    retry: false,
    refetchInterval: 60000,
  });
  const act = useMutation({
    mutationFn: (action: string) =>
      rpc<Partner>("external_partner", {
        p_id: id,
        p_action: action,
        p_note: note,
      }),
    onSuccess: (p) => {
      client.setQueryData(key, p);
      client.invalidateQueries({ queryKey: ["partner-list"] });
    },
  });
  const p = read.data;
  if (read.isError || !p)
    return <p>{read.error?.message || localizedText("reliability.opening-your-invitation.98ecc8d")}</p>;
  function begin() {
    sessionStorage.setItem(
      "promorang.pitch",
      JSON.stringify({
        merchant: p!.name,
        title: p!.perk,
        terms: p!.terms,
        org: p!.org,
        city: p!.city,
        partner: p!.id,
        finish: "Promorang",
      }),
    );
    location.assign("/offers/promocard");
  }
  return (
    <div className="mg-partner">
      <small>{localizedText("reliability.private-pilot.b022261")}{" "}{p.city}</small>
      <h1>{p.name}</h1>
      {p.stage === "suppressed" ? (
        <p>{localizedText("reliability.invitation-declined-outreach-has-stopped.c9031cf")}</p>
      ) : (
        <>
          <Concept p={p} />
          <p>
            {localizedText("reliability.seven-day-pilot-you-set.613e59f")}
          </p>
          {p.stage === "invited" && (
            <>
              <label>
                {localizedText("reliability.your-role-and-a-public.90a8b29")}
                <textarea
                  maxLength={800}
                  value={note}
                  onChange={(e) => set(e.target.value)}
                />
              </label>
              <button
                className="mg-primary"
                disabled={note.trim().length < 12 || act.isPending}
                onClick={() => act.mutate("request")}
              >
                {localizedText("reliability.request-ownership-review.73dd143")}
              </button>
            </>
          )}
          {p.stage === "requested" && (
            <p>{localizedText("reliability.ownership-review-pending-return-to.8234bf2")}</p>
          )}
          {["requested", "invited"].includes(p.stage) && (
            <button
              disabled={act.isPending}
              onClick={() => act.mutate("decline")}
            >
              {localizedText("reliability.decline-and-stop-outreach.2cf3acf")}
            </button>
          )}
          {p.stage === "approved" && (
            <button
              className="mg-primary"
              disabled={act.isPending}
              onClick={() => act.mutate("accept")}
            >
              {localizedText("reliability.accept-pilot-and-review-draft.a696c51")}
            </button>
          )}
          {p.stage === "accepted" && (
            <>
              <button className="mg-primary" onClick={begin}>
                {p.outcomes.launches ? localizedText("reliability.plan-another-offer.68c535a") : localizedText("reliability.prepare-a-draft.a0cd7fd")}
              </button>{" "}
              <Link to="/offers/promocard">{localizedText("reliability.manage-offers.7a8329b")}</Link>
              <Outcomes o={p.outcomes} />
              <Link to="/offers?tab=redeem">{localizedText("reliability.validate-a-customer-code.c14ae67")}</Link>
            </>
          )}
        </>
      )}
      <p role="alert">{act.error?.message}</p>
    </div>
  );
}
function Editor({
  p,
  rows,
  done,
}: {
  p?: Prospect;
  rows: Prospect[];
  done: (id: string) => void;
}) {
  const localizedText = useLocalizedText();
  const actions = p ? choices(p) : ["add"];
  const [action, set] = useState(actions[0]);
  const client = useQueryClient();
  const save = useMutation({
    mutationFn: (data: Record<string, string>) =>
      rpc<string>("external_action", {
        p_id: p?.id || null,
        p_action: action,
        p_data: data,
      }),
    onSuccess: async (id) => {
      await client.invalidateQueries({ queryKey: ["external-pipeline"] });
      done(id);
    },
  });
  if (!actions.length) return <p>{localizedText("reliability.outreach-suppressed.6c40164")}</p>;
  const field = (
    key: string,
    label: string,
    value = "",
    max = 140,
    type = "text",
    required = true,
  ) => (
    <label key={key}>
      {label}
      <input
        name={key}
        type={type}
        defaultValue={value}
        maxLength={max}
        required={required}
      />
    </label>
  );
  return (
    <section>
      <h3>{p ? localizedText("reliability.update-opportunity.300b3fd") : localizedText("reliability.new-external-business.51dcd77")}</h3>
      {p && (
        <select
          aria-label={localizedText("event.action")}
          value={action}
          onChange={(e) => {
            set(e.target.value);
            save.reset();
          }}
        >
          {actions.map((k) => (
            <option key={k} value={k}>
              {labels[k]}
            </option>
          ))}
        </select>
      )}
      <form
        key={action}
        onSubmit={(e) => {
          e.preventDefault();
          const data = Object.fromEntries(
            new FormData(e.currentTarget),
          ) as Record<string, string>;
          if (data.due) data.due = new Date(data.due).toISOString();
          save.mutate(data);
        }}
      >
        <p>{guidance[action]}</p>
        {!p && (
          <>
            {field("name", "Business name", "", 60)}
            <label>
              {localizedText("commercial.market.72")}
              <select name="city">
                {["Kingston", "Mandeville", "Falmouth"].map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            {field("sector", "Sector", "", 70)}
            {field("addr", "Business address")}
            {field("url", "Public source (HTTPS)", "", 600, "url")}
            {field(
              "lead",
              "Inbound CRM record ID, if applicable",
              "",
              36,
              "text",
              false,
            )}
            <label>
              {localizedText("reliability.introduced-by.d0033be")}
              <select name="referrer">
                <option value="">{localizedText("reliability.no-partner.b89398e")}</option>
                {rows
                  .filter((r) => r.stage === "accepted")
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        {["add", "proposal"].includes(action) && (
          <>
            {field(
              "phone",
              "Public phone (+1876 or +1658)",
              p?.phone,
              12,
              "tel",
            )}
            {field("goal", "Objective", p?.goal)}
            {field("perk", "Proposed benefit", p?.perk, 36)}
            {field("terms", "Proposed conditions", p?.terms, 56)}
          </>
        )}
        {action === "invite" &&
          field("email", "Authorised recipient email", p?.email, 254, "email")}
        {action === "followup" &&
          field("due", "Next contact", "", 140, "datetime-local")}
        {(action === "payment" || action === "renew") && (
          <>
            {field("receipt", "Receipt reference")}
            {field("amount", "JMD received")}
          </>
        )}
        {!["assign", "proposal"].includes(action) && (
          <label>
            {localizedText("reliability.notes.858893d")}
            <textarea required maxLength={1600} name="note" />
          </label>
        )}
        {["approve", "payment", "renew", "invite", "suppress"].includes(action) && (
          <label>
            <input type="checkbox" required />{" "}{localizedText("reliability.i-confirm-this-action-and.38d7e03")}
          </label>
        )}
        <button className="mg-primary" disabled={save.isPending}>
          {save.isPending ? localizedText("askMarket.saving") : labels[action]}
        </button>
        <p role="alert">{save.error?.message}</p>
      </form>
    </section>
  );
}
function Desk() {
  const localizedText = useLocalizedText();
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = useQuery({
    queryKey: ["external-pipeline", user?.id],
    queryFn: () => rpc<Prospect[]>("external_pipeline"),
    retry: false,
    refetchInterval: 120000,
  });
  const [city, market] = useState(""),
    [sector, group] = useState(""),
    [stage, filter] = useState(searchParams.get("queue") === "unassigned" ? "Unassigned" : searchParams.get("queue") === "due" ? "Due" : ""),
    [term, search] = useState(""),
    [id, select] = useState(""),
    [revision, bump] = useState(0);
  const rows = query.data || [];
  const filtered = rows.filter(
    (r) =>
      (!city || city === r.city) &&
      (!sector || sector === r.sector) &&
      (!stage ||
        (stage === "Unassigned"
          ? !r.assigned && !["lost", "suppressed"].includes(r.stage)
          : stage === "Priority 1"
          ? r.priority === 1
          : stage === "My queue"
            ? r.mine
            : stage === "Due"
              ? !["lost", "suppressed"].includes(r.stage) && r.next_at && new Date(r.next_at).getTime() <= Date.now()
              : stage === "Live"
                ? r.live
                : stage === "Paying"
                  ? r.paid
                  : r.stage === stage)) &&
      [r.name, r.cat, r.task, r.phone]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase()),
  );
  const p = filtered.find((x) => x.id === id) || filtered[0];
  const pick = (x: string) => {
    select(x);
    document.getElementById("mg-detail")?.scrollIntoView({ block: "start" });
  };
  function dropdown(
    label: string,
    value: string,
    values: string[],
    change: (v: string) => void,
  ) {
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(e) => {
          change(e.target.value);
          select("");
        }}
      >
        <option value="">{label}</option>
        {Array.from(new Set(values)).map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    );
  }
  if (query.isError || query.isLoading)
    return <p>{query.error?.message || localizedText("reliability.loading-external-merchants.d3fd460")}</p>;
  const related = p ? neighbors(p, rows) : [];
  return (
    <>
      <Link to="/admin?tab=leads">{localizedText("reliability.leads-crm.d1a85a9")}</Link>
      <div className="mg-head">
        <h1>{localizedText("reliability.external-merchants.2ef65bd")}</h1>
        <button onClick={() => pick("add")}>{localizedText("reliability.add-prospect.3510f06")}</button>
      </div>
      <p>
        {localizedText("reliability.private-workspace-confirm-each-listing.5c0aeeb")}
      </p>
      <div className="mg-filters">
        <input
          placeholder={localizedText("reliability.find-a-business-or-task.b7a8adb")}
          aria-label={localizedText("headerSearch.triggerShort")}
          value={term}
          onChange={(e) => {
            search(e.target.value);
            select("");
          }}
        />
        {dropdown(
          "All markets",
          city,
          rows.map((r) => r.city),
          market,
        )}
        {dropdown(
          "All sectors",
          sector,
          rows.map((r) => r.sector),
          group,
        )}
        {dropdown(
          "All stages",
          stage,
          [
            "Due",
            "Unassigned",
            "Priority 1",
            "My queue",
            "Live",
            "Paying",
            ...Object.keys(nextSteps),
          ],
          value => { filter(value); setSearchParams(prev => { const next = new URLSearchParams(prev); if (value === "Unassigned") next.set("queue", "unassigned"); else if (value === "Due") next.set("queue", "due"); else next.delete("queue"); return next; }); },
        )}
      </div>
      <div className="mg-metrics">
        {Object.entries(metrics(filtered)).map(([k, v]) => (
          <div key={k}>
            <strong>{v.toLocaleString()}</strong>
            {k}
          </div>
        ))}
      </div>
      <small>
        {localizedText("reliability.filtered-cohort-same-customer-using.7a9147f")}
      </small>
      <div className="mg-grid">
        <nav aria-label={localizedText("reliability.external-prospects.543a886")}>
          {filtered.map((r) => (
            <button
              key={r.id}
              aria-current={r.id === p?.id}
              onClick={() => pick(r.id)}
            >
              <small>
                {r.city} · P{r.priority} · {r.stage}
              </small>
              <b>{r.name}</b>
              <span>{r.task || localizedText("reliability.closed.c7bca27")}</span>
              <small>{when(r.next_at)}</small>
            </button>
          ))}
          {!filtered.length && <p>{localizedText("reliability.no-matching-businesses.9ced7a3")}</p>}
        </nav>
        <div data-pm="panel" id="mg-detail" key={id + revision}>
          {id === "add" ? (
            <Editor rows={rows} done={pick} />
          ) : (
            p && (
              <>
                <small>
                  {p.city} / {p.cat} / {p.stage}
                </small>
                <h2>{p.name}</h2>
                <p>
                  {p.addr} ·{" "}
                  <a target="_blank" rel="noreferrer" href={p.url}>
                    {localizedText("receipt.source")}
                  </a>
                </p>
                {p.stage !== "suppressed" && (
                  <p>
                    {localizedText("reliability.ask-for-the.4eea611")}{" "}{p.contact} ·{" "}
                    <a href={"tel:" + p.phone}>{p.phone}</a>
                  </p>
                )}
                {p.venues?.map((v) => (
                  <p key={v.name}>
                    {localizedText("reliability.possible-existing-place.cdab6e9")}{" "}{v.name} ({v.city}{localizedText("reliability.check-before-creating-a-duplicate.4c2a9f7")}
                  </p>
                ))}
                {p.stage !== "suppressed" && (
                  <>
                    <div className="mg-preview">
                      <Concept p={p} />
                    </div>
                    <div className="mg-actions">
                      <button
                        onClick={() => {
                          sessionStorage.setItem(
                            "promorang.concept",
                            JSON.stringify({
                              merchant: p.name,
                              title: p.perk,
                              terms: p.terms,
                            }),
                          );
                          location.assign("/promocard-preview.html?concept=1");
                        }}
                      >
                        {localizedText("reliability.export-pitch-image.1fe0b45")}
                      </button>
                      {["qualified", "contacted"].includes(p.stage) && (
                        <Copy
                          label={localizedText("reliability.copy-permission-request.4a9d640")}
                          value={pitch(p)}
                        />
                      )}
                    </div>
                  </>
                )}
                {p.email && (
                  <section>
                    <h3>{localizedText("reliability.private-invitation.630e9d7")}</h3>
                    <p>
                      {p.email} · {p.claimant ? localizedText("reliability.requested.6ec13f9") : localizedText("reliability.prepared.41ec97c")} ·{" "}
                      {when(p.expires)}
                    </p>
                    <p>{p.evidence}</p>
                    {p.stage === "invited" &&
                      new Date(p.expires!).getTime() > Date.now() && (
                        <Copy
                          label={localizedText("promorangCrewPage.copyInvitation")}
                          value={
                            "Review the proposed " +
                            p.name +
                            " pilot using your confirmed email. You decide whether to proceed. " +
                            location.origin +
                            partnerPath(p.id)
                          }
                        />
                      )}
                  </section>
                )}
                <Editor
                  key={p.id + p.stage}
                  p={p}
                  rows={rows}
                  done={(x) => {
                    select(x);
                    bump((v) => v + 1);
                  }}
                />
                {p.org && <Outcomes o={p} />}
                <section>
                  <h3>{localizedText("reliability.merchant-network.e043ae8")}</h3>
                  <p>
                    {p.name} → {p.city} → {p.sector} · {p.referrals}{" "}
                    {localizedText("reliability.introductions.ca2c307")}
                  </p>
                  {rows
                    .filter(
                      (x) => x.id === p.referred_by || x.referred_by === p.id,
                    )
                    .map((x) => (
                      <button key={x.id} onClick={() => pick(x.id)}>
                        {x.id === p.referred_by ? localizedText("reliability.from.4c5e434") : localizedText("reliability.to.00c870c")} · {x.name}
                      </button>
                    ))}
                  <p>
                    {localizedText("reliability.potential-partners-in.7bce43d")}{" "}{p.city}{" "}{localizedText("reliability.across-other-sectors-these-are.cfe7a92")}
                  </p>
                  {related.map((x) => (
                    <button key={x.id} onClick={() => pick(x.id)}>
                      {x.name} · {x.sector}
                    </button>
                  ))}
                </section>
                <section>
                  <h3>{localizedText("activity.eyebrow")}</h3>
                  {p.timeline?.map((h) => (
                    <article key={h.id}>
                      <strong>{labels[h.action] || h.action}</strong> ·{" "}
                      {when(h.happened)}
                      <p>
                        {h.note} {h.receipt} {h.amount ? "J$" + h.amount : ""}
                      </p>
                    </article>
                  ))}
                </section>
              </>
            )
          )}
        </div>
      </div>
    </>
  );
}
export default function MerchantGrowth() {
  const { pilotId } = useParams();
  return (
    <main className="mg">
      <div className="mg-wrap">
        {pilotId ? <Portal id={pilotId} /> : <Desk />}
      </div>
    </main>
  );
}
