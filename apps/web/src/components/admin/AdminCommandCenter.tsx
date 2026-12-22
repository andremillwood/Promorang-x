import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Activity, ArrowRight, Building2, Calendar, CircleDollarSign, Clock, LifeBuoy, RefreshCw, ShieldCheck, Target, Users, WalletCards } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { API_BASE_URL } from "@/lib/api";
import { useModerationOverview } from "@/hooks/useAdmin";
import type { Prospect } from "@/lib/merchant-growth";
import { Button } from "@/components/ui/button";
import { currentUiLocale } from "@/i18n/geo-locale";

const API_URL = import.meta.env.VITE_API_URL || "https://api.promorang.co";
type CrmSummary = { total: number; qualified: number; overdue: number; byStakeholder: Record<string, number> };
type Operations = { support: { open_escalations: number; high_priority_open: number }; redemptions: { pending_requests: number }; kyc: { pending_review: number } };
const number = (v: number | undefined | null) => v == null || !Number.isFinite(v) ? "Unavailable" : v.toLocaleString(currentUiLocale());

async function getJson<T>(url: string, token: string): Promise<T> {
  const response = await fetch(url, { headers: { Authorization: "Bearer " + token } });
  const payload = await response.json();
  if (!response.ok || payload.success === false) throw new Error("Data source unavailable");
  return payload as T;
}

export function AdminCommandCenter() {
  const { session, user } = useAuth();
  const token = session?.access_token || "";
  const merchants = useQuery({
    queryKey: ["external-pipeline", user?.id],
    enabled: !!user && !!token,
    retry: false,
    queryFn: async (): Promise<Prospect[]> => {
      const { data, error } = await (supabase as any).rpc("external_pipeline", {});
      if (error || !Array.isArray(data)) throw new Error(error?.message || "Merchant pipeline unavailable");
      return data;
    },
  });
  const crm = useQuery({
    queryKey: ["admin-command-crm", user?.id],
    enabled: !!token,
    queryFn: async () => {
      const payload = await getJson<{ data: CrmSummary }>(API_BASE_URL + "/leads/admin/summary", token);
      if (!payload.data || !Number.isFinite(payload.data.total)) throw new Error("CRM summary unavailable");
      return payload.data;
    },
  });
  const operations = useQuery({
    queryKey: ["admin-command-operations", user?.id],
    enabled: !!token,
    queryFn: () => getJson<Operations>(API_URL + "/api/admin/operations/overview", token),
  });
  const moderation = useModerationOverview();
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
  const fetching = [merchants, crm, operations, moderation].some(q => q.isFetching);
  const failed = [merchants, crm, operations, moderation].some(q => q.isError);
  const queues = [
    { label: "Assign merchant prospects", value: unassigned, href: "/admin/merchants", icon: Users, detail: "Assign ownership and verify contact details." },
    { label: "Overdue merchant follow-ups", value: overdue, href: "/admin/merchants", icon: Clock, detail: "Record the next action and follow-up date." },
    { label: "Overdue CRM follow-ups", value: crmData?.overdue, href: "/admin?tab=leads", icon: Target, detail: "Advance qualified merchant, organizer and brand opportunities." },
    { label: "Brand and sponsor leads", value: crmData?.byStakeholder ? crmData.byStakeholder.brand ?? 0 : undefined, href: "/admin?tab=leads", icon: Building2, detail: "Qualify budgets and campaign objectives." },
    { label: "Publish and distribute opportunities", value: undefined, href: "/admin?tab=moments", icon: Calendar, detail: "Review owner claims, event inventory and promotion readiness." },
    { label: "Review commercial receipts", value: undefined, href: "/admin?tab=commerce", icon: CircleDollarSign, detail: "Reconcile collected funds separately from claims and orders." },
  ];
  const trust = [
    { label: "High-priority support", value: op?.support?.high_priority_open, href: "/admin?tab=support", icon: LifeBuoy },
    { label: "Open support escalations", value: op?.support?.open_escalations, href: "/admin?tab=support", icon: Activity },
    { label: "Pending proof reviews", value: mod?.pending_proofs, href: "/admin?tab=verification-hub", icon: ShieldCheck },
    { label: "Pending content reviews", value: mod?.pending_content, href: "/admin?tab=verification-hub", icon: ShieldCheck },
    { label: "Pending payouts", value: op?.redemptions?.pending_requests, href: "/admin?tab=payouts", icon: WalletCards },
    { label: "Pending KYC", value: op?.kyc?.pending_review, href: "/admin?tab=verification-hub", icon: ShieldCheck },
  ];
  const tiles = [
    { label: "Merchant prospects", value: rows?.length, href: "/admin/merchants", note: "External pipeline" },
    { label: "Qualified inbound leads", value: crmData?.qualified, href: "/admin?tab=leads", note: "Diagnostic CRM" },
    { label: "Merchants with live offers", value: live, href: "/admin/merchants", note: "Merchant accounts with live offers" },
    { label: "Paying merchants", value: paying, href: "/admin/merchants", note: "Recorded merchant payments" },
  ];
  const steps = [{ label: "Research", value: research }, { label: "Contact recorded", value: contacted }, { label: "Live", value: live }, { label: "Paying", value: paying }];

  return <div className="space-y-6 text-white">
    <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#141416] p-5 sm:p-7">
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-[#ffab75]">Business operations / Today</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Build the market.</h2>
        <p className="mt-2 max-w-xl text-sm leading-6 text-white/70">Acquire customers, activate opportunities, verify outcomes and collect revenue. Resolve risk before moving value.</p>
      </div>
      <Button variant="outline" disabled={fetching} onClick={() => { void Promise.all([merchants.refetch(), crm.refetch(), operations.refetch(), moderation.refetch()]); }} className="min-h-11 border-white/20 bg-transparent text-white hover:bg-white/10">
        <RefreshCw className={fetching ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"} />Refresh
      </Button>
      {failed && <p role="alert" className="w-full rounded-lg border border-amber-400/40 bg-amber-400/10 p-3 text-sm text-amber-200">One or more sources are unavailable. Missing data is not zero activity. Refresh or open the relevant workspace.</p>}
    </section>

    <section aria-label="Commercial indicators" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {tiles.map(t => <Link key={t.label} to={t.href} className="group rounded-xl border border-white/10 bg-[#19191D] p-5 hover:border-[#ff6500]/50 focus-visible:outline focus-visible:outline-[#ffab75]">
        <p className="text-sm font-medium text-white/70">{t.label}</p>
        <p className="mt-3 text-3xl font-semibold tabular-nums tracking-tight">{fetching && t.value == null ? "Loading…" : number(t.value)}</p>
        <p className="mt-2 flex items-center justify-between gap-2 text-xs text-white/60">{t.note}<ArrowRight className="h-4 w-4 shrink-0 text-[#ffab75]" /></p>
      </Link>)}
    </section>

    <div className="grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section aria-labelledby="commercial-work" className="rounded-2xl border border-white/10 bg-[#141416] p-5">
        <h2 id="commercial-work" className="text-lg font-semibold">Commercial work</h2>
        <p className="mt-1 text-sm text-white/65">Move stakeholders toward real outcomes.</p>
        <div className="mt-3 divide-y divide-white/10">
          {queues.map(q => <Link key={q.label} to={q.href} className="group flex min-h-16 items-center gap-3 py-3 focus-visible:outline focus-visible:outline-[#ffab75]">
            <q.icon className="h-5 w-5 shrink-0 text-[#ffab75]" aria-hidden="true" />
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold">{q.label}</p><p className="mt-1 text-xs leading-5 text-white/60">{q.detail}</p></div>
            <span className="text-sm font-semibold tabular-nums text-white/80">{q.value == null && (q.label === "Publish and distribute opportunities" || q.label === "Review commercial receipts") ? "Open" : number(q.value)}</span><ArrowRight className="h-4 w-4 shrink-0 text-white/50 group-hover:text-[#ffab75]" />
          </Link>)}
        </div>
      </section>
      <section aria-labelledby="merchant-flow" className="rounded-2xl border border-white/10 bg-[#141416] p-5">
        <h2 id="merchant-flow" className="text-lg font-semibold">Merchant activation</h2>
        <p className="mt-1 text-sm text-white/65">Recorded milestones; not a sequential conversion cohort.</p>
        <div className="mt-5 space-y-5">
          {steps.map(s => <div key={s.label}>
            <div className="flex justify-between gap-2 text-sm"><span className="text-white/75">{s.label}</span><span className="tabular-nums">{number(s.value)}</span></div>
            {rows && s.value != null && <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#ff6500]" style={{ width: (rows.length ? Math.min(100, s.value / rows.length * 100) : 0) + "%" }} /></div>}
          </div>)}
        </div>
        <Link to="/admin/merchants" className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#ff6500] px-4 text-sm font-semibold text-black hover:bg-[#ff853b]">Open merchant pipeline <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </div>

    <section aria-labelledby="risk-work" className="rounded-2xl border border-white/10 bg-[#141416] p-5">
      <h2 id="risk-work" className="text-lg font-semibold">Risk and operational exceptions</h2>
      <p className="mt-1 text-sm text-white/65">Resolve financial, identity and trust exceptions independently of queue size.</p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {trust.map(q => <Link key={q.label} to={q.href} className="flex min-h-16 items-center gap-3 rounded-lg border border-white/10 px-3 py-2 hover:border-[#ff6500]/40">
          <q.icon className="h-4 w-4 shrink-0 text-[#ffab75]" /><span className="flex-1 text-sm text-white/80">{q.label}</span><span className="text-sm font-semibold tabular-nums">{number(q.value)}</span>
        </Link>)}
      </div>
    </section>
    <section aria-label="More operating tools" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {[{ label: "Campaign planning", href: "/admin?tab=compiler", icon: Target }, { label: "Distribution and broadcast", href: "/admin?tab=promopush", icon: Activity }, { label: "Audit and integrity", href: "/admin?tab=audit", icon: ShieldCheck }].map(t => <Link key={t.label} to={t.href} className="flex min-h-14 items-center gap-3 rounded-xl border border-white/10 bg-[#19191D] px-4 text-sm font-medium hover:border-[#ff6500]/40"><t.icon className="h-4 w-4 text-[#ffab75]" />{t.label}<ArrowRight className="ml-auto h-4 w-4 text-white/50" /></Link>)}
    </section>
  </div>;
}
export default AdminCommandCenter;
