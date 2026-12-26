import { useI18n } from "@/i18n/I18nContext";
import { promoshareCopy } from "@/i18n/promoshare-presentation-copy";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Info } from "lucide-react";

interface PromoShareTicketDrawModalProps {
  jackpotAmount?: number | null;
  userTickets?: number | null;
  poolTitle?: string;
  trigger?: React.ReactNode;
}
export function PromoShareTicketDrawModal({jackpotAmount,userTickets,poolTitle,trigger}:PromoShareTicketDrawModalProps) {
  const {locale,formatNumber}=useI18n();
  const copy=promoshareCopy[locale]||promoshareCopy.en;
  const display=(n:number|null|undefined)=>typeof n==="number"&&Number.isFinite(n)&&n>=0?formatNumber(n):copy.unknown;
  return <Dialog>
    <DialogTrigger asChild>{trigger||<Button variant="outline" className="promoshare-v8-modal-trigger gap-2"><Info size={18} aria-hidden="true"/>{copy.cycleInfo}</Button>}</DialogTrigger>
    <DialogContent className="promoshare-v8-dialog">
      <DialogHeader>
        <DialogTitle>{poolTitle||copy.cycleInfo}</DialogTitle>
        <DialogDescription>{copy.informationOnly}</DialogDescription>
      </DialogHeader>
      <dl className="promoshare-v8-dialog-facts">
        <div><dt>{copy.recordedPool}</dt><dd>{display(jackpotAmount)}</dd><p>{copy.poolUnitsUnverified}</p></div>
        <div><dt>{copy.entryCount}</dt><dd>{display(userTickets)}</dd></div>
      </dl>
      <p className="promoshare-v8-distinction">{copy.resultHistoryCopy}</p>
    </DialogContent>
  </Dialog>;
}
