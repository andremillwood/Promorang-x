import {useState} from "react";
import {Link} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {Check,Circle,ArrowRight} from "lucide-react";
import {activationChoices,activationRole} from "@promorang/shared";
import {useAuth} from "@/contexts/AuthContext";
import {useI18n} from "@/i18n/I18nContext";
import type {TranslationKey} from "@/i18n/translations";
import {loadActivation,startActivation} from "@/lib/stakeholder-activation";
import {ActivationGoalPicker} from "./ActivationGoalPicker";
import {Button} from "@/components/ui/button";
export function StakeholderActivationProgress({compact=false}:{compact?:boolean}) {
  const {user,activeRole}=useAuth(),{t,formatDate}=useI18n(),role=activationRole(activeRole),choices=activationChoices(role);
  const query=useQuery({queryKey:["stakeholder-activation",user?.id],queryFn:loadActivation,enabled:!!user&&!compact,staleTime:15000});
  const current=query.data?.find(item=>item.role===role);
  const [selected,setSelected]=useState(""),[changing,setChanging]=useState(false),[saving,setSaving]=useState(false),[failed,setFailed]=useState(false);
  const goal=choices.find(c=>c.id===(selected||current?.objective))||choices[0], currentGoal=choices.find(c=>c.id===current?.objective);
  if(!user||activeRole==="admin")return null;
  if(compact)return <Link to="/journey" className="inline-flex min-h-11 gap-2 items-center text-sm font-bold text-orange-300">{t("activation.progress")}<ArrowRight className="h-4 w-4" aria-hidden="true"/></Link>;
  async function save(){setSaving(true);setFailed(false);try{await startActivation(role,goal.id);await query.refetch();setChanging(false);setSelected("");}catch{setFailed(true);}finally{setSaving(false);}}
  return <section className="my-6 rounded-2xl bg-white/[.04] border border-white/15 p-5 space-y-5" aria-label={t("activation.progress")}>
    <h2 className="font-serif text-2xl font-bold">{t("activation.progress")}</h2><p className="text-sm text-white/65">{t("activation.progressCopy")}</p>
    {query.isLoading?<p role="status">{t("funnel.loading")}</p>:query.isError?<p role="alert">{t("funnel.unavailable")} <button className="underline min-h-11" onClick={()=>void query.refetch()}>{t("funnel.retry")}</button></p>:current&&currentGoal&&!changing?<><h3 className="font-semibold">{t(`activation.${current.objective}` as TranslationKey)}</h3><ol className="space-y-3">
      {([["activation.setup",current.setup,null],["activation.first",!!current.first_at,current.first_at],["activation.repeat",!!current.repeat_at,current.repeat_at]] as const).map(([label,done,date])=><li className="flex items-center gap-3 border-b border-white/10 pb-3" key={label}>{done?<Check className="h-5 w-5 text-emerald-300" aria-hidden="true"/>:<Circle className="h-5 w-5 text-white/50" aria-hidden="true"/>}<span className="flex-1">{t(label)}</span><span className="text-xs">{date?formatDate(date):t(done?"funnel.complete":"activation.pending")}</span></li>)}</ol>
      <div className="flex flex-wrap gap-4 items-center"><Link to={currentGoal.href} className="inline-flex min-h-11 items-center bg-orange-400 text-black rounded-lg px-4 font-semibold">{t("activation.continue")}</Link><button className="min-h-11 underline" onClick={()=>setChanging(true)}>{t("activation.choose")}</button></div>
      </>:<><ActivationGoalPicker role={role} value={goal.id} onChange={setSelected} disabled={saving}/>{failed&&<p role="alert">{t("activation.failed")}</p>}<Button disabled={saving} onClick={()=>void save()}>{t(saving?"funnel.saving":"funnel.save")}</Button></>}
  </section>;
}
