import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/I18nContext";
import { API_BASE_URL } from "@/lib/api";

type Bill = {
  id: string;
  title: string;
  state: string;
  kind: string;
  amount: number;
  fee: number;
  created: string;
  completions: number;
  canceling?: boolean;
};
type Offer = {
  id: string;
  title: string;
  kind: string;
  since?: string;
  name: string;
  terms: string;
};
type Desk = {
  bills: Bill[];
  offers: Offer[];
  active: boolean;
  expiry?: string;
  report?: Record<string, unknown>[];
};
type Finance = {
  organizations: number;
  offers: number;
  requests: number;
  completed: number;
  repeatCustomers: number;
  ticketFees: number;
  passBlocks: number;
  outstanding: number;
  review: number;
  streams: {
    kind: string;
    fees: number;
    allocated: number;
    payments: number;
  }[];
  shop: { currency: string; fees: number }[];
};
async function api<T>(op: string, data: object = {}) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Error("access");
  const res = await fetch(API_BASE_URL + "/stripe/commercial-jm", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + session.access_token,
    },
    body: JSON.stringify({ op, ...data }),
  });
  const reply = await res.json();
  if (!res.ok) throw Error(reply.error);
  return reply as { url?: string; state?: string; result: T };
}
const button =
  "rounded-xl bg-orange-400 px-4 py-3 text-sm font-bold text-black disabled:opacity-50";
const panel = "rounded-2xl border border-white/20 bg-white/5 p-5 space-y-3";
const money = (n: number) => "J$" + (n / 100).toFixed(2);
function download(data: Record<string, unknown>[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  link.download = "promorang-outcomes.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export default function CommercialBilling() {
  const { locale } = useI18n();
  const t = (en: string, es: string, pt: string) =>
    locale === "es-419" ? es : locale === "pt-BR" ? pt : en;
  const { session } = useAuth();
  const actor = session?.user.id;
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "owner",
    due = params.get("due");
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const [jmd, setJmd] = useState("10000");
  const owners = useQuery({
    queryKey: ["commercial-orgs", actor],
    enabled: !!actor && tab === "owner",
    queryFn: async () => {
      const { data, error } = await supabase.rpc(
        "acquisition_action" as never,
        { op: "businesses", d: {} } as never,
      );
      if (error) throw error;
      return data as unknown as { id: string; name: string }[];
    },
  });
  const org =
    owners.data?.find((x) => x.id === params.get("org"))?.id ||
    owners.data?.[0]?.id;
  const status = useQuery({
    queryKey: ["commercial-return", actor, due],
    enabled: !!actor && !!due,
    retry: false,
    queryFn: () => api("sync", { ref: due }),
  });
  function query<T>(op: string, enabled: boolean) {
    return {
      queryKey: ["jm", actor, op, org, status.data?.state],
      enabled: !!actor && enabled,
      retry: false as const,
      gcTime: 0,
      queryFn: async () => (await api<T>(op, { org })).result,
    };
  }
  const account = useQuery(query<Desk>("desk", tab === "owner" && !!org));
  const sponsors = useQuery(query<Offer[]>("sponsors", tab === "sponsor"));
  const history = useQuery(query<Bill[]>("mine", tab === "sponsor"));
  const finance = useQuery(query<Finance>("founder", tab === "finance"));
  const d = account.data,
    f = finance.data;
  const problem = t(
    "Unable to verify. Check access and payment records before retrying.",
    "Verifica el acceso y los pagos antes de reintentar.",
    "Verifique o acesso e os pagamentos antes de tentar novamente.",
  );
  const ownerOnly = t(
    "Only active organization owners can manage billing.",
    "Solo el propietario puede gestionar los pagos.",
    "Apenas proprietários gerenciam cobranças.",
  );
  async function act(op: string, values: object = {}) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const r = await api(op, { org, accept: "jm-1", ...values });
      if (r.url) {
        window.location.assign(r.url);
        return;
      }
      setMessage(
        r.state === "canceling"
          ? t(
              "Renewal canceled at period end.",
              "Renovación cancelada al final del período.",
              "Renovação cancelada no fim do período.",
            )
          : r.state || t("Saved", "Guardado", "Salvo"),
      );
      if (tab === "owner") await account.refetch();
      else await history.refetch();
    } catch {
      setMessage(problem);
    } finally {
      setBusy(false);
    }
  }
  const amount = Number(jmd);
  const plan = d?.bills.find(
    (b) => b.kind === "plan" && ["paid", "review", "due"].includes(b.state),
  );
  const enrollment = (kind: string) =>
    ["quote", "callback"].includes(kind)
      ? t(
          "J$500 per accepted lead",
          "J$500 por cliente aceptado",
          "J$500 por lead aceito",
        )
      : ["appointment", "hotel", "table"].includes(kind)
        ? t(
            "J$200 per fulfilled booking",
            "J$200 por reserva cumplida",
            "J$200 por reserva realizada",
          )
        : t(
            "List for sponsorship · 15% fee",
            "Ofrecer patrocinio · 15% de tarifa",
            "Oferecer patrocínio · taxa de 15%",
          );
  const total = f
    ? Number(f.ticketFees) +
      Number(f.passBlocks) +
      f.streams.reduce((s, x) => s + Number(x.fees), 0)
    : 0;
  return (
    <main className="min-h-screen bg-zinc-950 px-4 py-12 text-white">
      <div className="mx-auto max-w-4xl space-y-6">
        <Link className="text-orange-300" to="/merchant/acquisition">
          {t("Manage offers", "Gestionar ofertas", "Gerenciar ofertas")}
        </Link>
        <h1 className="font-serif text-4xl">
          {t(
            "Billing & results",
            "Cobros y resultados",
            "Cobranças e resultados",
          )}
        </h1>
        <nav className="flex flex-wrap gap-3">
          {[
            ["owner", t("Business", "Empresa", "Empresa")],
            [
              "sponsor",
              t("Sponsor an offer", "Patrocinar oferta", "Patrocinar oferta"),
            ],
            [
              "finance",
              t("Platform finance", "Finanzas internas", "Finanças internas"),
            ],
          ].map(([id, label]) => (
            <button
              key={id}
              disabled={busy}
              className={id === tab ? button : "p-2 underline"}
              onClick={() => {
                setMessage("");
                setParams({ tab: id });
              }}
            >
              {label}
            </button>
          ))}
        </nav>
        {message && <p role="status">{message}</p>}
        {due && (
          <p role="status">
            {status.error
              ? problem
              : status.data?.state ||
                t(
                  "Checking payment…",
                  "Verificando pago…",
                  "Verificando pagamento…",
                )}
          </p>
        )}
        {[account, finance, sponsors, history, owners].some(
          (q) => q.isLoading,
        ) && <p>{t("Loading…", "Cargando…", "Carregando…")}</p>}
        {[finance, sponsors, history, owners].some((q) => q.isError) && (
          <p role="alert">{problem}</p>
        )}
        {tab === "owner" && (
          <>
            {owners.data?.length === 0 && (
              <Link className="underline" to="/contact?service=access">
                {ownerOnly}{" "}
                {t("Request access", "Solicitar acceso", "Solicitar acesso")}
              </Link>
            )}
            {!!owners.data?.length && (
              <label>
                {t("Organization", "Organización", "Organização")}{" "}
                <select
                  className="rounded bg-zinc-800 p-2"
                  value={org}
                  disabled={busy}
                  onChange={(e) => {
                    setMessage("");
                    setParams({ org: e.target.value });
                  }}
                >
                  {owners.data.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {account.error && (
              <p>{account.error.message === "access" ? ownerOnly : problem}</p>
            )}
            {d && (
              <>
                <section className={panel}>
                  <h2 className="text-xl font-bold">
                    {t("Offer terms", "Condiciones", "Condições")}
                  </h2>
                  <p>
                    {t(
                      "Enable per offer. Only new requests qualify. Fees are billed once and paid manually. Close the offer to stop new requests.",
                      "Activa por oferta. Solo solicitudes nuevas. Paga cada cargo una vez manualmente. Cierra la oferta para detener solicitudes.",
                      "Ative por oferta. Apenas novos pedidos. Pague cada cobrança uma vez manualmente. Feche a oferta para parar pedidos.",
                    )}
                  </p>
                  {!d.offers.length && (
                    <Link
                      className="block underline"
                      to="/merchant/acquisition?kind=quote"
                    >
                      {t("Create an offer", "Crear oferta", "Criar oferta")}
                    </Link>
                  )}
                  {d.offers.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3"
                    >
                      <span>
                        {o.title} · {enrollment(o.kind)}
                      </span>
                      {o.since ? (
                        <span>{t("Active", "Activo", "Ativo")}</span>
                      ) : (
                        <button
                          className={button}
                          disabled={busy}
                          onClick={() => {
                            if (
                              window.confirm(
                                o.title + " · " + enrollment(o.kind),
                              )
                            )
                              void act("enroll", { offer: o.id });
                          }}
                        >
                          {t(
                            "Accept terms",
                            "Aceptar condiciones",
                            "Aceitar condições",
                          )}
                        </button>
                      )}
                    </div>
                  ))}
                </section>
                <section className={panel}>
                  <h2 className="text-xl font-bold">
                    {t(
                      "Organization reports & JSON export",
                      "Informes y descarga JSON",
                      "Relatórios e exportação JSON",
                    )}{" "}
                    · J$5,000/{t("month", "mes", "mês")}
                  </h2>
                  <p>
                    {t(
                      "Automatically renews monthly until canceled. Includes requests, completions and repeat business across all offers.",
                      "Renovación mensual automática hasta cancelar. Incluye solicitudes, resultados y clientes recurrentes.",
                      "Renovação automática mensal até cancelar. Inclui pedidos, resultados e clientes recorrentes.",
                    )}
                  </p>
                  {(!plan || plan.state === "due") && (
                    <button
                      className={button}
                      disabled={busy}
                      onClick={() => act("plan")}
                    >
                      {t(
                        "Subscribe via Stripe",
                        "Suscribirse con Stripe",
                        "Assinar via Stripe",
                      )}
                    </button>
                  )}
                  {plan?.canceling && (
                    <p>
                      {t(
                        "Renewal canceled",
                        "Renovación cancelada",
                        "Renovação cancelada",
                      )}
                    </p>
                  )}
                  {plan &&
                    ["paid", "review"].includes(plan.state) &&
                    !plan.canceling && (
                      <button
                        className="underline"
                        disabled={busy}
                        onClick={() => {
                          if (
                            confirm(
                              t(
                                "Stop renewal?",
                                "¿Cancelar renovación?",
                                "Cancelar renovação?",
                              ),
                            )
                          )
                            void act("cancel", {
                              ref: plan.id,
                              accept: "cancel",
                            });
                        }}
                      >
                        {t(
                          "Cancel renewal",
                          "Cancelar renovación",
                          "Cancelar renovação",
                        )}
                      </button>
                    )}
                  {d.active && d.report && (
                    <>
                      <p>
                        {t("Access through", "Acceso hasta", "Acesso até")}{" "}
                        {d.expiry?.slice(0, 10)}
                      </p>
                      <button
                        className={button}
                        onClick={() => download(d.report || [])}
                      >
                        {t("Download JSON", "Descargar JSON", "Baixar JSON")}
                      </button>
                      <div className="overflow-auto">
                        <table className="w-full text-left text-sm">
                          <thead>
                            <tr>
                              {[
                                "Offer",
                                "Requests",
                                "Completed",
                                "Customers",
                                "JMD",
                              ].map((x) => (
                                <th key={x}>{x}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {d.report.map((r) => (
                              <tr key={String(r.id)}>
                                {[
                                  "title",
                                  "requests",
                                  "completed",
                                  "customers",
                                  "reported_jmd",
                                ].map((k) => (
                                  <td key={k}>{String(r[k])}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </section>
                <section className={panel}>
                  <h2 className="font-bold">
                    {t("Fees due", "Cargos pendientes", "Taxas pendentes")} ·{" "}
                    {money(
                      d.bills
                        .filter(
                          (b) =>
                            b.state === "due" &&
                            ["booking", "lead"].includes(b.kind),
                        )
                        .reduce((s, b) => s + b.fee, 0),
                    )}
                  </h2>
                  {d.bills.map((b) => (
                    <div
                      className="flex flex-wrap items-center justify-between gap-3"
                      key={b.id}
                    >
                      <span>
                        {b.created.slice(0, 10)} · {b.title} · {b.kind} ·{" "}
                        {money(b.amount)} · {b.state}
                      </span>
                      {b.state === "due" &&
                        ["lead", "booking"].includes(b.kind) && (
                          <button
                            className={button}
                            disabled={busy}
                            onClick={() => act("pay", { ref: b.id })}
                          >
                            {t("Pay", "Pagar", "Pagar")}
                          </button>
                        )}
                    </div>
                  ))}
                </section>
              </>
            )}
          </>
        )}
        {tab === "sponsor" && (
          <section className={panel}>
            <label>
              {t(
                "Total sponsorship in JMD",
                "Patrocinio total en JMD",
                "Patrocínio total em JMD",
              )}{" "}
              <input
                type="number"
                min="100"
                max="999999"
                className="w-36 rounded bg-zinc-800 p-2"
                value={jmd}
                onChange={(e) => setJmd(e.target.value)}
              />
            </label>
            <p>
              {t("Promorang fee", "Tarifa Promorang", "Taxa Promorang")} 15% ·{" "}
              {money(amount * 15)} ·{" "}
              {t("Organizer", "Organizador", "Organizador")}{" "}
              {money(amount * 85)}
            </p>
            <p>
              {t(
                "Funds transfer at payment. Results count all offer completions, including activity before sponsorship.",
                "Se transfiere al pagar. Se cuentan todas las acciones completadas, incluso anteriores al patrocinio.",
                "Repasse no pagamento. Inclui todas as conclusões da oferta, mesmo anteriores ao patrocínio.",
              )}
            </p>
            {sponsors.data?.length === 0 && (
              <Link className="underline" to="/contact?service=sponsorship">
                {t(
                  "No eligible offers yet. Request a proposal.",
                  "Sin ofertas disponibles. Solicita una propuesta.",
                  "Sem ofertas disponíveis. Solicite uma proposta.",
                )}
              </Link>
            )}
            {sponsors.data?.map((o) => (
              <article
                key={o.id}
                className="space-y-2 border-t border-white/20 pt-3"
              >
                <strong>
                  {o.name} · {o.title}
                </strong>
                <p>{o.terms}</p>
                <button
                  disabled={
                    busy ||
                    !Number.isInteger(amount) ||
                    amount < 100 ||
                    amount > 999999
                  }
                  className={button}
                  onClick={() => act("sponsor", { offer: o.id, jmd: amount })}
                >
                  {t("Fund via Stripe", "Pagar con Stripe", "Pagar via Stripe")}{" "}
                  · {money(amount * 100)}
                </button>
              </article>
            ))}
            {history.data?.map((b) => (
              <p key={b.id}>
                {b.title} · {money(b.amount)} · {b.state} · {b.completions}{" "}
                {t("completions", "acciones completadas", "conclusões")}
              </p>
            ))}
          </section>
        )}
        {tab === "finance" && f && (
          <section className={panel}>
            <h2 className="text-3xl">{money(total)}</h2>
            <p>
              {t(
                "Recorded fees and pass sales before costs, excluding shop and held payments. Lifetime totals.",
                "Tarifas y pases antes de costos, sin tienda ni pagos retenidos. Totales históricos.",
                "Taxas e passes antes dos custos, sem loja e pagamentos retidos. Totais históricos.",
              )}
            </p>
            {Object.entries(f)
              .filter(([, v]) => typeof v === "number")
              .map(([k, v]) => (
                <div key={k} className="flex justify-between">
                  <span>
                    {k.replace(/[A-Z]/g, (x) => " " + x.toLowerCase())}
                  </span>
                  <strong>
                    {["ticketFees", "passBlocks", "outstanding"].includes(k)
                      ? money(Number(v))
                      : String(v)}
                  </strong>
                </div>
              ))}
            {f.streams.map((x) => (
              <p key={x.kind}>
                {x.kind} · {x.payments} · {money(x.fees)}
              </p>
            ))}
            {f.shop.map((x) => (
              <p key={x.currency}>
                {t("Shop fees", "Tarifas de tienda", "Taxas da loja")} ·{" "}
                {x.currency} {x.fees}
              </p>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}
