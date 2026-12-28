import {WifiOff} from "lucide-react";
import {useI18n} from "@/i18n/I18nContext";
import {networkNoticeCopy} from "@/i18n/network-notice-copy";
import {useNetworkConnectivity} from "@/hooks/useNetworkConnectivity";
export function OfflineNotice(){
 const {locale}=useI18n(),online=useNetworkConnectivity(),copy=networkNoticeCopy[locale];
 if(online)return null;
 return <div role="status" aria-live="polite" className="min-w-0 bg-muted text-foreground px-4 py-2.5 text-sm border-b border-border"><div className="mx-auto flex max-w-[1440px] items-start gap-2"><WifiOff className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true"/><p className="min-w-0 leading-snug"><strong>{copy.offline}</strong>{" "}{copy.detail}</p></div></div>;
}
