import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin } from "lucide-react";
import { OrganicContentPreview } from "./OrganicContentPreview";
import { PieceAllocationEvidence } from "@/components/participation/PieceAllocationEvidence";
import { publicContentDate, publicContentHref, safeOrganicPreview, type PublicDirectoryContent } from "@/lib/public-content-directory";
import { useI18n } from "@/i18n/I18nContext";

export function DirectoryContentCard({item, focused=false}:{item:PublicDirectoryContent;focused?:boolean}) {
  const {t,locale}=useI18n();
  const location=[item.city,item.country].filter(Boolean).join(", ") || item.venue_name || item.location || t("feed.contentLocationUnrecorded");
  const moment=item.linked_moment_slug || item.linked_moment_id;
  const sourceDate=<p className="text-sm text-muted-foreground">{item.platform?.trim() ? <>{item.platform} <span className="sr-only">{t("feed.filterContent")}</span><br/></> : null}<time dateTime={item.posted_at}>{publicContentDate(item,locale)}</time></p>;
  return <article className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground" aria-label={item.title}>
    {focused ? <div className="space-y-2 p-4 sm:p-5"><div className="flex justify-between items-start gap-2"><h1 className="text-2xl font-bold leading-tight">{item.title}</h1><ParticipantShare title={item.title} href={publicContentHref(item.id)} inviteKind="content"/></div>{sourceDate}</div> : null}
    <div className={focused && !safeOrganicPreview(item.media_url) ? "h-24 bg-muted" : "aspect-video bg-muted"}>
      <OrganicContentPreview mediaUrl={item.media_url} title={item.title}/>
    </div>
    <div className="space-y-3 p-4 sm:p-5">
      {!focused ? <>{sourceDate}<h3 className="text-xl font-bold leading-tight">{item.title}</h3></> : null}
      {item.description?.trim() ? <p className={focused ? "whitespace-pre-wrap break-words text-sm leading-relaxed text-muted-foreground" : "line-clamp-3 break-words text-sm text-muted-foreground"}>{item.description}</p> : null}
      <p className="flex items-start gap-2 text-sm text-muted-foreground"><MapPin size={16} className="mt-0.5 shrink-0" aria-hidden="true"/><span>{location}</span></p>
      {focused ? <PieceAllocationEvidence scope="content" /> : null}
      {!focused ? <Link to={publicContentHref(item.id)} className="flex min-h-11 items-center justify-between gap-2 font-semibold text-primary">{t("feed.viewContent")}<ArrowRight size={18} aria-hidden="true"/></Link> : moment ? <Link to={`/moments/${encodeURIComponent(moment)}`} className="flex min-h-11 items-center justify-between gap-2 font-semibold text-primary">{t("contentCard.openMoment")}<ArrowRight size={18} aria-hidden="true"/></Link> : null}
    </div>
  </article>;
}
