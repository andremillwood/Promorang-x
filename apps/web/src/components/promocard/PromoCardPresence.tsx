import { useLocalizedText } from "@/i18n/I18nContext";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMyPromoCard } from "@/hooks/usePeopleExperience";
import { isOwnerExperienceSessionError } from "@/lib/owner-experience-error";
import { authPathForReturn } from "@/lib/post-auth-next";
import { cardAccessState, summarizeCardAccess, type CardAccess } from "@/lib/promocard-presence";
import "./PromoCardPresence.css";

/** An open doorway with a spark: access in motion, without a card silhouette. */
export function PromoCardAccessMark({className=""}:{className?:string}) {
 return <svg viewBox="0 0 24 24" fill="none" className={`promocard-access-mark ${className}`} aria-hidden="true"><path d="M13 3H5v18h8M10 12h10m-4-4 4 4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="m18 2 .8 2.2L21 5l-2.2.8L18 8l-.8-2.2L15 5l2.2-.8L18 2Z" fill="currentColor"/></svg>;
}
const labels={ready:"Ready on PromoCard",saved:"On your PromoCard",pending:"PromoCard · awaiting fulfillment",used:"Used with PromoCard",expired:"PromoCard access expired",unavailable:"PromoCard access unavailable",available:"Claim to PromoCard"};
export function PromoCardBenefitSignal({perk}:{perk:CardAccess}) {
 const state=cardAccessState(perk);
 return <span className="promocard-benefit-signal" data-access-state={state}><PromoCardAccessMark/>{labels[state]}</span>;
}
export function PromoCardActivity({history=false}:{history?:boolean}) {
  const localizedText = useLocalizedText();
 const {user}=useAuth();
 const card=useMyPromoCard();
 if(!user)return null;
 if(isOwnerExperienceSessionError(card.error))return <div className="promocard-activity"><PromoCardAccessMark/><span>{localizedText("reliability.your-promocard-access-couldn-t.a163adb")}</span><Link to={authPathForReturn("/card",{mode:"login",reauth:"1"})}>{localizedText("wallet.signIn")}</Link></div>;
 const summary=summarizeCardAccess([...(card.data?.useThis ? [card.data.useThis] : []),...(card.data?.perks || []),...(card.data?.benefits || []),...(card.data?.used || [])]);
 if(card.isLoading && !card.data)return <div className="promocard-activity" role="status"><PromoCardAccessMark/><span>{localizedText("reliability.checking-your-promocard-access.771e1be")}</span></div>;
 if(card.isError && !card.data)return <div className="promocard-activity"><PromoCardAccessMark/><span>{localizedText("reliability.your-promocard-access-couldn-t.a163adb")}</span><button type="button" onClick={()=>void card.refetch()}>{localizedText("release.18")}</button></div>;
 const next=summary.ready[0] || summary.saved[0];
 return <section className="promocard-activity" aria-label={localizedText("reliability.promocard-access.3cd9989")} data-card-presence="activity">
  <PromoCardAccessMark/>
  <div className="promocard-activity-copy"><p>{localizedText("reliability.promocard-your-access-in-motion.56f9cd0")}</p><h2>{summary.ready.length ? localizedText(summary.ready.length === 1 ? "reliability.promocard.readyCount.one" : "reliability.promocard.readyCount.other", { count: summary.ready.length }) : summary.saved.length ? localizedText("reliability.your-access-is-on-its.6d6765a") : localizedText("reliability.make-your-next-outing-go.bebee96")}</h2><p>{next ? next.title : localizedText("reliability.claim-an-available-offer-keep.2ebf374")}</p>{card.isError ? <p role="status">{localizedText("reliability.last-loaded-details-open-your.746f830")}</p> : null}
  {history ? <ul className="promocard-access-ledger"><li><strong>{summary.ready.length}</strong>{localizedText("watchUnlock.readyToUse")}</li><li><strong>{summary.saved.length}</strong>{localizedText("reliability.saved-pending.27ec51c")}</li><li><strong>{summary.used.length}</strong>{localizedText("common.used")}</li><li><strong>{summary.expired.length}</strong>{localizedText("web.faceExpired")}</li></ul> : summary.used.length ? <p className="promocard-use-history"><Check size={13} aria-hidden="true"/>{localizedText(summary.used.length === 1 ? "reliability.promocard.useCount.one" : "reliability.promocard.useCount.other", { count: summary.used.length })}</p> : null}
  </div>
  <Link to={next ? "/card#use-this" : "/discover?tab=perks"}>{next ? localizedText("reliability.open-my-access.bbb25b9") : localizedText("reliability.find-an-offer.895ecc0")}<ArrowRight size={16} aria-hidden="true"/></Link>
 </section>;
}
export function PromoCardNavCount() {
  const localizedText = useLocalizedText();
 const {user}=useAuth(); const card=useMyPromoCard();
 if(!user || !card.data || card.isError)return null;
 const {ready}=summarizeCardAccess([...(card.data.useThis ? [card.data.useThis] : []),...(card.data.perks || []),...(card.data.benefits || [])]);
 return ready.length ? <span className="promocard-nav-count" aria-label={localizedText(ready.length === 1 ? "reliability.promocard.navReadyCount.one" : "reliability.promocard.navReadyCount.other", { count: ready.length })}>{ready.length}</span> : null;
}
export function PromoCardParticipationLink(){
  const localizedText = useLocalizedText();return <Link to="/card#use-this" className="promocard-participation-link"><PromoCardAccessMark/><span><strong>{localizedText("reliability.participation-recorded.9feca30")}</strong><span>{localizedText("reliability.check-your-promocard-for-issued.2560464")}</span></span><ArrowRight size={16} aria-hidden="true"/></Link>}
