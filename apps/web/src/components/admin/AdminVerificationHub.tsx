import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw } from "lucide-react";
import { useModerationOverview } from "@/hooks/useAdmin";
import { useAdminCopy } from "@/i18n/admin-operations-copy";
import { useI18n } from "@/i18n/I18nContext";
import { AdminModerationTab } from "@/components/admin/AdminModerationTab";
import { Button } from "@/components/ui/button";

export function AdminVerificationHub({ platformAdmin = false, auditAvailable = false }: { platformAdmin?: boolean; auditAvailable?: boolean }) {
  const copy = useAdminCopy();
  const { formatNumber } = useI18n();
  const moderation = useModerationOverview();
  const summary = moderation.isError ? undefined : moderation.data?.summary;
  const metrics = [
    { label: "Proof claims waiting", count: summary?.pending_proofs },
    { label: "Content waiting", count: summary?.pending_content },
    { label: "Verified check-ins", count: summary?.total_check_ins },
  ];
  const number = (v: number | undefined) => moderation.isLoading ? copy("Loading…") :
    typeof v === "number" && Number.isFinite(v) ? formatNumber(v) : copy("Unavailable");
  return (
    <div className="admin-type-surface space-y-6 text-foreground" data-admin-trust-surface>
      <header className="border-b border-border pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">{copy("Verification")}</h2>
            <p className="admin-type-support mt-1 text-muted-foreground">{copy("Review evidence, record the decision and retain the reason.")}</p>
          </div>
          <Button type="button" variant="outline" className="min-h-11" disabled={moderation.isFetching} onClick={() => moderation.refetch()}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true"/>{copy("Refresh")}
          </Button>
        </div>
        <p className="admin-type-support mt-3 text-muted-foreground">{copy("Approval does not establish payment; proof submission does not establish attendance.")}</p>
      </header>
      {moderation.isError && <p role="alert" className="border-y border-destructive/30 py-3 text-sm font-medium text-foreground">{copy("Verification data unavailable")}</p>}
      <dl aria-busy={moderation.isLoading} className="grid grid-cols-1 gap-y-2 border-b border-border pb-4 sm:grid-cols-3 sm:gap-6">
        {metrics.map(metric => <div className="min-w-0 py-2" key={metric.label}>
          <dt className="text-sm text-muted-foreground">{copy(metric.label)}</dt>
          <dd className={`mt-1 ${!moderation.isLoading && typeof metric.count === "number" && Number.isFinite(metric.count) ? "admin-type-number" : "admin-type-status"}`}>{number(metric.count)}</dd>
        </div>)}
      </dl>
      <section aria-labelledby="admin-review-queues" className="space-y-3">
        <h3 id="admin-review-queues" className="text-xl font-semibold">{copy("Review queues")}</h3>
        <AdminModerationTab />
      </section>
      {platformAdmin && <nav aria-label={copy("Tools")} className="flex flex-wrap gap-x-6 border-t border-border pt-3">
        <Link to="/admin?tab=moments" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">{copy("Moments Directory")}<ArrowRight aria-hidden="true" className="h-4 w-4"/></Link>
        {auditAvailable && <Link to="/admin?tab=audit" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">{copy("Audit ledger (master admin only)")}<ArrowRight aria-hidden="true" className="h-4 w-4"/></Link>}
      </nav>}
    </div>
  );
}
export default AdminVerificationHub;
