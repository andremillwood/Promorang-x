import { useLocalizedText } from "@/i18n/I18nContext";
import type { MomentJourneyState } from "@promorang/shared";
import { Check } from "lucide-react";
export function ParticipantJourney({journey}: {journey: MomentJourneyState}) {
  const localizedText = useLocalizedText();
 const steps = [
  {label:localizedText("reliability.reserved.48965d6"),done:Boolean(journey.joined_at)},
  {label:localizedText("reliability.arrived.a714216"),done:Boolean(journey.checked_in_at)},
  {label:localizedText("profile.verified"),done:journey.proof_state === "verified"},
  {label:localizedText("web.kept"),done:Boolean(journey.memory_id)},
 ];
 return <ol className="participant-journey" aria-label={localizedText("reliability.your-participation-trail.1fc17de")}>{steps.map((step,index) => <li key={step.label} data-done={step.done}><span>{step.done ? <Check size={13} aria-label={localizedText("guestPassPage.receiptRecorded")} /> : index+1}</span>{step.label}</li>)}</ol>;
}
