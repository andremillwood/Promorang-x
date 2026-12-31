import type { ReactNode } from "react";
import { Megaphone, RefreshCcw } from "lucide-react";
import type { DistributionWorkspaceCopy } from "@/i18n/distribution-workspace-copy";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ownerTodayCopy } from "@/i18n/owner-today-copy";
import { useI18n } from "@/i18n/I18nContext";
import "./DistributionWorkspace.css";

export const safeDistributionUrl = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && !url.username && !url.password ? url.href : null;
  } catch { return null; }
};
export function distributionStatus(status: unknown, copy: DistributionWorkspaceCopy): string {
  switch (status) {
    case "assigned": case "active": case "completed": case "removed": case "paused": case "draft": return copy[status];
    default: return copy.statusUnknown;
  }
}
export type DistributionMetrics = {clicks?: number; joins?: number; proof_verified?: number};
export function aggregateDistributionMetrics(records: (DistributionMetrics | null | undefined)[]) {
  if (!records.length) return {clicks:0,joins:0,proof_verified:0};
  const fields = ["clicks","joins","proof_verified"] as const;
  const totals: DistributionMetrics = {};
  for (const key of fields) {
    if (records.every(record => typeof record?.[key] === "number" && Number.isFinite(record[key]) && record[key]! >= 0))
      totals[key] = records.reduce((sum, record) => sum + (record?.[key] ?? 0), 0);
  }
  return totals;
}
export function DistributionWorkspace({title,detail,children}:{title:string;detail:string;children:ReactNode}) {
  const {t}=useI18n();
  return <div className="distribution-workspace"><div className="distribution-workspace-inner">
    <header className="distribution-header"><p className="distribution-kicker"><Megaphone size={16} aria-hidden="true"/>{t("promoPush.heroEyebrow")}</p><h1>{title}</h1><p>{detail}</p></header>
    {children}
  </div></div>;
}
export function DistributionMetricsRow({metrics,copy}:{metrics?:DistributionMetrics;copy:DistributionWorkspaceCopy}) {
  const {formatNumber}=useI18n();
  return <dl className="distribution-metrics">{([["clicks",copy.clicks],["joins",copy.joins],["proof_verified",copy.verified]] as const).map(([key,label])=>{
    const value=metrics?.[key];
    return <div key={key}><dt>{label}</dt><dd>{typeof value==="number"&&Number.isFinite(value)&&value>=0?formatNumber(value):"—"}</dd></div>;
  })}</dl>;
}
export function DistributionState({title,detail,loading,error,retry,retrying,copy,children}:{title:string;detail?:string;loading?:boolean;error?:boolean;retry?:()=>void;retrying?:boolean;copy:DistributionWorkspaceCopy;children?:ReactNode}) {
  return <div className="distribution-state" role={error?"alert":loading?"status":undefined}>
    <h3>{title}</h3>{detail&&<p className="distribution-muted">{detail}</p>}
    {retry&&<button className="distribution-secondary" type="button" disabled={retrying} onClick={retry}><RefreshCcw size={16} aria-hidden="true"/>{copy.retry}</button>}{children}
  </div>;
}

/** Owner endpoints describe the signed-in person's work, never the selected managed client. */
export function DistributionScope({title,detail,copy,render}:{title:string;detail:string;copy:DistributionWorkspaceCopy;render:(actor:string)=>ReactNode}) {
  const {user,session,loading,activeOrgId,organizations,agencyClients}=useAuth();
  const {locale}=useI18n();
  const owner=ownerTodayCopy[locale]||ownerTodayCopy.en;
  const actor=session?.user?.id;
  const managed=Boolean(activeOrgId&&((agencyClients||[]).some(client=>client.id===activeOrgId)||!(organizations||[]).some(org=>org.id===activeOrgId)));
  if(loading)return <DistributionWorkspace title={title} detail={detail}><DistributionState loading title={copy.loading} copy={copy}/></DistributionWorkspace>;
  if(managed||!actor||user?.id!==actor||!session?.access_token)return <DistributionWorkspace title={title} detail={detail}>
    <DistributionState title={managed?owner.managed:owner.unavailable} detail={managed?owner.managedSafe:undefined} copy={copy}><Link to="/today" className="distribution-secondary">{ownerTodayCopy[locale]?.personal||ownerTodayCopy.en.personal}</Link></DistributionState>
  </DistributionWorkspace>;
  return <section aria-label={owner.personal}>{render(actor)}</section>;
}
