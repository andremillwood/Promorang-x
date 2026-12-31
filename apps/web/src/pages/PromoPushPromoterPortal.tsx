import { useI18n } from "@/i18n/I18nContext";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowRight, Download } from "lucide-react";
import { StakeholderActivationProgress } from "@/components/onboarding/StakeholderActivationProgress";
import { usePromoPushPromoterAssignments } from "@/hooks/usePromoPush";
import { distributionWorkspaceCopy } from "@/i18n/distribution-workspace-copy";
import { aggregateDistributionMetrics, DistributionMetricsRow, DistributionState, DistributionWorkspace, DistributionScope, distributionStatus, safeDistributionUrl } from "./distribution-workspace";

function downloadQr(id: string) {
  const svg = document.getElementById(id);
  if (!svg) return;
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }));
  const link = document.createElement("a"); link.href = url; link.download = id + ".svg"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PromoPushPromoterPortal() {
  const {locale}=useI18n();
  const copy=distributionWorkspaceCopy[locale]||distributionWorkspaceCopy.en;
  return <DistributionScope title={copy.promoterTitle} detail={copy.promoterDetail} copy={copy} render={actor=><DistributionContent key={actor}/>}/>;
}

function DistributionContent() {
  const {locale}=useI18n();
  const copy=distributionWorkspaceCopy[locale] || distributionWorkspaceCopy.en;
  const query=usePromoPushPromoterAssignments();
  const ready=!!query.data && !query.isLoading && !query.error;
  const assignments=ready?query.data:[];
  const totals=ready?aggregateDistributionMetrics(assignments.map(assignment=>assignment.channel?.metrics)):undefined;
  return <DistributionWorkspace title={copy.promoterTitle} detail={copy.promoterDetail}>
    <div className="distribution-layout">
      <section className="distribution-section" aria-label={copy.assignments}>
        <h2>{copy.assignments}</h2><div className="distribution-list">
          {query.isLoading?<DistributionState title={copy.loading} loading copy={copy}/>:
          !ready?<DistributionState title={copy.assignmentsUnavailable} error retry={()=>void query.refetch()} retrying={query.isFetching} copy={copy}/>:
          assignments.length===0?<DistributionState title={copy.noAssignments} detail={copy.noAssignmentsDetail} copy={copy}><Link to="/earn" className="distribution-primary">{copy.opportunities}<ArrowRight size={16} aria-hidden="true"/></Link></DistributionState>:
          assignments.map(assignment=>{
            const available=assignment.status==="assigned"||assignment.status==="active";
            const qrUrl=available&&assignment.channel?.is_active!==false?safeDistributionUrl(assignment.channel?.tracking_link):null;
            const flyer=available?safeDistributionUrl(assignment.flyer_url):null;
            const qrId="promoter-qr-"+assignment.id;
            return <article className="distribution-record" key={assignment.id}>
              <div className="distribution-record-heading"><div><h3>{assignment.campaign?.title || copy.campaignFallback}</h3><p className="distribution-muted">{assignment.campaign?.geo_label || copy.zoneUnknown}</p></div><span className="distribution-status">{distributionStatus(assignment.status,copy)}</span></div>
              <div className="distribution-record-body">
                {qrUrl&&<div className="distribution-qr" role="img" aria-label={copy.asset}><QRCodeSVG id={qrId} value={qrUrl} aria-hidden="true"/></div>}
                <div className="distribution-record-actions">
                  {qrUrl?<button type="button" className="distribution-primary" onClick={()=>downloadQr(qrId)}><Download size={16} aria-hidden="true"/>{copy.qr}</button>:<p className="distribution-muted">{available?copy.qrUnavailable:copy.archivedAssets}</p>}
                  {flyer&&<a href={flyer} className="distribution-secondary" target="_blank" rel="noreferrer"><Download size={16} aria-hidden="true"/>{copy.flyer}</a>}
                </div>
              </div>
              <DistributionMetricsRow metrics={assignment.channel?.metrics} copy={copy}/>
            </article>;
          })}
        </div>
      </section>
      <aside className="distribution-summary">
        <h2>{copy.activity}</h2><DistributionMetricsRow metrics={totals} copy={copy}/>
        {ready&&totals&&Object.keys(totals).length<3&&<p className="distribution-muted">{copy.partial}</p>}
        <div className="distribution-progress"><StakeholderActivationProgress compact/></div>
      </aside>
    </div>
  </DistributionWorkspace>;
}
