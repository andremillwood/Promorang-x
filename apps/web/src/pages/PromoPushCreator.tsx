import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Copy, Link2 } from "lucide-react";
import { useCreatePromoPushCreatorLink, usePromoPushActiveCampaigns, usePromoPushCreatorLinks } from "@/hooks/usePromoPush";
import { useI18n } from "@/i18n/I18nContext";
import { distributionWorkspaceCopy } from "@/i18n/distribution-workspace-copy";
import { aggregateDistributionMetrics, DistributionMetricsRow, DistributionState, DistributionWorkspace, DistributionScope, distributionStatus, safeDistributionUrl } from "./distribution-workspace";

export default function PromoPushCreator() {
  const {locale}=useI18n();
  const copy=distributionWorkspaceCopy[locale]||distributionWorkspaceCopy.en;
  return <DistributionScope title={copy.creatorTitle} detail={copy.creatorDetail} copy={copy} render={actor=><DistributionContent key={actor}/>}/>;
}

function DistributionContent() {
  const {locale}=useI18n();
  const copy=distributionWorkspaceCopy[locale] || distributionWorkspaceCopy.en;
  const campaignsQuery=usePromoPushActiveCampaigns();
  const linksQuery=usePromoPushCreatorLinks();
  const createLink=useCreatePromoPushCreatorLink();
  const [copyResult,setCopyResult]=useState<{id:string;ok:boolean}|null>(null);
  const linksReady=!!linksQuery.data&&!linksQuery.isLoading&&!linksQuery.error;
  const campaignsReady=!!campaignsQuery.data&&!campaignsQuery.isLoading&&!campaignsQuery.error;
  const links=linksReady?linksQuery.data:[];
  const linkedIds=new Set(links.map(link=>link.campaign_id));
  const campaigns=linksReady&&campaignsReady?campaignsQuery.data.filter(campaign=>!linkedIds.has(campaign.id)):[];
  const totals=linksReady?aggregateDistributionMetrics(links.map(link=>link.metrics)):undefined;
  async function copyLink(id:string,url:string){
    try{await navigator.clipboard.writeText(url);setCopyResult({id,ok:true});}catch{setCopyResult({id,ok:false});}
  }
  return <DistributionWorkspace title={copy.creatorTitle} detail={copy.creatorDetail}>
    <div className="distribution-layout">
      <section className="distribution-section" aria-label={copy.existingLinks}>
        <h2>{copy.existingLinks}</h2><div className="distribution-list">
          {linksQuery.isLoading?<DistributionState title={copy.loading} loading copy={copy}/>:
          !linksReady?<DistributionState title={copy.linksUnavailable} error retry={()=>void linksQuery.refetch()} retrying={linksQuery.isFetching} copy={copy}/>:
          links.length===0?<DistributionState title={copy.noLinks} detail={copy.noLinksDetail} copy={copy}/>:
          links.map(link=>{
            const canShare=link.campaign?.status==="active" && link.is_active!==false;
            const url=canShare?safeDistributionUrl(link.tracking_link):null;
            return <article className="distribution-record" key={link.id}>
              <div className="distribution-record-heading"><div><h3>{link.campaign?.title || link.label}</h3>{link.campaign?.geo_label&&<p className="distribution-muted">{link.campaign.geo_label}</p>}</div><span className="distribution-status">{distributionStatus(link.campaign?.status,copy)}</span></div>
              <div className="distribution-record-body">
                {url&&<div className="distribution-qr" role="img" aria-label={copy.asset}><QRCodeSVG value={url} aria-hidden="true"/></div>}
                <div className="distribution-record-actions">
                  {url?<><button className="distribution-primary" type="button" onClick={()=>void copyLink(link.id,url)}><Copy size={16} aria-hidden="true"/>{copy.copy}</button><span className="distribution-tracking-link">{url}</span>
                    {copyResult?.id===link.id&&<p role="status" className="distribution-muted">{copyResult.ok?copy.copied:copy.copyFailed}</p>}</>:
                    <p className="distribution-muted">{canShare?copy.linkUnavailable:link.is_active===false?copy.linkUnavailable:copy.historicLink}</p>}
                </div>
              </div>
              <DistributionMetricsRow metrics={link.metrics} copy={copy}/>
            </article>;
          })}
        </div>
        <section className="distribution-section" style={{marginTop:24}} aria-label={copy.available}>
          <h2>{copy.available}</h2><div className="distribution-list">
            {campaignsQuery.isLoading||linksQuery.isLoading?<DistributionState loading title={copy.loading} copy={copy}/>:
            !linksReady?<DistributionState title={copy.linksUnavailable} detail={copy.terms} copy={copy}/>:
            !campaignsReady?<DistributionState error title={copy.campaignsUnavailable} retry={()=>void campaignsQuery.refetch()} retrying={campaignsQuery.isFetching} copy={copy}/>:
            campaigns.length===0?<DistributionState title={copy.noCampaigns} copy={copy}/>:
            campaigns.map(campaign=><article className="distribution-record" key={campaign.id}>
              <div><h3>{campaign.title}</h3><p className="distribution-muted">{campaign.geo_label || copy.zoneUnknown}</p></div>
              <button className="distribution-primary" type="button" disabled={createLink.isPending||linksQuery.isFetching} onClick={()=>createLink.mutate(campaign.id)}><Link2 size={16} aria-hidden="true"/>{createLink.isPending?copy.creating:copy.claim}</button>
            </article>)}
          </div>
        </section>
      </section>
      <aside className="distribution-summary">
        <h2>{copy.activity}</h2><DistributionMetricsRow metrics={totals} copy={copy}/>
        {(linksReady&&totals&&Object.keys(totals).length<3)&&<p className="distribution-muted">{copy.partial}</p>}
        <div className="distribution-notice"><h3>{copy.earnings}</h3><p className="distribution-muted">{copy.earningsUnavailable}</p><p className="distribution-muted">{copy.terms}</p></div>
      </aside>
    </div>
  </DistributionWorkspace>;
}
