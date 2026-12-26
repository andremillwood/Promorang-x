import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Building2, Calendar, CircleDollarSign, Clock, LifeBuoy, RefreshCw, ShieldCheck, Target, Users, WalletCards } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { API_BASE_URL } from "@/lib/api";
import { useModerationOverview } from "@/hooks/useAdmin";
import type { Prospect } from "@/lib/merchant-growth";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nContext";
import { useAdminCopy } from "@/i18n/admin-operations-copy";

type CrmSummary = { total: number; qualified: number; overdue: number; byStakeholder: Record<string, number> };
type Operations = { support: { open_escalations: number; high_priority_open: number }; redemptions: { pending_requests: number }; kyc: { pending_review: number } };
type OperatingSummary = { asOf: string; metrics: Record<string, { count: number | null; status: "available" | "unavailable" }> };

async function getJson<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  const payload = await response.json();
  if (!response.ok || payload.success === false) throw new Error(String(response.status));
  return payload as T;
}

export function AdminCommandCenter({ auditAvailable = true }: { auditAvailable?: boolean }) {
  const { session, user } = useAuth();
  const copy = useAdminCopy();
  const { formatNumber, formatDate, formatTime } = useI18n();
  const number = (v: number | undefined | null, loading = false) => v == null || !Number.isFinite(v) ? copy(loading ? "Loading…" : "Unavailable") : formatNumber(v);
  const metricClass = (value: number | null | undefined) => value != null && Number.isFinite(value) ? "admin-type-number" : "admin-type-status";
  const token = session?.access_token || "";
  const merchants = useQuery({
    queryKey: ["external-pipeline", user?.id],
    enabled: !!user && !!token,
    retry: false,
    queryFn: async (): Promise<Prospect[]> => {
      const { data, error } = await (supabase as any).rpc("external_pipeline", {});
      if (error || !Array.isArray(data)) throw new Error(error?.message);
      return data;
    },
  });
  const crm = useQuery({
    queryKey: ["admin-command-crm", user?.id],
    enabled: !!user && !!token,
    queryFn: async () => {
      const payload = await getJson<{ data: CrmSummary }>(API_BASE_URL + "/leads/admin/summary", token);
      if (!payload.data || !Number.isFinite(payload.data.total)) throw new Error();
      return payload.data;
    },
  });
  const operations = useQuery({
    queryKey: ["admin-command-operations", user?.id],
    enabled: !!user && !!token,
    queryFn: () => getJson<Operations>(API_BASE_URL + "/admin/operations/overview", token),
  });
  const moderation = useModerationOverview();
  const operating = useQuery({
    queryKey: ["admin-operating-summary", user?.id],
    enabled: !!user && !!token,
    retry: false,
    queryFn: async () => {
      const result = await getJson<{ data: OperatingSummary }>(API_BASE_URL + "/admin/operating-summary", token);
      if (!result.data?.metrics || !result.data.asOf) throw new Error();
      return result.data;
    },
  });
  const metric = (name: string) => {
    const value = operating.isError ? undefined : operating.data?.metrics[name];
    return value?.status === "available" ? value.count ?? undefined : undefined;
  };
  const rows = merchants.isError ? undefined : merchants.data;
  const crmData = crm.isError ? undefined : crm.data;
  const op = operations.isError ? undefined : operations.data;
  const mod = moderation.isError ? undefined : moderation.data?.summary;
  const count = (fn: (p: Prospect) => boolean) => rows?.filter(fn).length;
  const active = (p: Prospect) => !["lost", "suppressed"].includes(p.stage);
  const overdue = count(p => active(p) && !!p.next_at && Date.parse(p.next_at) <= Date.now());
  const unassigned = count(p => active(p) && !p.assigned);
  const research = count(p => p.stage === "research");
  const contacted = count(p => !!p.timeline?.some(e => e.action === "contact"));
  const paying = count(p => p.paid > 0);
  const live = count(p => p.live > 0);
  const fetching = [merchants, crm, operations, moderation, operating].some(q => q.isFetching);
  const failed = [merchants, crm, operations, moderation, operating].some(q => q.isError) || Object.values(operating.data?.metrics ?? {}).some(m => m.status === "unavailable");
  const queues = [
    { labelKey: "Assign merchant prospects", value: unassigned, loading: merchants.isLoading, href: "/admin/merchants?queue=unassigned", icon: Users },
    { labelKey: "Overdue merchant follow-ups", value: overdue, loading: merchants.isLoading, href: "/admin/merchants?queue=due", icon: Clock },
    { labelKey: "Overdue CRM follow-ups", value: crmData?.overdue, loading: crm.isLoading, href: "/admin?tab=leads", icon: Target },
    { labelKey: "Brand leads", value: crmData?.byStakeholder ? crmData.byStakeholder.brand ?? 0 : undefined, loading: crm.isLoading, href: "/admin?tab=leads&stakeholder=brand", icon: Building2 },
    { labelKey: "Future public Moments", value: metric("futurePublicMoments"), loading: operating.isLoading, href: "/admin?tab=moments", icon: Calendar },
    { labelKey: "Issued or pending receipts", value: metric("pendingReceipts"), loading: operating.isLoading, href: "/admin?tab=commerce", icon: CircleDollarSign },
  ];
  const trust = [
    { labelKey: "High-priority support", value: op?.support?.high_priority_open, loading: operations.isLoading, href: "/admin?tab=support", icon: LifeBuoy },
    { labelKey: "Open support escalations", value: op?.support?.open_escalations, loading: operations.isLoading, href: "/admin?tab=support", icon: Activity },
    { labelKey: "Pending proof reviews", value: mod?.pending_proofs, loading: moderation.isLoading, href: "/admin?tab=verification-hub", icon: ShieldCheck },
    { labelKey: "Pending content reviews", value: mod?.pending_content, loading: moderation.isLoading, href: "/admin?tab=verification-hub", icon: ShieldCheck },
    { labelKey: "Pending payouts", value: op?.redemptions?.pending_requests, loading: operations.isLoading, href: "/admin?tab=payouts", icon: WalletCards },
    { labelKey: "Pending KYC", value: op?.kyc?.pending_review, loading: operations.isLoading, href: "/admin?tab=verification-hub", icon: ShieldCheck },
  ];
  const tiles = [
    { labelKey: "Merchant prospects", value: rows?.length, loading: merchants.isLoading, href: "/admin/merchants", noteKey: "External pipeline" },
    { labelKey: "Qualified inbound leads", value: crmData?.qualified, loading: crm.isLoading, href: "/admin?tab=leads", noteKey: "Diagnostic CRM" },
    { labelKey: "Merchants with live offers", value: live, loading: merchants.isLoading, href: "/admin/merchants", noteKey: "External pipeline" },
    { labelKey: "Paying merchants", value: paying, loading: merchants.isLoading, href: "/admin/merchants", noteKey: "Recorded merchant payments" },
  ];
  const steps = [{ labelKey: "Research", value: research }, { labelKey: "Contact recorded", value: contacted }, { labelKey: "Live", value: live }, { labelKey: "Paying", value: paying }];

  const market = [
    { labelKey: "Registered merchants", value: metric("merchants"), href: "/admin/merchants" },
    { labelKey: "Brand accounts", value: metric("brands"), href: "/admin?tab=leads" },
    { labelKey: "Advertiser accounts", value: metric("advertisers"), href: "/admin?tab=leads" },
    { labelKey: "Sponsorship requests", value: metric("sponsorshipRequests"), href: "/admin?tab=leads" },
    { labelKey: "Moments", value: metric("moments"), href: "/admin?tab=moments" },
    { labelKey: "Guest RSVPs", value: metric("guestRsvps"), href: "/admin?tab=moments" },
    { labelKey: "Check-ins", value: metric("checkins"), href: "/admin?tab=moments" },
    { labelKey: "PromoPush campaigns", value: metric("promoPushCampaigns"), href: "/admin?tab=promopush" },
  ];
  const finance = [
    { labelKey: "Commerce orders", value: metric("commerceOrders"), href: "/admin?tab=commerce" },
    { labelKey: "Paid orders", value: metric("paidOrders"), href: "/admin?tab=commerce" },
    { labelKey: "Receipt records", value: metric("receiptRecords"), href: "/admin?tab=commerce" },
    { labelKey: "Issued tickets", value: metric("issuedTickets"), href: "/admin?tab=moments" },
    { labelKey: "Recorded allocation entries", value: metric("allocations"), href: "/admin?tab=commerce" },
    { labelKey: "Funding event records", value: metric("fundingEvents"), href: "/admin?tab=commerce" },
    { labelKey: "Unprocessed payment events", value: metric("unprocessedWebhooks"), href: undefined },
  ];
  const queueRank = (value: number | undefined) => value != null && Number.isFinite(value) ? (value > 0 ? 0 : 2) : 1;
  const prioritize = <T extends { value: number | undefined }>(items: T[]) => [...items].sort((a,b) => queueRank(a.value) - queueRank(b.value));
  const metricPanel = (title: string, items: Array<{ labelKey: string; value: number | undefined; href?: string }>, note?: string) => (
    <section className="border-t border-border pt-5">
      <h2 className="text-lg font-semibold">{copy(title)}</h2>
      {note && <p className="mt-1 text-sm text-muted-foreground">{copy(note)}</p>}
      <div className="mt-3 grid gap-x-5 sm:grid-cols-2 xl:grid-cols-4">
        {items.map(item => {
          const content = <><p className="text-sm font-medium text-muted-foreground">{copy(item.labelKey)}</p>
          <p className={`mt-1 flex items-center justify-between gap-2 ${metricClass(item.value)}`}>{number(item.value, operating.isLoading)}{item.href && <ArrowRight className="h-4 w-4 text-primary" aria-hidden="true" />}</p></>;
          return item.href ? <Link key={item.labelKey} to={item.href} className="min-h-16 border-b border-border py-3 focus-visible:outline focus-visible:outline-primary">{content}</Link> :
            <div key={item.labelKey} className="min-h-16 border-b border-border py-3">{content}</div>;
        })}
      </div>
    </section>
  );
  return <div className="admin-type-surface space-y-4 text-foreground">
    <section className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 border-b border-border pb-3">
      <h2 className="text-xl font-semibold tracking-tight">{copy("Today’s work")}</h2>
      <Button variant="outline" disabled={fetching} onClick={() => { void Promise.all([merchants.refetch(), crm.refetch(), operations.refetch(), moderation.refetch(), operating.refetch()]); }} className="min-h-12 border-border bg-transparent text-foreground hover:bg-muted">
        <RefreshCw aria-hidden="true" className={fetching ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />{copy("Refresh")}
      </Button>
      {!operating.isError && operating.data?.asOf && <p className="col-span-2 text-sm tabular-nums text-muted-foreground">{copy("Last updated")} · {formatDate(operating.data.asOf)} {formatTime(operating.data.asOf)}</p>}
      {failed && <p role="alert" className="col-span-2 mt-2 border-l-2 border-amber-400 bg-amber-400/10 p-3 text-sm text-foreground">{copy("One or more sources are unavailable. Missing data is not zero activity.")}</p>}
    </section>

    <div className="grid gap-6 xl:grid-cols-2">
      <section aria-labelledby="commercial-work" className="min-w-0">
        <h2 id="commercial-work" className="text-lg font-semibold">{copy("Commercial work")}</h2>
        
        <div className="mt-3 divide-y divide-border">
          {prioritize(queues).map(q => <Link key={copy(q.labelKey)} to={q.href} className="group flex min-h-12 items-center gap-3 py-2 focus-visible:outline focus-visible:outline-[#ffab75]">
            <q.icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0 flex-1"><p className="text-sm font-medium">{copy(q.labelKey)}</p></div>
            <span className={`min-w-0 max-w-[42%] shrink-0 break-words text-right text-sm tabular-nums ${q.value != null && q.value > 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{number(q.value, q.loading)}</span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
          </Link>)}
        </div>
      </section>
    <section aria-labelledby="risk-work" className="min-w-0 border-t border-border pt-4 xl:border-0 xl:pt-0">
      <h2 id="risk-work" className="text-lg font-semibold">{copy("Risk and operational exceptions")}</h2>

      <div className="mt-3 divide-y divide-border">
        {prioritize(trust).map(q => <Link key={q.labelKey} to={q.href} className="flex min-h-12 items-center gap-3 py-2 focus-visible:outline focus-visible:outline-primary">
          <q.icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="min-w-0 flex-1 text-sm text-foreground">{copy(q.labelKey)}</span><span className={`min-w-0 max-w-[42%] shrink-0 break-words text-right text-sm tabular-nums ${q.value != null && q.value > 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{number(q.value, q.loading)}</span><ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Link>)}
      </div>
    </section>
    </div>
    <div className="grid items-start gap-6 border-t border-border pt-4 xl:grid-cols-2">
    <section aria-label={copy("Commercial indicators")} className="grid grid-cols-2 gap-x-4">
      {tiles.map(t => <Link key={copy(t.labelKey)} to={t.href} className="group min-w-0 border-b border-border px-2 py-3 focus-visible:outline focus-visible:outline-primary">
        <p className="text-sm font-medium text-muted-foreground">{copy(t.labelKey)}</p>
        <p className={`mt-2 ${metricClass(t.value)}`}>{number(t.value, t.loading)}</p>
        <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted-foreground">{copy(t.noteKey)}<ArrowRight className="h-4 w-4 shrink-0 text-primary" /></p>
      </Link>)}
    </section>

      <section aria-labelledby="merchant-flow" className="min-w-0 border-t border-border pt-4 xl:border-0 xl:pt-0">
        <h2 id="merchant-flow" className="text-lg font-semibold">{copy("Merchant activation")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{copy("Recorded milestones; not a sequential conversion cohort.")}</p>
        <div className="mt-4 space-y-4">
          {steps.map(s => <div key={copy(s.labelKey)}>
            <div className="flex justify-between gap-2 text-sm"><span className="text-muted-foreground">{copy(s.labelKey)}</span><span className="tabular-nums">{number(s.value, merchants.isLoading)}</span></div>
            {rows && s.value != null && <div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-[#ff6500]" style={{ width: (rows.length ? Math.min(100, s.value / rows.length * 100) : 0) + "%" }} /></div>}
          </div>)}
        </div>
        <Link to="/admin/merchants" className="mt-4 inline-flex min-h-12 items-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{copy("Open merchant pipeline")} <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </div>
    {metricPanel("Market activity", market)}
    {metricPanel("Finance and transaction records", finance, "Counts are operational records, not recognized revenue.")}
    <section aria-label={copy("Tools")} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {[{ labelKey: "Campaign planning", href: "/admin?tab=compiler", icon: Target }, { labelKey: "Distribution and broadcast", href: "/admin?tab=promopush", icon: Activity }, { labelKey: "Audit ledger (master admin only)", href: "/admin?tab=audit", icon: ShieldCheck }].filter(t => t.href !== "/admin?tab=audit" || auditAvailable).map(t => <Link key={t.labelKey} to={t.href} className="flex min-h-14 items-center gap-3 border-b border-border py-2 text-sm font-medium focus-visible:outline focus-visible:outline-primary"><t.icon className="h-4 w-4 text-primary" />{copy(t.labelKey)}<ArrowRight className="ml-auto h-4 w-4 text-muted-foreground" /></Link>)}
    </section>
  </div>;
}
export default AdminCommandCenter;
