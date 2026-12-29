import { ArrowRight, CalendarDays, ChevronRight, Clapperboard, Megaphone, Network, ShieldCheck, Store, Target, Share2, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useOwnerToday } from "@/hooks/useOwnerToday";
import { formatOwnerSchedule, type OwnerTodayRole, type OwnerTodayTask } from "@/services/operator-today";
import { ownerTodayCopy } from "@/i18n/owner-today-copy";
import { useI18n } from "@/i18n/I18nContext";
import { useExperiencePath } from "@/hooks/useExperiencePath";
import type { StakeholderNavRole } from "@promorang/shared";
import { operatorWorkspaceCopy, operatorWorkspaceActions } from "@/i18n/operator-workspace-copy";
import "./OperatorToday.css";

type Props = { role: StakeholderNavRole; greeting: string; workspace: string; preview?: boolean; status: "loading" | "error" | "ready"; retry: () => void; retrying?: boolean };
type Card = {title:string;detail?:string;meta?:string;label?:string;href?:string;hideTools?:boolean;scope?:string;notice?:string;canRetry?:boolean;retry?:()=>void;retrying?:boolean};
export function OperatorToday(props:Props) {
  const {session,user,activeRole,loading}=useAuth();
  if(!props.preview && (props.role==="host"||props.role==="merchant") && session?.user?.id && session.user.id===user?.id && activeRole===props.role && !loading)
    return <OwnerOperatorToday {...props} role={props.role}/>;
  return <OperatorTodayLayout {...props}/>;
}
function OwnerOperatorToday(props:Props & {role:OwnerTodayRole}) {
  const {locale}=useI18n();
  const text=ownerTodayCopy[locale]||ownerTodayCopy.en;
  const state=useOwnerToday(props.role);
  const studio=props.role==="host"?"/dashboard?view=studio&tab=moments":"/dashboard?view=studio&tab=storefront";
  const fallback={label:props.role==="host"?text.studio:text.inventory,href:studio,scope:text.scope};
  const fromTask=(task:OwnerTodayTask):Card=>{
    if(task.kind==="merchant-pending")return {...fallback,title:text.pending,meta:text[task.receiptType],detail:text.pendingDetail,label:text.reviewRecords,href:"/dashboard?view=studio&tab=commerce"};
    if(task.kind==="merchant-listing")return {...fallback,title:task.title,meta:task.active===true?text.activeListing:task.active===false?text.inactiveListing:text.unknownListing};
    return {...fallback,title:task.title,meta:task.kind==="host-window"?text.window:task.kind==="host-upcoming"?text.upcoming:task.kind==="host-draft"?text.draft:text.review,
      detail:task.kind==="host-window"||task.kind==="host-upcoming"?formatOwnerSchedule(task.startsAt,task.timeZone,locale)||text.scheduleUnknown:undefined,label:text.moments};
  };
  let card:Card;
  if(state.managed)card={title:text.managed,detail:text.managedSafe,hideTools:true};
  else if(!state.online)card={...fallback,title:text.offline,detail:text.offlineDetail};
  else if(state.loading||(!state.data&&state.fetching))card={...fallback,title:text.checking};
  else if(state.error||!state.data)card={...fallback,title:text.unavailable,canRetry:state.eligible,retry:state.retry,retrying:state.fetching};
  else {
    card=state.data.task?fromTask(state.data.task):{...fallback,title:props.role==="host"?text.emptyHost:text.emptyMerchant,detail:props.role==="host"?text.emptyHostDetail:text.emptyMerchantDetail};
    if(state.data.partial)card={...card,notice:text.partial,canRetry:true,retry:state.retry,retrying:state.fetching};
  }
  return <OperatorTodayLayout {...props} card={card} ownerLabel={text.personal} />;
}
function OperatorTodayLayout({role,greeting,workspace,preview,status,retry,retrying,card,ownerLabel}: Props & {card?:Card;ownerLabel?:string}) {
  const { locale, t } = useI18n();
  const to = useExperiencePath();
  const copy = operatorWorkspaceCopy[locale] || operatorWorkspaceCopy.en;
  const actions = operatorWorkspaceActions[role] || operatorWorkspaceActions.admin;
  const roleCopy = copy.roles[role] || copy.roles.admin;
  const RoleIcon = ({creator:Clapperboard,host:CalendarDays,merchant:Store,brand:Target,agency:Network,promoter:Share2,marketing:Megaphone,admin:ShieldCheck,participant:Compass})[role] || ShieldCheck;
  return (
    <section className="operator-today" aria-label={workspace} data-operator-role={role}>
      <header className="operator-today-header">
        <p>{greeting}</p>
        <h1>{workspace}</h1>
        {!card?<p className="operator-today-purpose">{roleCopy.purpose}</p>:card.scope?<p className="operator-today-purpose">{card.scope}</p>:null}
      </header>
      <section className="operator-today-next" aria-label={ownerLabel||copy.next}>
        <div className="operator-today-next-text"><span className="operator-today-role-icon"><RoleIcon aria-hidden="true" size={24} strokeWidth={1.8}/></span>
          {card?.meta?<p className="operator-today-task-meta">{card.meta}</p>:null}<h2>{card?.title||roleCopy.first}</h2>
          {card?card.detail?<p>{card.detail}</p>:null:<p>{roleCopy.detail}</p>}
        </div>
        {(!card||card.href)?<Link className="operator-today-primary" to={to(card?.href||actions.primary)}>{card?.label||roleCopy.action}<ArrowRight aria-hidden="true" size={20}/></Link>:null}
        {card&&(card.notice||card.canRetry)?<p role="status" className="operator-today-notice">{card.notice} {card.canRetry?<button type="button" onClick={card.retry} disabled={card.retrying}>{t(card.retrying?"common.tryingAgain":"common.tryAgain")}</button>:null}</p>:null}
      </section>
      {!card?.hideTools?<section className="operator-today-tools" aria-label={copy.tools}>
        <h2>{copy.tools}</h2>
        {actions.tools.map((path,index) => path===card?.href?null:<Link key={path} className="operator-today-row" to={to(path)}><span>{roleCopy.tools[index]}</span><ChevronRight size={18} aria-hidden="true"/></Link>)}
      </section>:null}
      {!card && !preview && status !== "ready" ? <p role="status" className="operator-today-notice">{status === "loading" ? copy.loading : <>{copy.unavailable} <button type="button" disabled={retrying} onClick={retry}>{t(retrying ? "common.tryingAgain" : "common.tryAgain")}</button></>}</p> : null}
      <Link className="operator-today-help" to="/help">{copy.help}<ChevronRight aria-hidden="true" size={18}/></Link>
    </section>
  );
}
