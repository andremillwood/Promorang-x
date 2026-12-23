import { useLocalizedText } from "@/i18n/I18nContext";
import { supabase } from "@/integrations/supabase/client";
import { ALL_CITY_HUBS } from "@/lib/city-hubs";
import { useEffect } from "react";
import { useI18n } from "@/i18n/I18nContext";
import { studioCopy } from "@/i18n/studio-copy";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useMarket } from "@/contexts/MarketContext";
import {
  useCreateOffer,
  useOwnerOffers,
  useUpdateOffer,
  type Offer,
} from "@/hooks/useOffers";
import { ReturnCard } from "@/components/offers/ReturnCard";

const finishes = ["Promorang", "Forest", "Obsidian", "Indigo"];
const local = (d: Date) =>
  new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
function initial() {
  let pitch;
  try {
    pitch = JSON.parse(sessionStorage.getItem("promorang.pitch") || "null");
  } catch {}
  const text = (v: unknown) => (typeof v === "string" ? v : "");
  return {
    title: text(pitch?.title),
    terms: text(pitch?.terms),
    merchant: text(pitch?.merchant),
    finish: finishes.includes(pitch?.finish)
      ? (pitch.finish as string)
      : "Promorang",
    org: text(pitch?.org),
    quantity: "25",
    end: local(new Date(Date.now() + 604800000)),
  };
}
const field =
  "block mt-1 mb-3 w-full min-h-11 bg-black/40 border border-white/25 rounded p-2 text-white";
const button =
  "inline-block min-h-11 px-4 py-3 font-bold rounded bg-orange-400 text-black disabled:opacity-50";
export default function PromoCardStudio() {
  const localizedText = useLocalizedText();
  const { locale } = useI18n();
  const copy = studioCopy(locale);
  const { user, roles, organizations } = useAuth();
  const { city: currentCity } = useMarket();
  const [partners, setPartners] = useState<
    { name: string; city: string; org: string; id: string }[]
  >([]);
  useEffect(() => {
    if (!user) return;
    let active = true;
    (supabase as any).rpc("external_memberships").then(
      ({ data }: any) => {
        if (active) setPartners(data || []);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [user?.id]);
  const mine = useOwnerOffers(),
    create = useCreateOffer(),
    update = useUpdateOffer();
  const [form, set] = useState(initial);
  const [selected, select] = useState<Offer | null>(null);
  const [editing, setEditing] = useState(false);
  const [message, report] = useState("");
  const [confirmed, confirm] = useState(false);
  const busy = create.isPending || update.isPending;
  const city =
    ALL_CITY_HUBS.find(
      (c) =>
        c.id === partners.find((p) => p.org === form.org)?.city.toLowerCase(),
    ) || currentCity;
  const org = organizations.find((o) => o.id === form.org);
  const merchant = org?.name || form.merchant.trim();
  const design = { merchant, finish: form.finish };
  const available = roles.some((role) =>
    ["merchant", "brand", "host", "admin", "master_admin"].includes(role),
  );
  const offers =
    mine.data?.filter(
      (o) => o.owner_user_id === user?.id && o.metadata?.promocard_design,
    ) || [];
  function load(o: Offer) {
    const d = o.metadata!.promocard_design!;
    set({
      merchant: d.merchant,
      finish: d.finish,
      title: o.title,
      terms: o.terms || "",
      quantity: String(o.quantity_total),
      end: local(new Date(o.ends_at!)),
      org: o.organization_id || "",
    });
    select(o);
    setEditing(false);
    confirm(false);
    report("");
  }
  async function run(fn: () => Promise<Offer>) {
    if (busy) return;
    try {
      const saved = await fn();
      load(saved);
      try {
        sessionStorage.removeItem("promorang.pitch");
      } catch {}
      report(
        saved.status === "active"
          ? copy("Offer activated. Share the link below.")
          : saved.status === "draft"
            ? copy("Draft saved. Check the terms before activation.")
            : copy("New claims paused."),
      );
    } catch (e) {
      report(
        e instanceof Error
          ? e.message
          : copy("Could not save. Check your connection."),
      );
    }
  }
  function save() {
    if (form.org && !org)
      return report(
        "Wait for your workspace to load or select an authorised profile.",
      );
    if (
      !merchant ||
      !form.title.trim() ||
      !form.terms.trim() ||
      !(new Date(form.end).getTime() > Date.now())
    )
      return report(
        copy("Complete all fields and choose a future closing time."),
      );
    const data = {
      title: form.title.trim(),
      terms: form.terms.trim(),
      description:
        merchant +
        " · " +
        form.terms.trim() +
        copy(
          ". Show your PromoCard code to the issuer within 30 days of claiming.",
        ),
      quantity_total: Number(form.quantity),
      ends_at: new Date(form.end).toISOString(),
      metadata: {
        availability: "local",
        city: city.name,
        city_slug: city.id,
        country: city.countryName,
        country_code: city.countryCode,
        promocard_design: design,
      },
    };
    void run(() =>
      selected
        ? update.mutateAsync({ ...data, id: selected.id })
        : create.mutateAsync({
            ...data,
            organization_id: form.org || null,
            owner_type: "merchant",
            reward_type: "product",
            fulfillment_type: "merchant_validation",
            per_user_limit: 1,
            claim_expires_days: 30,
            status: "draft",
            distributions: [{ channel: "direct", trigger_event: "claim" }],
          }),
    );
  }
  const closed =
    selected && new Date(selected.ends_at!).getTime() <= Date.now();
  return (
    <main className="min-h-screen bg-[#091612] text-[#fff6e4] px-5 pt-24 pb-32">
      <div className="mx-auto max-w-6xl">
        <Link className="text-orange-300" to="/offers">
          {copy("← Offers")}
        </Link>
        <h1 className="my-6 font-serif text-4xl">{copy("PromoCard Studio")}</h1>
        {partners.map((p) => (
          <Link
            key={p.id}
            className="block underline mb-4"
            to={"/business/pilot/" + p.id}
          >
            {p.name}{" "}{localizedText("reliability.pilot-results-and-distribution-links.13ae0f6")}
          </Link>
        ))}
        <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <ReturnCard
              {...design}
              merchant={merchant || copy("Your business")}
              title={form.title || copy("Your return perk")}
              terms={form.terms || copy("Offer terms")}
              label={
                closed
                  ? copy("Ended")
                  : (selected && copy(selected.status).toUpperCase()) ||
                    copy("PREVIEW")
              }
            />
            <p className="my-4">
              {copy(
                "One claim per customer. You check eligibility in person and validate the code within 30 days of the claim. Pausing stops new claims only.",
              )}
            </p>
            <Link className="underline" to="/offers?tab=redeem">
              {copy("Validate a customer code")}
            </Link>
          </div>
          <div className="bg-white/5 p-5">
            {!available ? (
              <div>
                {copy(
                  "Use a merchant, brand or host account to save and activate offers.",
                )}{" "}
                <Link className="underline" to="/for-merchants">
                  {copy("Merchant setup")}
                </Link>
              </div>
            ) : selected && !editing ? (
              <>
                <h2 className="font-bold">
                  {selected.title} ·{" "}
                  {closed ? copy("Ended") : copy(selected.status)}
                </h2>
                <p className="my-4">{selected.description}</p>
                <p>
                  {copy("Claims close")}{" "}
                  {new Date(selected.ends_at!).toLocaleString(locale)} ·{" "}
                  {selected.quantity_total} {copy("available at launch ·")}{" "}
                  {String(selected.metadata?.city || "")}
                </p>
                <p className="my-3">
                  {selected.quantity_reserved} {copy("reserved ·")}{" "}
                  {selected.quantity_redeemed} {copy("redeemed")}
                </p>
                {selected.status === "active" && !closed ? (
                  <>
                    <a
                      className="block underline mb-3 break-all"
                      href={"/offers/" + selected.id}
                    >
                      {location.origin + "/offers/" + selected.id}
                    </a>
                    <button
                      className={button}
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          update.mutateAsync({
                            id: selected.id,
                            status: "paused",
                          }),
                        )
                      }
                    >
                      {copy("Pause claims")}
                    </button>
                  </>
                ) : !closed && ["paused", "draft"].includes(selected.status) ? (
                  <>
                    <label className="block my-4">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => confirm(e.target.checked)}
                      />{" "}
                      {copy(
                        "I can honour this quantity and approve these terms for public release.",
                      )}
                    </label>
                    <button
                      className={button}
                      disabled={!confirmed || busy}
                      onClick={() =>
                        run(() =>
                          update.mutateAsync({
                            id: selected.id,
                            status: "active",
                          }),
                        )
                      }
                    >
                      {selected.status === "paused"
                        ? copy("Resume claims")
                        : copy("Activate offer")}
                    </button>
                  </>
                ) : null}
                {selected.status === "draft" && (
                  <button
                    disabled={busy}
                    className="ml-4 underline"
                    onClick={() => {
                      setEditing(true);
                      report("");
                    }}
                  >
                    {copy("Edit draft")}
                  </button>
                )}
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save();
                }}
              >
                <label>
                  {copy("Business profile")}
                  <select
                    className={field}
                    disabled={!!selected}
                    value={form.org}
                    onChange={(e) => set({ ...form, org: e.target.value })}
                  >
                    <option value="">{copy("My trading name")}</option>
                    {organizations
                      .filter((o) => ["owner", "manager"].includes(o.user_role))
                      .map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.name}
                        </option>
                      ))}
                  </select>
                </label>
                {!form.org && (
                  <label>
                    {copy("Trading name")}
                    <input
                      className={field}
                      required
                      maxLength={60}
                      value={form.merchant}
                      onChange={(e) =>
                        set({ ...form, merchant: e.target.value })
                      }
                    />
                  </label>
                )}
                <label>
                  {copy("Return perk")}
                  <input
                    className={field}
                    required
                    maxLength={36}
                    value={form.title}
                    onChange={(e) => set({ ...form, title: e.target.value })}
                  />
                </label>
                <label>
                  {copy("Terms")}
                  <input
                    className={field}
                    required
                    maxLength={56}
                    value={form.terms}
                    onChange={(e) => set({ ...form, terms: e.target.value })}
                  />
                </label>
                <label>
                  {copy("Finish")}
                  <select
                    className={field}
                    value={form.finish}
                    onChange={(e) => set({ ...form, finish: e.target.value })}
                  >
                    {finishes.map((f) => (
                      <option key={f}>{f}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {copy("Claim limit")}
                  <input
                    className={field}
                    type="number"
                    required
                    min={1}
                    max={10000}
                    value={form.quantity}
                    onChange={(e) => set({ ...form, quantity: e.target.value })}
                  />
                </label>
                <label>
                  {copy("Close claims at (your local time)")}
                  <input
                    className={field}
                    type="datetime-local"
                    required
                    value={form.end}
                    onChange={(e) => set({ ...form, end: e.target.value })}
                  />
                </label>
                <p className="mb-3">
                  {copy("Market ·")} {city.name}
                </p>
                <button className={button} disabled={busy}>
                  {copy("Save draft")}
                </button>
              </form>
            )}
            <p role="status" className="mt-3 text-orange-200">
              {busy ? copy("Saving…") : message}
            </p>
          </div>
        </div>
        <div className="my-8 flex items-center justify-between">
          <h2 className="text-2xl">{copy("Your PromoCard offers")}</h2>
          <button
            disabled={busy}
            className="underline"
            onClick={() => {
              select(null);
              set(initial());
              setEditing(false);
              report("");
            }}
          >
            {copy("New offer")}
          </button>
        </div>
        {mine.isError && (
          <button onClick={() => mine.refetch()}>
            {copy("Reload offers")}
          </button>
        )}
        {offers.map((o) => (
          <button
            key={o.id}
            disabled={busy}
            className="block w-full text-left border-t border-white/20 py-4"
            onClick={() => {
              load(o);
              window.scrollTo(0, 0);
            }}
          >
            {o.metadata?.promocard_design?.merchant} · {o.title} ·{" "}
            {new Date(o.ends_at!).getTime() <= Date.now()
              ? copy("Ended")
              : copy(o.status)}{" "}
            · {o.quantity_redeemed} {copy("redeemed")}
          </button>
        ))}
      </div>
    </main>
  );
}
