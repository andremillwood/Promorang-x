import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Archive, ArrowRight, AudioLines, CircleCheckBig, Compass, Gem, KeyRound, Medal, Radio, ReceiptText, Sparkles, UsersRound } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/I18nContext";
import { participationProgressCopy } from "@/i18n/participation-progress-copy";
import { readOwnProfileCommunity } from "@/lib/profile-community";
import {
  participationId, readMomentProgress, readParticipationGems, readParticipationMemories, readParticipationReceipts, readParticipationWallet, readPioneerStanding, type ParticipationReceipt, type RetainedPiece,
} from "@/lib/participation-progress";
import { AccessTabs } from "@/components/AccessTabs";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import SEO from "@/components/SEO";
import "./ParticipationProgress.css";

type Copy = typeof participationProgressCopy.en | typeof participationProgressCopy["es-419"] | typeof participationProgressCopy["pt-BR"];
type Source<T> = {data?:T;isLoading:boolean;isError:boolean;isFetching:boolean;refetch:()=>unknown};
const tabs=["activity","community","standing"] as const;
type Tab=typeof tabs[number];

export function useParticipationCopy() {
  const {locale}=useI18n();return participationProgressCopy[locale] || participationProgressCopy.en;
}

export function ProgressEntry({compact=false,momentId}:{compact?:boolean;momentId?:string|null}) {
  const c=useParticipationCopy();
  const to=participationId(momentId)?`/progress?moment=${encodeURIComponent(momentId)}`:"/progress";
  return <Link className={`participation-entry ${compact?"participation-entry--compact":""}`} to={to}>
    <span className="participation-entry-icon"><Sparkles size={20} aria-hidden="true"/></span><span><strong>{momentId?c.momentScope:c.entry}</strong>{momentId?<small>{c.reservation} · {c.proof} · {c.kept}</small>:compact?null:<small>{c.entryDetail}</small>}</span><ArrowRight size={18} aria-hidden="true"/>
  </Link>;
}

function StatusNotice({query,copy,label}:{query:Source<unknown>;copy:Copy;label:string}) {
  if(query.isLoading)return <p className="progress-notice" role="status">{copy.loading}…</p>;
  if(query.isError)return <div className="progress-notice" role="alert"><span>{label}</span><button type="button" disabled={query.isFetching} onClick={()=>void query.refetch()}>{copy.retry}</button></div>;
  return null;
}

function RecordedInstrument({label,hint,value,icon:Icon,query,href,c}:{label:string;hint:string;value:number|null;icon:typeof Gem;query:Source<unknown>;href:string;c:Copy}) {
  const {formatNumber}=useI18n();
  const contents=<><div><Icon aria-hidden="true" size={19}/><span>{label}</span><ArrowRight className="progress-instrument-arrow" size={14} aria-hidden="true"/></div>
    <strong className="progress-amount">{query.isLoading?c.loading:query.isError?c.unavailable:value===null?c.missing:formatNumber(value,{maximumFractionDigits:2})}</strong>
    <p>{hint}</p></>;
  const sourceState=query.isLoading?"loading":query.isError?"error":value===null?"missing":"recorded";
  return query.isError?<article className="progress-instrument" data-source-state={sourceState}>{contents}<button type="button" className="progress-inline" disabled={query.isFetching} onClick={()=>void query.refetch()}>{c.retry}</button></article>:<Link to={href} className="progress-instrument" data-source-state={sourceState} aria-label={[label,query.isLoading?c.loading:value===null?c.missing:formatNumber(value),href==="/vault"?c.vault:c.wallet].join(" · ")}>{contents}</Link>;

}

function ReceiptRow({receipt,c,pieces}:{receipt:ParticipationReceipt;c:Copy;pieces:RetainedPiece[]|null}) {
  const {formatNumber,formatDate,t}=useI18n();
  const state=receipt.state==="submitted"?c.pending:receipt.state==="verified"?c.verified:receipt.state==="issued"?c.issued:receipt.state==="available"?c.available:receipt.state==="reversed"?c.reversed:c.failed;
  const currencyLabels={points:c.points,keys:c.keys,gems:c.gems,memory:c.piecePlural,entry:t("web.entries")};
  // The friendly headline is not inferred from prose: the canonical proof and
  // matching owner-only retained record must both agree with this receipt.
  const keptPiece=receipt.proofMemoryId?pieces?.find(piece=>piece.id===receipt.proofMemoryId&&piece.momentId===receipt.momentId):null;
  return <article className="progress-receipt" data-receipt-state={receipt.state}>
    <div className="progress-receipt-icon"><ReceiptText aria-hidden="true" size={20}/></div>
    <div className="progress-receipt-body"><div className="progress-receipt-meta"><span className="progress-status">{state}</span><time dateTime={receipt.created}>{formatDate(receipt.created,{month:"short",day:"numeric"})}</time></div><h3>{keptPiece?c.verifiedParticipation:receipt.title}</h3>{keptPiece?<p>{keptPiece.title}</p>:receipt.description?<p>{receipt.description}</p>:null}
      {receipt.rewards.length?<div className="progress-receipt-rewards">{receipt.rewards.map((r,i)=><span key={`${r.currency}-${i}`}>{keptPiece&&r.currency==="memory"&&r.amount===1?[formatNumber(r.amount),c.pieceCollected].join(" "):[(r.amount>0?"+":"")+formatNumber(r.amount,{maximumFractionDigits:2}),r.currency==="memory"&&Math.abs(r.amount)===1?c.piece:currencyLabels[r.currency]].join(" ")}</span>)}</div>:null}
      {keptPiece?<details className="progress-receipt-detail"><summary>{c.receiptDetail}</summary><p>{receipt.title}</p>{receipt.description?<p>{receipt.description}</p>:null}</details>:null}
      {receipt.momentId?<Link to={`/moments/${receipt.momentId}`} className="progress-inline">{c.relatedMoment}<ArrowRight size={14} aria-hidden="true"/></Link>:null}
    </div>
  </article>;
}

export default function ParticipationProgress() {
  const c=useParticipationCopy();
  const {user,session}=useAuth();
  const {formatNumber}=useI18n();
  const [params,setParams]=useSearchParams();
  const userId=user?.id||"";
  const token=session?.access_token||"";
  const ready=participationId(userId)&&!!token&&session?.user?.id===userId;
  const scope=participationId(params.get("moment"))?params.get("moment")!:null;
  const selected=!scope&&tabs.includes(params.get("tab") as Tab)?params.get("tab") as Tab:"activity";
  const setTab=(value:string)=>{
    const next=new URLSearchParams(params);if(value==="activity")next.delete("tab");else next.set("tab",value);setParams(next,{preventScrollReset:true});
  };
  const wallet=useQuery({queryKey:["participation-recorded-wallet",userId],queryFn:()=>readParticipationWallet(userId),enabled:ready&&!scope,retry:1});
  const gems=useQuery({queryKey:["participation-recorded-gems",userId],queryFn:()=>readParticipationGems(userId),enabled:ready&&!scope,retry:1});
  const pieces=useQuery({queryKey:["participation-recorded-memories",userId],queryFn:({signal})=>readParticipationMemories(token,signal),enabled:ready,retry:1});
  const receipts=useQuery({queryKey:["participation-receipts",userId,scope],queryFn:()=>readParticipationReceipts(userId,scope),enabled:ready&&selected==="activity",retry:1});
  const moment=useQuery({queryKey:["participation-selected-moment",userId,scope],queryFn:({signal})=>readMomentProgress(scope!,token,signal),enabled:ready&&!!scope&&selected==="activity",retry:1});
  const circles=useQuery({queryKey:["participation-circles",userId],queryFn:()=>readOwnProfileCommunity(userId),enabled:ready&&selected==="community",retry:1});
  const standing=useQuery({queryKey:["participation-pioneer-member"],queryFn:({signal})=>readPioneerStanding(signal),enabled:ready&&selected==="standing",retry:1,staleTime:30000});
  if(!ready)return <main className="participation-progress"><SEO title={c.title}/><h1>{c.title}</h1><p>{c.notSignedIn}</p><Link className="progress-primary" to="/auth?mode=login&next=/progress">{c.signIn}<ArrowRight size={18}/></Link></main>;
  const actualWallet=wallet.isLoading||wallet.isError?null:wallet.data||null;
  const actualGems=gems.isLoading||gems.isError?null:gems.data||null;
  const actualPieces=pieces.isLoading||pieces.isError?null:pieces.data||null;
  const personalMoment=moment.isError||moment.isLoading?null:moment.data;
  const filteredPieces=scope?actualPieces?.filter(p=>p.momentId===scope):actualPieces;
  const latestPiece=filteredPieces?.[0];
  const proofLabels={needed:c.needed,pending:c.review,verified:c.verified,rejected:c.rejected,expired:c.rejected,not_required:c.notRequired};
  const actualCircles=circles.isError||circles.isLoading?null:circles.data;
  const actualStanding=standing.isError||standing.isLoading?null:standing.data;
  return <main className="participation-progress participation-surface">
    <SEO title={c.title} description={c.intro}/>
    <header className="progress-header">
      <div><h1>{scope?c.momentScope:c.title}</h1><p>{scope?c.scopeCopy:c.intro}</p></div>
      <Link to={scope?`/moments/${scope}`:"/discover/moments"} className="progress-primary"><Compass size={18} aria-hidden="true"/>{scope?c.returnMoment:c.findMoment}<ArrowRight size={16} aria-hidden="true"/></Link>
    </header>
    {!scope?<section className="progress-instruments" aria-label={c.entryDetail}>
      <RecordedInstrument label={c.points} hint={c.pointsHint} value={actualWallet?.points??null} icon={Sparkles} query={wallet} href="/wallet" c={c}/>
      <RecordedInstrument label={c.keys} hint={c.keysHint} value={actualWallet?.keys??null} icon={KeyRound} query={wallet} href="/wallet" c={c}/>
      <RecordedInstrument label={c.gems} hint={c.gemsHint} value={actualGems?.balance??null} icon={Gem} query={gems} href="/wallet" c={c}/>
      <RecordedInstrument label={c.pieces} hint={c.piecesHint} value={actualPieces?.length??null} icon={Archive} query={pieces} href="/vault" c={c}/>
    </section>:null}
    <Tabs value={selected} onValueChange={setTab} activationMode="manual">
      {!scope?<AccessTabs label={c.title} choices={[{id:"activity",label:c.activity,icon:ReceiptText},{id:"community",label:c.community,icon:UsersRound},{id:"standing",label:c.standing,icon:Medal}]}/>:null}
      <TabsContent value="activity" className="progress-panel">
        {scope?<section className="progress-scope"><div className="progress-section-head"><h2>{c.statusHeading}</h2><Link to="/progress" className="progress-inline">{c.clearScope}</Link></div><StatusNotice query={moment} copy={c} label={c.statusUnknown}/>
          {personalMoment?<dl className="progress-milestones">
            <div><dt>{c.reservation}</dt><dd>{personalMoment.reservation==="recorded"?c.confirmed:personalMoment.reservation==="cancelled"?c.cancelled:c.noRecord}</dd></div>
            <div><dt>{c.arrival}</dt><dd>{personalMoment.arrival?c.confirmed:c.noRecord}</dd></div>
            <div><dt>{c.proof}</dt><dd>{proofLabels[personalMoment.proof]}</dd></div>
            <div><dt>{c.kept}</dt><dd>{personalMoment.memoryId?c.confirmed:c.noRecord}</dd></div>
          </dl>:null}

        </section>:null}
        <section className="progress-activity" aria-label={c.latest}><div className="progress-section-head"><h2>{c.latest}</h2><Link className="progress-inline" to="/wallet">{c.wallet}<ArrowRight size={14} aria-hidden="true"/></Link></div>
          <StatusNotice query={receipts} copy={c} label={c.receiptUnknown}/>
          {!receipts.isLoading&&!receipts.isError&&receipts.data?.length?<div className="progress-receipt-list">{receipts.data.map(r=><ReceiptRow key={r.id} receipt={r} c={c} pieces={actualPieces}/>)}</div>:!receipts.isLoading&&!receipts.isError&&receipts.data?<div className="progress-empty"><strong>{scope?c.scopeEmpty:c.empty}</strong><p>{scope?c.scopeCopy:c.emptyCopy}</p><Link to={scope?`/moments/${scope}`:"/discover/moments"} className="progress-inline">{scope?c.returnMoment:c.findMoment}<ArrowRight size={15} aria-hidden="true"/></Link></div>:null}
          {receipts.data?.length&&!receipts.isError&&!receipts.isLoading?<p className="progress-footnote">{c.recentOnly}</p>:null}
        </section>
        <section className="progress-return"><div className="progress-section-head"><h2>{c.history}</h2><Link to="/vault" className="progress-inline">{c.vault}<ArrowRight size={14} aria-hidden="true"/></Link></div>
          <StatusNotice query={pieces} copy={c} label={c.vaultUnknown}/>
          {latestPiece?<Link className="progress-history-row" to="/vault"><Archive size={20} aria-hidden="true"/><span><strong>{latestPiece.title}</strong><small>{c.pieces} · {c.recorded}</small></span><ArrowRight size={16} aria-hidden="true"/></Link>:actualPieces?<p className="progress-footnote">{c.noPiece}</p>:null}
          <Link to="/card" className="progress-inline">{c.browseCard}<ArrowRight size={15} aria-hidden="true"/></Link>
        </section>
      </TabsContent>
      <TabsContent value="community" className="progress-panel">
        <section className="progress-community"><h2>{c.community}</h2><p>{c.communityCopy}</p><StatusNotice query={circles} copy={c} label={c.circlesUnknown}/>
          {actualCircles?<div className="progress-circles"><div><h3>{c.myCrew}</h3>
            {actualCircles.crewUnavailable?<p role="status">{c.circlesUnknown}</p>:actualCircles.crew?<Link to="/crews" className="progress-circle-link"><UsersRound size={20} aria-hidden="true"/><span>{actualCircles.crew.name||c.openCrew}</span><ArrowRight size={16} aria-hidden="true"/></Link>:<p>{c.crewEmpty}</p>}
            <Link to="/crews" className="progress-inline">{c.openCrew}<ArrowRight size={14} aria-hidden="true"/></Link></div>
            <div><h3>{c.myScenes}</h3>{actualCircles.scenes.map(scene=><Link key={scene.id} to={`/scenes/${encodeURIComponent(scene.slug)}`} className="progress-circle-link"><Radio size={19} aria-hidden="true"/><span>{scene.title}</span><ArrowRight size={15} aria-hidden="true"/></Link>)}
            {actualCircles.scenesUnavailable||actualCircles.sceneCount>actualCircles.scenes.length?<p role="status">{c.circlesUnknown}</p>:actualCircles.scenes.length===0?<p>{c.scenesEmpty}</p>:null}<Link to="/scenes" className="progress-inline">{c.browseScenes}<ArrowRight size={14} aria-hidden="true"/></Link></div></div>:null}
          <div className="progress-music"><AudioLines size={22} aria-hidden="true"/><div><h3>{c.music}</h3><p>{c.musicCopy}</p><Link to="/music" className="progress-inline">{c.music}<ArrowRight size={14} aria-hidden="true"/></Link></div></div>
          <details className="progress-optional"><summary>{c.worldPath}</summary><p>{c.worldPathCopy}</p><Link to="/progress?view=world" className="progress-inline">{c.worldPath}<ArrowRight size={14} aria-hidden="true"/></Link></details>
        </section>
      </TabsContent>
      <TabsContent value="standing" className="progress-panel">
        <section className="progress-standings"><div className="progress-section-head"><h2>{c.pioneer}</h2><Link to="/growth/pioneer" className="progress-inline">{c.pioneerDetails}<ArrowRight size={14} aria-hidden="true"/></Link></div><p>{c.pioneerCopy}</p><StatusNotice query={standing} copy={c} label={c.standingUnknown}/>
          {actualStanding?actualStanding.season?<><div className="progress-season"><strong>{actualStanding.season.name}</strong><span>{actualStanding.season.status==="active"?c.seasonOpen:c.seasonClosed}</span></div>
            {actualStanding.entries.length?<table className="progress-rank-table"><thead><tr><th>{c.rank}</th><th>{c.member}</th><th>{c.verifiedPoints}</th></tr></thead><tbody>{actualStanding.entries.map(row=><tr key={row.rank}><td>{row.rank}</td><td>{row.name||c.memberUnnamed}</td><td>{formatNumber(row.points)}</td></tr>)}</tbody></table>:<div className="progress-empty"><Medal size={24} aria-hidden="true"/><strong>{c.noStanding}</strong></div>}
          </>:<p className="progress-footnote">{c.noSeason}</p>:null}
          <p className="progress-footnote">{c.impactHeld}</p>
        </section>
      </TabsContent>
    </Tabs>
  </main>;
}
