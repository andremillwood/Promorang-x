import { useState } from "react";
import { Film } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { safeOrganicPreview } from "@/lib/public-content-directory";

export function OrganicContentPreview({ mediaUrl, title }: { mediaUrl?: string | null; title: string }) {
  const {t}=useI18n();
  const src=safeOrganicPreview(mediaUrl);
  const [failed,setFailed]=useState<string|null>(null);
  return src && failed !== src ? <img src={src} alt={title} referrerPolicy="no-referrer" loading="lazy" decoding="async" className="h-full w-full object-cover" onError={()=>setFailed(src)} /> :
    <span className="flex h-full w-full flex-col items-center justify-center gap-2 p-2 text-center text-sm text-muted-foreground"><Film size={28} aria-hidden="true"/><span>{t("feed.contentPreviewUnavailable")}</span></span>;
}
