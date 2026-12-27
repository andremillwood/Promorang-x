import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { OrganicContentPreview } from "@/components/content/OrganicContentPreview";
import { creatorHref, type PublicCreator } from "@/lib/public-creator-directory";
import { publicContentDate, publicContentHref, safeOrganicPreview, type PublicDirectoryContent } from "@/lib/public-content-directory";
import { useI18n } from "@/i18n/I18nContext";
import { creatorsWorkspaceCopy } from "@/i18n/creators-workspace-copy";

export function PublicCreatorAvatar({creator}:{creator:PublicCreator}) {
  return <Avatar className="creator-directory-avatar"><AvatarImage src={creator.avatar_url || undefined} alt="" referrerPolicy="no-referrer" className="object-cover"/><AvatarFallback>{creator.display_name.slice(0,1).toUpperCase()}</AvatarFallback></Avatar>;
}

export function PublicCreatorCard({creator}:{creator:PublicCreator}) {
  const {locale}=useI18n();const copy=creatorsWorkspaceCopy[locale];
  return <ParticipationLinkRow to={creatorHref(creator.handle)} title={creator.display_name} dataKind="creator"
    media={<PublicCreatorAvatar creator={creator}/>} metadata={`@${creator.handle}`}
    context={creator.headline || creator.bio?.slice(0,150) || undefined} actionLabel={copy.viewProfile}/>;
}

export function CreatorWorkCard({item}:{item:PublicDirectoryContent}) {
  const {locale,t}=useI18n();
  const place=[item.city,item.country].filter(Boolean).join(", ") || item.venue_name || item.location;
  return <ParticipationLinkRow to={publicContentHref(item.id)} title={item.title} dataKind="content" artwork={Boolean(safeOrganicPreview(item.media_url))}
    media={<OrganicContentPreview mediaUrl={item.media_url} title={item.title}/>}
    metadata={<>{item.platform ? <span>{item.platform}</span> : null}<time dateTime={item.posted_at}>{publicContentDate(item,locale)}</time></>}
    context={place || undefined} actionLabel={t("feed.viewContent")}/>;
}
