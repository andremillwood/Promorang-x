import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { useAdminCopy } from "@/i18n/admin-operations-copy";
import { useI18n } from "@/i18n/I18nContext";
import { Skeleton } from "@/components/ui/skeleton";

const API_URL = import.meta.env.VITE_API_URL || "https://api.promorang.co";

type AuditEvent = {
  id: string;
  actor_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
};

function humanAction(action: string) {
  return action.replace(/[._-]+/g, " ");
}

function metadataSummary(metadata: Record<string, unknown> | null | undefined) {
  if (!metadata) return [];
  return Object.entries(metadata)
    .filter(([, value]) => value !== null && value !== undefined && value !== "")
    .slice(0, 4)
    .map(([key, value]) => `${key.replace(/_/g, " ")}: ${typeof value === "object" ? JSON.stringify(value) : String(value)}`);
}

export function AdminAuditTab() {
  const { session, user } = useAuth();
  const copy = useAdminCopy();
  const { formatNumber, formatDate, formatTime } = useI18n();
  const audit = useQuery({
    queryKey: ["admin-audit", user?.id],
    queryFn: async (): Promise<AuditEvent[]> => {
      const response = await fetch(`${API_URL}/api/admin/audit?limit=100`, {
        headers: { Authorization: `Bearer ${session?.access_token || ""}` },
      });
      if (response.status === 401 || response.status === 403) throw Object.assign(new Error(), { denied: true });
      if (!response.ok) throw new Error();
      const payload = await response.json();
      if (!Array.isArray(payload.events)) throw new Error();
      return payload.events;
    },
    enabled: !!user && !!session?.access_token,
    retry: false,
    staleTime: 0,
    gcTime: 0,
  });
  // Hide even cached records on a fresh permission denial or read failure.
  const events = !audit.isError ? audit.data : undefined;
  const denied = audit.isError && (audit.error as { denied?: boolean }).denied === true;

  return (
    <div className="space-y-5 text-foreground" data-proof-family="admin-forensic-archive">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
        <div>
          <h2 className="text-2xl font-semibold">{copy("Administrative audit history")}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{copy("Showing up to 100 recent records; not all platform proof or correction histories.")}</p>
        </div>
        {!denied && <Button type="button" variant="outline" className="min-h-11" disabled={audit.isFetching} onClick={() => audit.refetch()}><RefreshCw className="mr-2 h-4 w-4" aria-hidden="true"/>{copy("Refresh")}</Button>}
      </header>
      {audit.isPending ? <div role="status" className="space-y-3"><span className="sr-only">{copy("Loading…")}</span>{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-24 rounded-none"/>)}</div> :
        audit.isError ? <p role="alert" className="border-y border-destructive/25 py-4 text-sm font-medium text-foreground">{copy(denied ? "Master administrator access required." : "Audit history unavailable")}</p> :
        events ? <>
          <p className="text-sm font-semibold">{copy("Recent administrative records")} · {formatNumber(events.length)}</p>
          {events.length ? <ol className="border-y border-border divide-y divide-border">
            {events.map(event => {
              const details = metadataSummary(event.metadata);
              return <li key={event.id} className="grid min-w-0 gap-4 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)_minmax(0,1fr)]">
                <div className="min-w-0">
                  <p className="break-words font-semibold">{humanAction(event.action)}</p>
                  <time dateTime={event.created_at} className="mt-1 block text-sm text-muted-foreground">{formatDate(event.created_at)} {formatTime(event.created_at)}</time>
                </div>
                <div className="min-w-0">
                  <p className="break-words text-sm font-semibold">{event.target_type}</p>
                  <p className="break-all text-xs text-muted-foreground">{event.target_id || copy("No target ID")}</p>
                  <p className="mt-2 break-words text-sm">{event.reason || copy("No reason recorded.")}</p>
                  {details.length > 0 && <ul className="mt-2 space-y-1 text-xs text-muted-foreground">{details.map(detail => <li className="break-all" key={detail}>{detail}</li>)}</ul>}
                </div>
                <div className="min-w-0 text-sm">
                  <p className="text-xs text-muted-foreground">{copy("Recorded by")}</p>
                  <p className="mt-1 break-all">{event.actor_id || copy("System actor")}</p>
                  <p className="mt-1 break-all text-xs text-muted-foreground">{event.id.slice(0, 12)}</p>
                </div>
              </li>;
            })}
          </ol> : <p role="status" className="border-y border-border py-8 text-sm text-muted-foreground">{copy("No administrative records in this view.")}</p>}
          <p className="text-xs text-muted-foreground">{copy("Read-only audit record")}</p>
        </> : <p role="alert" className="text-sm font-medium text-foreground">{copy("Audit history unavailable")}</p>}
    </div>
  );
}
export default AdminAuditTab;
