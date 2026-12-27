import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, UserRound } from "lucide-react";
import SEO from "@/components/SEO";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/I18nContext";
import { creatorsWorkspaceCopy } from "@/i18n/creators-workspace-copy";
import { readPublicCreators, readCreatorPublicContent, validCreatorHandle, creatorHref } from "@/lib/public-creator-directory";
import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { CreatorWorkCard, PublicCreatorAvatar } from "@/components/creator/PublicCreatorCards";
import "./Creators.css";

export default function CreatorDetail() {
  const {locale,t}=useI18n();const copy=creatorsWorkspaceCopy[locale];
  const {handle=""}=useParams<{handle:string}>();
  const valid=validCreatorHandle(handle.toLowerCase());
  const profileQuery=useQuery({queryKey:["public-creator-showcase",handle.toLowerCase()],queryFn:()=>readPublicCreators(handle.toLowerCase()),enabled:valid,retry:1,staleTime:20_000});
  const profile=valid&&!profileQuery.isError&&profileQuery.data?.length===1?profileQuery.data[0]:null;
  const ids=profile?.content_ids || [];
  const work=useQuery({queryKey:["public-creator-showcase-content",profile?.handle,ids.join(",")],queryFn:()=>readCreatorPublicContent(ids),enabled:!!profile&&ids.length>0,retry:1,staleTime:20_000});
  return <div className="participation-surface creators-workspace">
    <SEO title={profile?profile.display_name:copy.creatorUnavailable} description={profile?.headline || copy.profileSEO}/>
    <div className="creators-wrap">
      <Link to="/creators" className="creators-link creators-back"><ArrowLeft size={18} aria-hidden="true"/>{copy.back}</Link>
      {valid&&profileQuery.isLoading ? <div aria-busy="true" aria-label={t("common.loading")}><Skeleton className="h-40 rounded-xl"/></div>
       : profileQuery.isError ? <div className="creators-status" role="alert"><p>{copy.directoryUnavailable}</p><button type="button" onClick={()=>void profileQuery.refetch()}>{copy.retry}</button></div>
       : !profile ? <div className="creators-status creators-empty"><UserRound size={28} aria-hidden="true"/><h1>{copy.creatorNotFound}</h1></div>
       : <div className="creator-detail-layout">
          <header className="creator-detail-identity"><PublicCreatorAvatar creator={profile}/><div><h1>{profile.display_name}</h1><p className="creator-detail-handle">@{profile.handle}</p>{profile.headline&&<p className="creator-detail-headline">{profile.headline}</p>}</div>{profile.bio&&<p className="creator-detail-bio">{profile.bio}</p>}<div className="creator-detail-share"><ParticipantShare title={profile.display_name} href={creatorHref(profile.handle)}/></div></header>
          <section className="creators-section creator-detail-work" aria-labelledby="creator-work-heading">
            <h2 id="creator-work-heading">{copy.creatorWork}</h2>
            {ids.length&&work.isLoading ? <Skeleton className="h-32 rounded-xl"/> : work.isError ? <div className="creators-status" role="alert"><p>{copy.contentError}</p><button type="button" onClick={()=>void work.refetch()}>{copy.retry}</button></div> : work.data?.length ? <div className="creators-content-grid">{work.data.map(item=><CreatorWorkCard key={item.id} item={item}/>)}</div> : <p className="creators-status">{copy.noWork}</p>}
          </section>
        </div>}
    </div>
  </div>;
}
