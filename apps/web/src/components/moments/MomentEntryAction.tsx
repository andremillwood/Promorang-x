import {useI18n} from "@/i18n/I18nContext";
import type {TranslationKey} from "@/i18n/translations";
import {momentEntryCopy} from "@/i18n/moment-entry-copy";
import {offerActions,offerHref,type EntryDecision} from "@/lib/moment-entry";
import {Link} from "react-router-dom";
import {Button} from "@/components/ui/button";

export type EntryPrimary={label:string;detail:string;disabled:boolean;onActivate:()=>void};
export function useEntryPrimary(decision:EntryDecision,activate:()=>void,busy:boolean,holdKeys:boolean):EntryPrimary {
  const {locale}=useI18n();
  const copy=momentEntryCopy[locale];
  if(busy)return {label:copy.joining,detail:"",disabled:true,onActivate:activate};
  if(holdKeys&&decision.kind!=="joined")return {label:copy.refreshStatus,detail:copy.pendingKeys,disabled:false,onActivate:activate};
  switch(decision.kind){
    case "checking":return {label:copy.checking,detail:"",disabled:true,onActivate:activate};
    case "retry":return {label:copy.retry,detail:copy.unknown,disabled:false,onActivate:activate};
    case "reserve":return {label:decision.keys?copy.keys.replace("{{keys}}",String(decision.keys)):copy.reserve,detail:decision.keys?copy.keysDetail.replace("{{keys}}",String(decision.keys)):copy.reserveDetail,disabled:false,onActivate:activate};
    case "offers":return {label:decision.open.length===1?copy.offer:copy.offers,detail:copy.offerDetail,disabled:false,onActivate:activate};
    case "held":return {label:copy.held,detail:copy.heldDetail,disabled:true,onActivate:activate};
    case "blocked":return {label:copy.blocked,detail:copy.blockedDetail,disabled:true,onActivate:activate};
    case "full":return {label:copy.full,detail:copy.fullDetail,disabled:true,onActivate:activate};
    case "closed":return {label:copy.reviewClosed,detail:copy.closedDetail,disabled:false,onActivate:activate};
    case "inactive":return {label:copy.inactive,detail:copy.inactiveDetail,disabled:true,onActivate:activate};
    default:return {label:copy.unavailable,detail:copy.unavailableDetail,disabled:true,onActivate:activate};
  }
}
export function MomentEntryAction({decision,primary,holdKeys,busy,notice}:{decision:EntryDecision;primary:EntryPrimary;holdKeys:boolean;busy:boolean;notice:string|null}){
  const {locale,t,formatNumber}=useI18n();
  const copy=momentEntryCopy[locale];
  return <div className="space-y-2" data-entry-state={decision.kind}>
    {notice?<p role="status" className="text-sm text-amber-200">{notice}</p>:null}
    {primary.detail?<p role="status" className="text-sm leading-5 text-white/75">{primary.detail}</p>:null}
    {(decision.kind==="offers"||decision.kind==="closed")&&!holdKeys&&!busy ? <div className="space-y-2" id="moment-entry-options" tabIndex={-1}>
      {decision.offers.map(x=>{
        const open=decision.open.some(o=>o.id===x.id);
        const action=t(offerActions[x.kind] as TranslationKey);
        const label=<><span className="block text-xs font-semibold">{open?action:copy.closedOption}</span><span className="block font-bold break-words">{x.title}{x.price_jmd!==null&&x.price_jmd>0?" · J$"+formatNumber(x.price_jmd):""}</span></>;
        return open?<Link key={x.id} to={offerHref(x.id)} className="block min-h-12 rounded-xl bg-orange-400 p-3 text-black focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{label}</Link>:<Link key={x.id} to={offerHref(x.id)} className="block min-h-12 rounded-xl border border-white/15 p-3 text-white/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">{label}<span className="block text-xs underline">{copy.reviewClosed}</span></Link>;
      })}
    </div>:<Button type="button" disabled={primary.disabled} onClick={primary.onActivate} className="min-h-12 h-auto w-full whitespace-normal rounded-2xl bg-[#ff5500] text-black hover:bg-[#ff7833] font-bold text-base py-3 disabled:bg-white/10 disabled:text-white/70">{primary.label}</Button>}
  </div>;
}
