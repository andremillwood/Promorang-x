import { activationJourney,activationRole,type StakeholderActivationRole } from "@promorang/shared";
import { supabase } from "@/integrations/supabase/client";
import { getGrowthAttribution,trackGrowthEvent } from "@/lib/marketing-attribution";
export type ActivationReceipt={role:StakeholderActivationRole;objective:string;source:string;started_at:string;setup:boolean;first_at:string|null;repeat_at:string|null};
export async function startActivation(role:string,objective:string) {
  const touch=getGrowthAttribution()?.lastTouch;
  let source="direct";
  if(touch?.utm_medium?.toLowerCase()==="qr") source="qr";
  else if(touch?.referral_code||touch?.promopush_tracking_code) source="referral";
  else if(touch?.utm_campaign||touch?.utm_source||touch?.promopush_campaign_id) source="campaign";
  else if(touch?.referrer) { try { if(new URL(touch.referrer).origin!==window.location.origin) source="external"; } catch { /* malformed referrer */ } }
  const {error}=await supabase.rpc("start_stakeholder_activation" as never,{p_role:activationRole(role),p_objective:objective,p_source:source} as never);
  if(error) throw error;
}
export async function loadActivation():Promise<ActivationReceipt[]> {
  const {data,error}=await supabase.rpc("my_stakeholder_activation" as never);
  if(error) throw error;
  if(!Array.isArray(data)) throw new TypeError("Invalid activation receipt list");
  return data as ActivationReceipt[];
}
export function trackActivationSetup(userId:string,role:string,objective:string) {
  return trackGrowthEvent({eventName:"onboarding_completed",journey:activationJourney(role),stage:"captured",entityType:"onboarding",entityId:"preferences",idempotencyKey:`growth:onboarding:${userId}:${role}`,properties:{role,objective}});
}
