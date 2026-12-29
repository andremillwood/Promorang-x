import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAddContentDropAsset,useUpdateContentDropStatus,useReleaseOwnerScope,type ContentDistributionCampaign } from "@/hooks/useContentDistribution";
import { useI18n } from "@/i18n/I18nContext";
import { releaseReadCopy } from "@/i18n/release-read-copy";
import { secureLink } from "@/music/model";

export function ReleaseDraftRecovery({drop}:{drop:ContentDistributionCampaign}){
  const {locale}=useI18n();const copy=releaseReadCopy(locale);
  const [open,setOpen]=useState(false),[rights,confirm]=useState(false),[url,setUrl]=useState(""),[error,setError]=useState(false);
  const scope=useReleaseOwnerScope();
  const attach=useAddContentDropAsset(),activate=useUpdateContentDropStatus();
  const existing=(drop.content_distribution_assets||[]).some(asset=>asset.status==="active"&&secureLink(asset.target_url));
  const pending=attach.isPending||activate.isPending;
  async function publish(event:FormEvent){
    event.preventDefault();if(!scope.ready||drop.owner_id!==scope.actor||!rights||pending||(!existing&&!secureLink(url)))return;
    const attempt=scope.key;
    setError(false);
    try{
      if(url.trim()){await attach.mutateAsync({campaignId:drop.id,body:{title:drop.title,asset_type:"link",target_url:url.trim()}});if(!scope.isCurrent(attempt))return;setUrl("");}
      if(!scope.isCurrent(attempt))return;
      await activate.mutateAsync({campaignId:drop.id,status:"active",rightsConfirmed:true});
      if(!scope.isCurrent(attempt))return;
      setOpen(false);confirm(false);setUrl("");
    }catch{if(scope.isCurrent(attempt))setError(true);}
  }
  if(drop.status!=="draft"||!scope.ready||drop.owner_id!==scope.actor)return null;
  return open?<form className="space-y-2 rounded-xl border border-border p-3" onSubmit={publish}>
    <label className="block text-sm">{copy.originalLink}<Input type="url" value={url} onChange={event=>setUrl(event.target.value)} required={!existing}/></label>
    <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={rights} onChange={e=>confirm(e.target.checked)} required/>{copy.rights}</label>
    {error?<p role="alert" className="text-sm text-muted-foreground">{copy.recoveryError}</p>:null}
    <Button disabled={!rights||pending||(!existing&&!secureLink(url))} type="submit">{pending?copy.pending:copy.publish}</Button>
  </form>:<Button type="button" variant="outline" onClick={()=>setOpen(true)}>{copy.resume}</Button>;
}
