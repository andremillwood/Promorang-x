import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, Compass, Film, ShoppingBag, RefreshCw } from "lucide-react";
import { MusicReleaseRow } from "@/music/MusicReleaseRow";
import { discoverySongs,weaveMusic } from "@/music/discovery";
import type {Song} from "@/music/model";
import type { FeedItem } from "@/services/feed";
import { Skeleton } from "@/components/ui/skeleton";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { commerceDisplayPrice } from "@/lib/commerce-display-price";
import { safeOrganicPreview } from "@/lib/public-content-directory";
import { useI18n } from "@/i18n/I18nContext";
import { cn } from "@/lib/utils";

function FeedMedia({ item }: { item: FeedItem }) {
  const [failed, setFailed] = useState<string | null>(null);
  const image = safeOrganicPreview(item.image_url);
  const Icon = item.object_type === "moment" ? CalendarDays : item.object_type === "product" ? ShoppingBag : Film;
  return image && image !== failed
    ? <img src={image} alt="" loading="lazy" onError={() => setFailed(image)} />
    : <div className="grid h-full place-items-center"><Icon size={28} aria-hidden="true" /></div>;
}

export function checkedMomentDate(value: unknown, zone: unknown, locale: string): string | null {
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value)) ||
      typeof zone !== "string" || !zone.includes("/")) return null;
  try {
    return new Intl.DateTimeFormat(locale, {timeZone:zone, weekday:"short", month:"short",day:"numeric",hour:"numeric", minute:"2-digit",timeZoneName:"short"}).format(new Date(value));
  } catch { return null; }
}

export function FeedStream({items,songs=[],isLoading,onRefresh,isRefreshing=false}:{items:FeedItem[];songs?:Song[];isLoading:boolean;onRefresh?:()=>void;isRefreshing?:boolean}) {
  const {t,locale}=useI18n();
  const visible=items.filter(item=>["moment","content","product"].includes(item.object_type) && !!item.primary_cta.href);
  const rows=weaveMusic(visible,discoverySongs(songs));
  return <div className="participation-surface">
    {isLoading ? <div className="space-y-3" role="status" aria-label={t("activation.feedLoading")}>
      {[0,1,2].map(i=><Skeleton key={i} className="h-28 rounded-xl"/>)}
    </div> : rows.length===0 ? <div className="rounded-2xl border border-border px-5 py-8 text-center">
      <Compass className="mx-auto h-7 w-7 text-primary" aria-hidden="true"/>
      <h3 className="mt-3 text-lg font-semibold">{t("activation.feedEmpty")}</h3>
      <Link to="/discover" className="mt-4 inline-flex min-h-11 items-center gap-2 font-semibold text-primary">{t("activation.feedExplore")}<ArrowRight size={16} aria-hidden="true"/></Link>
    </div> : <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
      {rows.map(row=>{
        if(row.kind==="music")return <article key={"music:"+row.value.id} className="min-w-0 rounded-2xl border border-border p-3"><MusicReleaseRow song={row.value}/></article>;
        const item=row.value;
        const raw=item.raw||{};
        const label=item.object_type==="moment"?t("activation.feedMoment"):item.object_type==="product"?t("activation.feedProduct"):t("activation.feedContent");
        const price=item.object_type==="product"?commerceDisplayPrice(raw.price,raw.currency,locale):null;
        const date=item.object_type==="moment"?checkedMomentDate(item.context.starts_at,raw.timezone,locale):null;
        return <article key={item.id} className="min-w-0 rounded-2xl border border-border p-3">
          <ParticipationLinkRow dataKind={item.object_type} to={item.primary_cta.href!} title={item.title}
            artwork={!!safeOrganicPreview(item.image_url)} media={<FeedMedia item={item}/>}
            metadata={label} context={<>
              {date?<p>{date}</p>:null}{item.context.location_name?<p>{item.context.location_name}</p>:null}
              {price?<p className="font-bold">{price}</p>:null}
              {item.subtitle?<p>{item.subtitle}</p>:null}
            </>} actionLabel={t("auth.open")}/>
        </article>;
      })}
    </div>}
    {onRefresh&&!isLoading?<div className="mt-5 flex justify-center"><button type="button" onClick={onRefresh} disabled={isRefreshing} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold disabled:opacity-50"><RefreshCw aria-hidden="true" className={cn("h-4 w-4",isRefreshing&&"animate-spin motion-reduce:animate-none")}/>{t("activation.feedRefresh")}</button></div>:null}
  </div>;
}
