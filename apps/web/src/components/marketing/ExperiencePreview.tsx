import { useState, useRef, useEffect, useId } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Camera, Compass, Megaphone, Store, Users, WalletCards, Share2, CheckCircle2, Archive, ClipboardList, Tag, ScanLine, BarChart3, Package, CircleUserRound, Plus, Search } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { experiencePreviewCopy, previewFields, type ExperienceRole } from "@/i18n/experience-preview-copy";
import logoMark from "@/assets/promorang-logo-full.png";
import coffeeArtwork from "@/assets/moment-coffee-meetup.jpg";
import "./ExperiencePreview.css";

const ROLES: { id: ExperienceRole; icon: LucideIcon; href: string; icons: LucideIcon[] }[] = [
  {id:"participant",icon:Compass,href:"/live",icons:[CalendarDays,Share2,WalletCards,CheckCircle2,Users,Archive]},
  {id:"host",icon:Users,href:"/hosting",icons:[CalendarDays,Share2,ClipboardList,BarChart3]},
  {id:"creator",icon:Camera,href:"/for-creators",icons:[Compass,Camera,BarChart3]},
  {id:"merchant",icon:Store,href:"/for-merchants",icons:[Tag,ScanLine,BarChart3]},
  {id:"brand",icon:Megaphone,href:"/for-brands",icons:[Users,Package,BarChart3]},
];

/** Acquisition previews never appear during auth hydration, signed-in operation,
 * or when the installed app is running. The same gate serves every guest page. */
export function canShowExperiencePreview({user,loading}: {user:unknown;loading?:boolean}) {
  return !user && !loading && typeof window !== "undefined"
    && window.matchMedia?.("(display-mode: standalone)")?.matches !== true
    && (navigator as Navigator & {standalone?:boolean}).standalone !== true;
}

/** Read-only local product illustration. No account, network, sharing or storage
 * is used. Buttons select example states; only the final link opens a real route. */
export function ExperiencePreview({fixedRole}: {fixedRole?:ExperienceRole} = {}) {
  return <ExperienceJourney key={fixedRole ?? "switcher"} fixedRole={fixedRole}/>;
}
function ExperienceJourney({fixedRole}: {fixedRole?:ExperienceRole}) {
  const {locale} = useI18n();
  const copy = experiencePreviewCopy(locale);
  const [selectedRole,setRole] = useState<ExperienceRole>("participant");
  const role = fixedRole ?? selectedRole;
  const titleId = useId();
  const [index,setIndex] = useState(0);
  const rail = useRef<HTMLOListElement>(null);
  useEffect(()=>{
    const list=rail.current;const selected=list?.querySelector<HTMLElement>('[aria-current="step"]');
    if(!list||!selected||list.scrollWidth<=list.clientWidth)return;
    const outer=list.getBoundingClientRect(),inner=selected.getBoundingClientRect();
    if(inner.left<outer.left)list.scrollLeft+=inner.left-outer.left;
    else if(inner.right>outer.right)list.scrollLeft+=inner.right-outer.right;
  },[role,index]);
  const start = useRef<{x:number;y:number}|null>(null);
  const config = ROLES.find(item=>item.id===role)!;
  const journey = copy.journeys[role];
  const step = journey.steps[index];
  const Icon = config.icons[index];
  const fields = previewFields(locale, role, index);
  const change = (direction:number) => setIndex(current=>Math.max(0,Math.min(journey.steps.length-1,current+direction)));
  return <section className={`experience-preview${fixedRole?" experience-preview--fixed":""}`} aria-labelledby={titleId} data-experience-preview data-experience-role={role}>
    <header className="experience-preview-header">
      <h2 id={titleId}>{copy.heading}</h2>
      <p className="experience-preview-sample">{copy.sample}</p>
    </header>
    {!fixedRole && <div className="experience-preview-roles" role="group" aria-label={copy.roleLabel}>
      {ROLES.map(({id,icon:RoleIcon})=><button key={id} type="button" aria-pressed={role===id} onClick={()=>{setRole(id);setIndex(0);}}>
        <RoleIcon size={18} aria-hidden="true"/>{copy.journeys[id].role}
      </button>)}
    </div>}
    <div className="experience-preview-stage">
      <div className="experience-preview-copy">
        <h3>{journey.outcome}</h3>
        <ol className="experience-preview-steps" ref={rail}>
          {journey.steps.map((item,i)=><li key={item.title}><button type="button" aria-current={i===index?"step":undefined} onClick={()=>setIndex(i)}>
            <span className="experience-preview-step-number">{i+1}</span><span>{item.title}</span>{i===index&&<ArrowRight size={16} aria-hidden="true"/>}
          </button></li>)}
        </ol>
        {fixedRole && <p key={role+index} className="experience-preview-summary" aria-live="polite">{step.summary}</p>}
      </div>
      <div className="experience-preview-visual" onTouchStart={e=>{start.current={x:e.touches[0].clientX,y:e.touches[0].clientY};}} onTouchCancel={()=>{start.current=null;}} onTouchEnd={e=>{
        if(!start.current)return;
        const dx=e.changedTouches[0].clientX-start.current.x;const dy=e.changedTouches[0].clientY-start.current.y;
        start.current=null;if(Math.abs(dx)>52&&Math.abs(dx)>Math.abs(dy)*1.5)change(dx<0?1:-1);
      }}>
        <img className="experience-preview-background" src={coffeeArtwork} alt="" loading="lazy"/>
        <span className="experience-preview-image-caption">{copy.image}</span>
        <div className="experience-preview-device" aria-label={step.screen}>
          <div className="experience-preview-device-header"><span className="experience-preview-wordmark"><img src={logoMark} alt=""/>PROMORANG</span><CircleUserRound size={20} aria-hidden="true"/></div>
          <div className="experience-preview-device-body" key={role+index}>
            <div className="experience-preview-screen"><h4>{step.screen}</h4><Icon size={22} aria-hidden="true"/></div>
            {index===0 || (role==="participant"&&index===3) ? <div className="experience-preview-cover"><img src={coffeeArtwork} alt="" loading="lazy"/><span>{copy.image}</span></div> :
              (role==="participant"&&index===2 ? <div className="experience-preview-card"><span>PromoCard</span><WalletCards size={42} aria-hidden="true"/></div> :
              <div className="experience-preview-object"><Icon size={46} strokeWidth={1.5} aria-hidden="true"/></div>)}
            <div className="experience-preview-record"><strong>{step.item}</strong><span>{step.detail}</span></div>
            <dl className="experience-preview-fields">{fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          </div>
          <div className="experience-preview-device-nav" aria-hidden="true"><CalendarDays/><Search/><Plus/><WalletCards/><Archive/></div>
        </div>
        <div className="experience-preview-controls">
          <button type="button" onClick={()=>change(-1)} disabled={index===0} aria-label={copy.prev}><ArrowLeft size={20}/></button>
          <span aria-live="polite">{copy.stage.replace("{current}",String(index+1)).replace("{total}",String(journey.steps.length))}</span>
          <button type="button" onClick={()=>change(1)} disabled={index===journey.steps.length-1} aria-label={copy.next}><ArrowRight size={20}/></button>
        </div>
      </div>
      {!fixedRole && <div className="experience-preview-action">
        <p key={role+index} className="experience-preview-summary" aria-live="polite">{step.summary}</p>
        <Link className="experience-preview-link" to={config.href}>{journey.action}<ArrowRight size={18} aria-hidden="true"/></Link>
      </div>}
    </div>
  </section>;
}
