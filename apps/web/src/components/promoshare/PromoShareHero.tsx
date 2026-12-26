import { Link } from "react-router-dom";
import { ArrowUpRight, Share2, Ticket } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { promoshareCopy } from "@/i18n/promoshare-presentation-copy";

interface PromoShareHeroProps {
  totalTickets: number | null;
  eligibility?: 'qualified' | 'not_qualified' | 'in_progress' | null;
  onViewEntries?: () => void;
}

export function PromoShareHero({totalTickets,eligibility=null,onViewEntries}:PromoShareHeroProps) {
  const {locale,formatNumber,t}=useI18n();
  const copy=promoshareCopy[locale]||promoshareCopy.en;
  const standing=eligibility==='qualified'?copy.qualified:eligibility==='not_qualified'?copy.notQualified:eligibility==='in_progress'?copy.inProgress:copy.noStanding;
  const known=typeof totalTickets==="number"&&Number.isFinite(totalTickets)&&totalTickets>=0;
  return <header className="promoshare-v8-hero">
    <div className="promoshare-v8-intro">
      <p className="promoshare-v8-kicker">{copy.kicker}</p>
      <h1>{copy.title}</h1>
      <p>{copy.intro}</p>
      <p className="promoshare-v8-distinction">{copy.distinction}</p>
      <div className="promoshare-v8-actions">
        <Link to="/card">{copy.goCard}<ArrowUpRight size={17} aria-hidden="true"/></Link>
        <Link to="/economy/promoshare">{copy.rules}<ArrowUpRight size={17} aria-hidden="true"/></Link>
        <button type="button" onClick={()=>window.open("https://api.whatsapp.com/send?text="+encodeURIComponent(copy.shareText+"https://www.promorang.co/discover"),"_blank","noopener,noreferrer")}><Share2 size={17} aria-hidden="true"/>{copy.share}</button>
      </div>
    </div>
    <section className="promoshare-v8-standing" aria-label={t("promoshare.yourStanding")}>
      <div className="promoshare-v8-ticket-head"><Ticket size={22} aria-hidden="true"/><span>{copy.cycleEntries}</span></div>
      <strong>{known?formatNumber(totalTickets):copy.unavailable}</strong>
      <p>{standing}</p>
      {onViewEntries?<button className="promoshare-v8-text-action" type="button" onClick={onViewEntries}>{copy.historyLink}<ArrowUpRight size={17} aria-hidden="true"/></button>:null}
    </section>
  </header>;
}
