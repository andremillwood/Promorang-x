import { DirectoryTools } from "@/components/discovery/DirectoryTools";
import { DirectoryHeader, DirectoryAction } from "@/components/discovery/DirectoryHeader";
import { useMemo, useLayoutEffect, useRef } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { CalendarDays,Search } from "lucide-react";
import SEO from "@/components/SEO";
import { useCanonicalMomentFeed } from "@/hooks/useCanonicalMomentFeed";
import { useMarket } from "@/contexts/MarketContext";
import { useI18n } from "@/i18n/I18nContext";
import { momentDirectoryCopy } from "@/i18n/moment-directory-copy";
import { filterMomentDirectory,momentDirectoryDate,type MomentDirectoryView } from "@/lib/moment-directory-presentation";
import { getSiteUrl } from "@/lib/discovery";
import { isUnclaimedImportedMoment } from "@/lib/imported-listing-claims";
import { BrandImage } from "@/components/media/BrandImage";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { Skeleton } from "@/components/ui/skeleton";
import { demoMoments } from "@/data/demo-moments";
import "./MomentDirectory.css";

let returnTarget: { key: string; href: string } | undefined;
const safeView=(value:string|null):MomentDirectoryView=>value==="recurring"||value==="recent"?value:"current";
export function PublicMomentsExperience({signedIn=false}:{signedIn?:boolean}){
 const {t,locale}=useI18n(),copy=momentDirectoryCopy[locale];
 const {city}=useMarket();
 const momentsQuery=useCanonicalMomentFeed();
 const [params,setParams]=useSearchParams();
 const q=params.get("q")||"",category=params.get("category")||"all",view=safeView(params.get("view"));
 const examples=signedIn&&params.get("view")==="examples";
 const brandAudience=signedIn&&params.get("audience")==="brand";
 const location = useLocation();
 const visible = Number.isSafeInteger(location.state?.momentLimit) && location.state.momentLimit >= 12
   ? location.state.momentLimit : 12;
 const grid = useRef<HTMLDivElement>(null);
 const moments=momentsQuery.isError?[]:momentsQuery.data?.moments||[];
 const localAll=useMemo(()=>filterMomentDirectory(moments,city,view,"","all"),[moments,city,view]);
 const filtered=useMemo(()=>filterMomentDirectory(moments,city,view,q,category),[moments,city,view,q,category]);
 const categories=useMemo(()=>Array.from(new Set(localAll.map(m=>m.category).filter(Boolean) as string[])).sort(),[localAll]);
 const update=(fields:Record<string,string|null>,replace=false)=>{setParams(p=>{const next=new URLSearchParams(p);for(const[k,v]of Object.entries(fields)){if(v===null||v==="")next.delete(k);else next.set(k,v)}return next},{replace,preventScrollReset:true})};
 const clear=()=>update({q:null,category:null});
 const tabItems:[MomentDirectoryView,string][]=[["current",copy.current],["recurring",copy.recurring],["recent",copy.recent]];
 const searchBox = <div className="moments-directory-search"><Search size={18} aria-hidden="true"/><input aria-label={copy.search} placeholder={copy.search} value={q} onChange={e=>update({q:e.target.value},true)}/>{q?<button type="button" onClick={()=>update({q:null})}>{copy.clear}</button>:null}</div>;
 useLayoutEffect(() => {
   if (!filtered.length || !grid.current) return;
   if (returnTarget?.key !== location.key) return;
   const link = Array.from(grid.current.querySelectorAll("a")).find(a => a.href === returnTarget?.href);
   returnTarget = undefined;
   link?.focus({ preventScroll: true });
   link?.scrollIntoView({ block: "center" });
 }, [filtered.length, location.key]);
 return <main className="participation-surface moments-directory min-h-screen">
  <SEO title={t("web.momentsSeoTitle")} description={t("web.momentsSeoDescription")} url={getSiteUrl("/discover/moments")}/>
  <div className="moments-directory-inner">
   <DirectoryHeader title={copy.heading} area={city.name} kind="moments">
    {brandAudience ? <DirectoryAction to="/for-brands">{copy.brand}</DirectoryAction> : null}
   </DirectoryHeader>
   <div className="moments-directory-toolbar">
    <nav className="moments-directory-tabs" aria-label={copy.heading}>
      {tabItems.map(([id,label])=><button key={id} type="button" aria-pressed={!examples&&view===id} onClick={()=>update({view:id==="current"?null:id,category:null})}>{label}</button>)}
    </nav>
    {!examples && (categories.length || category !== "all" ? (
      <DirectoryTools label={copy.category} search={searchBox} filter={{
        value: category,
        choices: [{ id: "all", label: copy.all }, ...categories.map(id => ({ id, label: id }))],
        select: id => update({ category: id === "all" ? null : id }),
      }} />
    ) : searchBox)}
   </div>
   {examples?<section aria-labelledby="example-moments-heading"><h2 id="example-moments-heading">{copy.examplesTitle}</h2><p className="moments-directory-muted">{demoMoments.length?copy.examplesNotice:copy.examplesUnavailable}</p>
    <div className="moments-directory-grid">{demoMoments.slice(0,3).map(m=><article key={m.id} className="moments-directory-example"><strong>{m.title}</strong><p>{m.description}</p></article>)}</div>
    <Link className="moments-context-link" to="/create/moment">{copy.create}</Link>
    <button className="moments-context-link" onClick={()=>update({view:null})}>{copy.back}</button>
   </section>:momentsQuery.isLoading?<div className="moments-directory-grid" aria-busy="true" role="status" aria-label={t("common.loading")}>{[0,1,2].map(i=><div key={i}><Skeleton className="aspect-[1.72] w-full rounded-xl"/><Skeleton className="mt-3 h-6 w-3/4"/><Skeleton className="mt-2 h-4 w-1/2"/></div>)}</div>
   :momentsQuery.isError?<div className="moments-directory-status" role="alert"><p>{copy.unavailable}</p><button className="moments-context-link" onClick={()=>void momentsQuery.refetch()}>{copy.retry}</button></div>
   :filtered.length===0?<div className="moments-directory-status" role="status"><CalendarDays size={28} aria-hidden="true"/><p>{q||category!=="all"?copy.empty:copy.emptyMarket}</p>{q||category!=="all"?<button className="moments-context-link" onClick={clear}>{copy.clear}</button>:<Link className="moments-context-link" to="/discover">{t("web.backDiscover")}</Link>}</div>
   :<><div ref={grid} className="moments-directory-grid" aria-label={copy.heading} onClickCapture={event => {
      const link = (event.target as Element).closest("a");
      if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      returnTarget = { key: location.key, href: link.href };
    }}>{filtered.slice(0,visible).map(m=>{
    const href=`/moments/${encodeURIComponent(m.slug||m.id)}`,date=momentDirectoryDate(m,locale);
    const status=m.lifecycle==="live"?t("publicHome.lifecycleLive"):m.lifecycle==="starting_soon"?t("publicHome.lifecycleSoon"):m.lifecycle==="recently_ended"?copy.recent:"";
    return <article className="moment-directory-card" key={m.id}>
     <ParticipationLinkRow to={href} title={m.title} dataKind="moment" artwork
      media={<BrandImage selectionKey={m.id} src={m.image_url} category={m.category} title={m.title} kind="moment" sizes="(max-width: 767px) 94vw, 30vw"/>}
      metadata={<>{status}{status&&date?" · ":null}{date}</>}
      context={<>{m.venue_name||m.location||t("web.locationOnMoment")}{isUnclaimedImportedMoment(m)?<> · {t("publicDiscover.guideExternalListing")}</>:null}</>}
      actionLabel={t("momentCard.viewDetails")}/>
     <div className="moment-directory-card-share"><ParticipantShare title={m.title} href={href} inviteKind="moment"/></div>
    </article>
   })}</div>{filtered.length>visible?<button className="moments-directory-more" onClick={()=>setParams(params, { replace:true, preventScrollReset:true, state:{ ...location.state, momentLimit:visible+12 } })}>{copy.showMore}</button>:null}</>}
   {!examples?<nav className="moments-directory-secondary" aria-label={t("web.backDiscover")}><Link to="/discover/content">{copy.viewContent}</Link><Link to="/discover/venues">{copy.viewPlaces}</Link><Link to="/discover/rewards">{copy.viewOffers}</Link>{signedIn?<><Link to="/create/moment">{copy.create}</Link>{demoMoments.length?<button onClick={()=>update({view:"examples",q:null,category:null})}>{copy.examples}</button>:null}</>:null}</nav>:null}
  </div>
 </main>;
}
