import { useId, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ClipboardList, FileText, RotateCcw } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { stakeholderStoryboardCopy, type StoryRole } from "@/i18n/stakeholder-storyboard-copy";
import art from "@/assets/moment-art-workshop.jpg";
import dance from "@/assets/moment-concert.jpg";
import walking from "@/assets/placeholders/outdoors-03.webp";
import tableDining from "@/assets/placeholders/dining-05.webp";
import menuDish from "@/assets/placeholders/dining.webp";
import coffee from "@/assets/moment-coffee-meetup.jpg";
import store from "@/assets/placeholders/shopping-09.webp";
import community from "@/assets/placeholders/community-08.webp";
import "./StakeholderStoryboard.css";

const storyImage:Record<StoryRole,string>={participant:art,host:art,creator:dance,community:walking,merchant:tableDining,brand:coffee,agency:menuDish,enterprise:store,cause:community};

/** Public, fictional storyboard. All interactions only select local example states. */
export function StakeholderStoryboard({role}:{role:StoryRole}){
  const {locale}=useI18n();
  const copy=stakeholderStoryboardCopy[locale];
  const story=copy.stories[role];
  const [index,setIndex]=useState(0);
  const id=useId();
  const refs=useRef<Array<HTMLButtonElement|null>>([]);
  const stage=story.steps[index];
  const last=index===2;
  const step=(i:number,focus=false)=>{
    setIndex(i);
    if(focus) refs.current[i]?.focus({preventScroll:true});
  };
  return <section className="stakeholder-storyboard" data-experience-preview data-experience-role={role} data-stakeholder-storyboard={role} aria-labelledby={`${id}-heading`}>
    <header className="stakeholder-storyboard-header">
      <div><h2 id={`${id}-heading`}>{copy.title}</h2><h3>{story.title}</h3></div>
      <p className="stakeholder-storyboard-example" id={`${id}-boundary`}>{copy.example}</p>
    </header>
    <div className="stakeholder-storyboard-tabs" role="tablist" aria-label={copy.tabs}>
      {story.steps.map((item,i)=><button type="button" role="tab" key={i} ref={el=>{refs.current[i]=el;}} id={`${id}-tab-${i}`} aria-controls={`${id}-panel`} aria-selected={i===index} tabIndex={i===index?0:-1} onClick={()=>step(i)} onKeyDown={e=>{
        let next=e.key==="ArrowRight"?(i+1)%3:e.key==="ArrowLeft"?(i+2)%3:e.key==="Home"?0:e.key==="End"?2:null;
        if(next===null)return;e.preventDefault();step(next,true);
      }}>
        <span className="stakeholder-storyboard-number" aria-hidden="true">{i<index?<Check size={15}/>:i+1}</span><span>{item.tab}</span>
      </button>)}
    </div>
    <div className="stakeholder-storyboard-panel" role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${index}`} aria-describedby={`${id}-boundary`} tabIndex={0}>
      <div className="stakeholder-storyboard-narrative">
        <p className="stakeholder-storyboard-actor">{stage.actor}</p>
        <h4>{stage.action}</h4>
        <p className="stakeholder-storyboard-progress" aria-live="polite">{copy.stage.replace("{current}",String(index+1))}</p>
      </div>
      <article className={`stakeholder-storyboard-object${last?" stakeholder-storyboard-object--record":""}`} data-storyboard-stage={index+1}>
        {!last&&<figure><img src={storyImage[role]} alt="" width={900} height={600} loading="lazy" decoding="async"/><figcaption>{copy.photo}</figcaption></figure>}
        <div className="stakeholder-storyboard-object-body">
          {last&&<div className="stakeholder-storyboard-record-icon" aria-hidden="true"><ClipboardList size={27} strokeWidth={1.7}/></div>}
          <h5>{stage.object}</h5>
          <p className="stakeholder-storyboard-detail">{last?<FileText size={18} aria-hidden="true"/>:<CalendarDays size={18} aria-hidden="true"/>}{stage.detail}</p>
          <p className="stakeholder-storyboard-context">{last?<Check size={18} aria-hidden="true"/>:<ArrowRight size={18} aria-hidden="true"/>}{stage.context}</p>
        </div>
      </article>
      <div className="stakeholder-storyboard-controls">
        <button type="button" className="stakeholder-storyboard-prev" aria-label={copy.previous} disabled={index===0} onClick={()=>step(index-1)}><ArrowLeft size={20} aria-hidden="true"/></button>
        <button type="button" className="stakeholder-storyboard-next" onClick={()=>step(last?0:index+1)} aria-label={last?copy.replay:`${stage.next} — ${copy.next}`}>
          {last?<>{copy.replay}<RotateCcw size={18} aria-hidden="true"/></>:<>{stage.next}<ArrowRight size={18} aria-hidden="true"/></>}
        </button>
      </div>
    </div>
  </section>;
}
