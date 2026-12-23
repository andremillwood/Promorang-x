import { useLocalizedText } from "@/i18n/I18nContext";
import { useCommercialCopy } from "../lib/useCommercialCopy";
import { summarizeCards } from "../lib/commercial";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Bill = {
  gross: number;
  commission: number;
  fee: number;
  status: string;
  pack: boolean;
  request: string;
};
type Reply = {
  url?: string;
  status?: string;
  ready?: boolean;
  listed?: boolean | null;
  recipient?: string;
  result?: Bill[] | string;
  error?: string;
};
async function api(data: object): Promise<Reply> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Error("Sign in first.");
  const res = await fetch(API_BASE_URL + "/stripe/ticket-billing", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + session.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  const payload = await res.json();
  if (!res.ok) throw Error(payload.error || "Unable to reach billing");
  return payload;
}
const style = "rounded-xl border bg-card p-4 space-y-3 text-sm break-words";
export function Pay({
  label,
  data,
  done,
}: {
  label: string;
  data: object;
  done?: (r: Reply) => void;
}) {
  const localizedText = useLocalizedText();
  const [busy, set] = useState(false),
    [msg, say] = useState("");
  return (
    <div>
      <Button
        type="button"
        disabled={busy}
        onClick={async () => {
          set(true);
          say("");
          try {
            const r = await api(data);
            if (r.url) {
              location.assign(r.url);
              return;
            }
            if (done) done(r);
            else location.reload();
          } catch (e) {
            say((e as Error).message);
          } finally {
            set(false);
          }
        }}
      >
        {busy ? localizedText("promorangPresentsPage.checking") : label}
      </Button>
      {msg && <p role="alert">{msg}</p>}
    </div>
  );
}
export function PayoutSetup({
  org,
  actor,
  expand,
}: {
  org?: string;
  actor?: string;
  expand?: boolean;
}) {
  const localizedText = useLocalizedText();
  const [country, set] = useState("");
  const profile = useQuery({
    queryKey: ["payout", org, actor],
    enabled: !!actor,
    queryFn: () => api({ op: "profile", org }),
    retry: false,
    gcTime: 0,
  });
  const p = profile.data;
  const copy = useCommercialCopy();
  const eligibility = useQuery({
    queryKey: ["country-check", country],
    enabled: !!actor && !!p && !p.recipient && /^[A-Z]{2}$/.test(country),
    queryFn: () => api({ op: "country", country }),
    retry: false,
    staleTime: 600000,
  });
  return (
    <details className={style} open={expand && !p?.ready}>
      <summary className="cursor-pointer font-semibold">
        {org ? localizedText("reliability.organizer.3d78e60") : localizedText("web.promoter")}{" "}{localizedText("reliability.payouts.ceca1a6")}{" "}
        {p?.ready ? localizedText("reliability.connected.7ac1bd2") : localizedText("reliability.stripe-setup.5857fc5")}
      </summary>
      {profile.error && (
        <p>
          {localizedText("reliability.only-the-organization-owner-can.8e6b6c8")}
        </p>
      )}
      {p && !p.ready && (
        <>
          {!p.recipient && (
            <label>
              {localizedText("reliability.legal-account-country-two-letters.2a0d23d")}
              <input
                className="block border rounded p-2 bg-background"
                value={country}
                placeholder="JM"
                autoComplete="country"
                maxLength={2}
                onChange={(e) => set(e.target.value.toUpperCase())}
              />
            </label>
          )}
          <p>
            {localizedText("reliability.stripe-verifies-identity-bank-details.93aef7c")}
          </p>
          {eligibility.data?.listed === false && (
            <p role="status">
              {copy(
                "This country is absent from the platform transfer list. Contact support before offering card checkout.",
              )}{" "}
              <a href="/contact" className="underline">
                {copy("Contact support")}
              </a>
            </p>
          )}
          {(p.recipient ||
            (/^[A-Z]{2}$/.test(country) &&
              eligibility.data?.listed !== false)) && (
            <Pay
              label={localizedText("reliability.continue-to-stripe.ee71a17")}
              data={{ op: "onboard", country, org }}
            />
          )}
        </>
      )}
      {p?.ready && (
        <p>
          {org
            ? localizedText("reliability.card-proceeds-go-to-your.819d005")
            : "Share this promoter ID with the organizer to request a commission link. " +
              p.recipient}
        </p>
      )}
    </details>
  );
}
export function BillingReturn({ actor }: { actor?: string }) {
  const localizedText = useLocalizedText();
  const bill = new URLSearchParams(location.search).get("billing");
  const status = useQuery({
    queryKey: ["billing-return", bill, actor],
    enabled: !!bill && !!actor,
    queryFn: () => api({ op: "sync", bill }),
    retry: 1,
  });
  if (!bill || !actor) return null;
  return (
    <div className={style} role="status">
      {status.isFetching
        ? localizedText("reliability.verifying-checkout.a1f7742")
        : status.error
          ? localizedText("reliability.unable-to-confirm-refresh-before.6322d68")
          : (
              {
                paid: "Payment confirmed",
                settled: "Payment confirmed",
                open: "Checkout incomplete. Resume from the original offer.",
                expired: "Checkout expired",
                review: "Payment under review",
              } as Record<string, string>
            )[status.data?.status || ""]}
      <a className="block underline" href={location.pathname}>
        {localizedText("reliability.refresh-records.efb8150")}
      </a>
    </div>
  );
}
export function Revenue({
  offer,
  kind,
  actor,
  capacity,
  onLink,
}: {
  offer: string;
  kind: string;
  actor?: string;
  capacity: number;
  onLink: (id: string) => void;
}) {
  const localizedText = useLocalizedText();
  const copy = useCommercialCopy();
  const [recipient, set] = useState("");
  const q = useQuery({
    queryKey: ["bill-summary", offer, actor],
    enabled: !!actor,
    queryFn: () => api({ op: "summary", offer }),
    refetchInterval: 30000,
  });
  const bills = Array.isArray(q.data?.result) ? q.data.result : [];
  const totals = summarizeCards(bills);
  const money = (n: number) => "J$" + (n / 100).toFixed(2);
  return (
    <div className={style}>
      {kind === "ticket" ? (
        <>
          <p>
            {localizedText("reliability.first-100-passes-free-per.edc91d5")}
          </p>
          {capacity <= 4900 && (
            <Pay
              data={{ op: "pack", offer }}
              label={localizedText("reliability.add-100-passes-j-1.163f9da")}
            />
          )}
        </>
      ) : (
        <>
          <p>
            {localizedText("reliability.card-sales-carry-a-3.cf56819")}
          </p>
          <label>
            {localizedText("reliability.promoter-id.964e9b3")}
            <input
              value={recipient}
              onChange={(e) => set(e.target.value.trim())}
              className="block border bg-background p-2 w-full"
            />
          </label>
          {recipient && (
            <Pay
              label={localizedText("reliability.authorize-5-and-select-link.a59a5c1")}
              data={{ op: "link", recipient, offer }}
              done={(r) => {
                if (typeof r.result === "string") {
                  onLink(r.result);
                  set("");
                }
              }}
            />
          )}
          {q.isSuccess && (
            <div className="space-y-1">
              <p>
                {copy("Card collections")} {money(totals.gross)}{" "}
                {copy("· Platform fees")} {money(totals.fee)}{" "}
                {copy("· Promoter commissions")} {money(totals.commission)}
              </p>
              <p>
                {copy("Organizer transfers recorded")}{" "}
                {money(totals.transferred)}{" "}
                {copy("· Awaiting transfer completion")} {money(totals.pending)}
              </p>
              <p className="text-sm">
                {copy(
                  "Transfers are to connected Stripe accounts. Bank deposits are confirmed separately.",
                )}
              </p>
            </div>
          )}
        </>
      )}
      {q.isLoading && <p>{copy("Checking payments…")}</p>}
      {q.error && <p>{localizedText("reliability.settlement-records-unavailable.66d9ff3")}</p>}
      {q.isSuccess && kind === "ticket" && (
        <p>
          {copy("Paid pass blocks ·")} {money(totals.blocks)}
        </p>
      )}
      {totals.review > 0 && (
        <p>
          {totals.review} {copy("payments under review excluded from totals.")}
        </p>
      )}
      <details>
        <summary>{localizedText("reliability.payment-records.d739eb2")}{bills.length})</summary>
        {bills.map((b, i) => (
          <p key={i}>
            {b.pack ? localizedText("reliability.pass-block.dc25d4c") : b.request.slice(0, 8)} · {money(b.gross)} ·{" "}
            {b.status}
          </p>
        ))}
        <p>
          {localizedText("reliability.settled-means-transferred-to-stripe.daf4920")}
        </p>
      </details>
    </div>
  );
}
