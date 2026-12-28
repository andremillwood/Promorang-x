import { Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nContext";
import { ContextualInvite } from "@/components/participant/ContextualInvite";
interface ShareButtonProps {
  title:string;description?:string;url?:string;imageUrl?:string;venueName?:string;rewardValue?:string;
  variant?:"default"|"outline"|"ghost"|"secondary";size?:"default"|"sm"|"lg"|"icon";className?:string;
}
/** No inferred referral IDs or unsupported cash/reward guarantees. */
export function ShareButton({title,url,variant="outline",size="sm",className=""}:ShareButtonProps){
 const {t}=useI18n();
 return <ContextualInvite title={title} href={url||window.location.href} kind="moment" trigger={<Button variant={variant} size={size} className={className}><Share2 className="w-4 h-4 mr-2" aria-hidden="true"/>{t("shareButton.label")}</Button>}/>;
}
