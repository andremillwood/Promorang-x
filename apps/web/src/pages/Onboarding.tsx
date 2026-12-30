import {useEffect,useRef,useState} from "react";
import {useNavigate} from "react-router-dom";
import {ArrowRight} from "lucide-react";
import {useAuth} from "@/contexts/AuthContext";
import {useCreateUserPreferences,useUserPreferences} from "@/hooks/useUserPreferences";
import {useI18n} from "@/i18n/I18nContext";
import {activationRole,activationChoice,activationChoices,hasSetupReceipt,promoCardAimPath} from "@promorang/shared";
import {readPromoCardAim} from "@/lib/promocard-aim";
import {consumePostAuthNext,peekPostAuthNext,defaultPostAuthPath} from "@/lib/post-auth-next";
import {startActivation,trackActivationSetup} from "@/lib/stakeholder-activation";
import {ActivationGoalPicker} from "@/components/onboarding/ActivationGoalPicker";
import {Button} from "@/components/ui/button";

export default function Onboarding() {
  const {t}=useI18n();
  const {user,activeRole,organizations,loading}=useAuth();
  const prefs=useUserPreferences(), create=useCreateUserPreferences();
  const navigate=useNavigate(), role=activationRole(activeRole);
  const [next]=useState(()=>peekPostAuthNext());
  const [choice,setChoice]=useState("");
  const goal=activationChoices(role).find(c=>c.id===choice)||activationChoice(role,next);
  const [error,setError]=useState<"setup"|"tracking"|null>(null),[busy,setBusy]=useState(false);
  const submitted=useRef(false);
  useEffect(()=>{if(!loading&&!user)navigate("/auth",{replace:true});},[user,loading,navigate]);
  useEffect(() => {
    if (loading || !user || submitted.current || !hasSetupReceipt(prefs.data)) return;
    // Replayed effects must not replace a consumed invitation with the role default.
    submitted.current = true;
    navigate(consumePostAuthNext(next) || defaultPostAuthPath(activeRole), { replace: true });
  }, [loading, user, prefs.data, navigate, activeRole, next]);
  async function finish(track=true) {
    if(!user||busy)return;
    submitted.current=true;setBusy(true);setError(null);
    try {
      if(track){try{await startActivation(role,goal.id);}catch{setError("tracking");return;}}
      if(!hasSetupReceipt(prefs.data)){
        const aim=readPromoCardAim();
        await create.mutateAsync({preferred_categories:aim?.categories||[],lifestyle_tags:aim?.lifestyleTags||[],preferred_times:aim?.preferredTimes||[],city:aim?.cityLabel||undefined,notification_enabled:false,location_sharing_enabled:false});
      }
      void trackActivationSetup(user.id,role,goal.id);
      const target=consumePostAuthNext(next)||goal.href;
      const workspaceType=role==="host"?"merchant":role;
      const needsWorkspace=role==="brand"||role==="agency"||(["host","merchant"].includes(role)&&target.startsWith("/merchant/acquisition"));
      if(needsWorkspace&&!organizations?.some(org=>org.type===workspaceType)){
        navigate(`/onboarding/brand?type=${workspaceType}&next=${encodeURIComponent(target)}`,{replace:true});return;
      }
      navigate(target==="/card"?promoCardAimPath(readPromoCardAim()):target,{replace:true});
    } catch {setError("setup");} finally {setBusy(false);}
  }
  if(loading||prefs.isLoading||!user)return <main className="min-h-dvh grid place-items-center" role="status">{t("onboarding.loading")}</main>;
  if(prefs.isError)return <main className="p-6" role="alert">{t("funnel.unavailable")} <Button onClick={()=>void prefs.refetch()}>{t("funnel.retry")}</Button></main>;
  return <main className="min-h-dvh px-4 py-12 bg-background"><section className="mx-auto max-w-xl space-y-7">
    <h1 className="font-serif text-3xl font-bold sm:text-4xl">{t(next?"activation.resume":"activation.title")}</h1>
    <p className="text-muted-foreground">{t(next?"activation.resumeCopy":"activation.subtitle")}</p>
    {!next&&<ActivationGoalPicker role={role} value={goal.id} onChange={setChoice} disabled={busy}/>}
    {error&&<p role="alert" className="rounded-lg border border-destructive p-3">{t(error==="tracking"?"activation.failed":"activation.setupFailed")}</p>}
    <Button className="w-full min-h-12 gap-2" disabled={busy} onClick={()=>void finish()}>{t(busy?"funnel.saving":"activation.continue")}<ArrowRight className="h-4 w-4" aria-hidden="true"/></Button>
    {error==="tracking"&&<Button variant="ghost" className="w-full" onClick={()=>void finish(false)} disabled={busy}>{t("activation.withoutTracking")}</Button>}
  </section></main>;
}
