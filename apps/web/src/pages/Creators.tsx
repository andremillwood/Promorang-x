import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Search, X, Share2 } from "lucide-react";
import SEO from "@/components/SEO";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/i18n/I18nContext";
import { creatorsWorkspaceCopy } from "@/i18n/creators-workspace-copy";
import { readPublicCreators } from "@/lib/public-creator-directory";
import { usePublicContentDirectory } from "@/hooks/usePublicContentDirectory";
import { CreatorWorkCard, PublicCreatorCard } from "@/components/creator/PublicCreatorCards";
import "./Creators.css";

export default function Creators() {
  const {locale,t}=useI18n();
  const copy=creatorsWorkspaceCopy[locale];
  const [params,setParams]=useSearchParams();
  const search=(params.get("q") || "").slice(0,100);
  const term=search.trim().toLocaleLowerCase(locale);
  const setSearch=(value:string)=>setParams(previous=>{const next=new URLSearchParams(previous);if(value)next.set("q",value);else next.delete("q");return next;},{replace:true});
  const creatorsQuery=useQuery({queryKey:["public-creator-showcase-directory"],queryFn:()=>readPublicCreators(),retry:1,staleTime:30_000});
  const workQuery=usePublicContentDirectory({limit:12});
  const creators=creatorsQuery.isError ? [] : creatorsQuery.data || [];
  const matches=creators.filter(row=>!term || [row.display_name,row.handle,row.headline,row.bio].some(value=>value?.toLocaleLowerCase(locale).includes(term)));
  const work=workQuery.isError ? [] : (workQuery.data || []).slice(0,6);
  return <div className="participation-surface creators-workspace">
    <SEO title={copy.title} description={copy.profileSEO}/>
    <div className="creators-wrap">
      <header className="creators-head">
        <h1>{copy.title}</h1><p>{copy.intro}</p>
        <Link to="/for-creators" className="creators-primary">{copy.become}<ArrowRight size={18} aria-hidden="true"/></Link>
      </header>
      <section className="creators-section" aria-labelledby="creator-directory-heading">
        <div className="creators-section-head"><h2 id="creator-directory-heading">{copy.directory}</h2>
          {(creators.length>0 || creatorsQuery.isLoading) && <div className="creators-search"><Search size={18} aria-hidden="true"/><input aria-label={copy.search} placeholder={copy.search} value={search} maxLength={100} onChange={event=>setSearch(event.target.value)} />
            {search && <button type="button" onClick={()=>setSearch("")} aria-label={copy.clear}><X size={17} aria-hidden="true"/></button>}
          </div>}
        </div>
        {creatorsQuery.isLoading ? <div className="creators-grid" aria-busy="true" aria-label={t("common.loading")}>{[0,1,2].map(i=><Skeleton key={i} className="h-28 rounded-xl"/>)}</div>
          : creatorsQuery.isError ? <div className="creators-status" role="alert"><p>{copy.directoryUnavailable}</p><button type="button" onClick={()=>void creatorsQuery.refetch()}>{copy.retry}</button></div>
          : matches.length ? <div className="creators-grid" aria-label={term?copy.results:copy.directory}>{matches.map(creator=><PublicCreatorCard key={creator.handle} creator={creator}/>)}</div>
          : <div className="creators-status creators-empty"><div><h3>{creators.length ? copy.noMatch : copy.directoryEmpty}</h3>{!creators.length && <p>{copy.directoryEmptyCopy}</p>}</div></div>}
      </section>
      <section className="creators-section" aria-labelledby="creator-public-content-heading">
        <div className="creators-section-head"><h2 id="creator-public-content-heading">{copy.content}</h2><Link to="/discover/content" className="creators-link">{copy.browseContent}<ArrowRight size={16} aria-hidden="true"/></Link></div>
        {workQuery.isLoading ? <div className="creators-content-grid" aria-busy="true" aria-label={t("common.loading")}>{[0,1,2].map(i=><Skeleton key={i} className="h-40 rounded-xl"/>)}</div>
          : workQuery.isError ? <div className="creators-status" role="alert"><p>{copy.contentError}</p><button type="button" onClick={()=>void workQuery.refetch()}>{copy.retry}</button></div>
          : work.length ? <div className="creators-content-grid">{work.map(item=><CreatorWorkCard key={item.id} item={item}/>)}</div>
          : <p className="creators-status">{copy.contentEmpty}</p>}
      </section>
      <section className="creators-share">
        <Share2 size={24} aria-hidden="true"/><div><h2>{copy.shareTitle}</h2><p>{copy.shareCopy}</p></div><Link to="/discover?tab=distribute" className="creators-link">{copy.shareAction}<ArrowRight size={16} aria-hidden="true"/></Link>
      </section>
    </div>
  </div>;
}
