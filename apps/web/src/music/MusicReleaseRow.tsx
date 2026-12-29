import { useState } from "react";
import { Music2 } from "lucide-react";
import { Link } from "react-router-dom";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { useI18n } from "@/i18n/I18nContext";
import { musicCopy } from "@/i18n/music-copy";
import { discoverySongs, musicPublisherHref, musicSongHref } from "./discovery";
import { useMusicLibrary } from "./library";
import type { Song } from "./model";

export function MusicReleaseRow({song}:{song:Song}) {
  const {locale}=useI18n();const copy=musicCopy(locale);
  const [failed,setFailed]=useState<string|null>(null);
  const href=musicSongHref(song.id);
  if(!href)return null;
  const artwork=!!song.cover&&failed!==song.cover;
  return <ParticipationLinkRow dataKind="music-release" to={href} title={song.title} artwork={artwork}
    media={artwork?<img src={song.cover!} alt="" loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(song.cover)}/>:<div className="grid h-full place-items-center"><Music2 size={28} aria-hidden="true"/></div>}
    metadata={song.curated?copy.curated:copy.music} context={song.artist||copy.unknown} actionLabel={song.curated?copy.listen:copy.release}/>;
}
export function MusicReleaseShelf({publisher}:{publisher?:string}) {
  const {locale}=useI18n();const copy=musicCopy(locale);
  const {query}=useMusicLibrary(!publisher||!!musicPublisherHref(publisher));
  const songs=discoverySongs(query.data?.songs||[],publisher,4);
  // Other inventory is still usable if Music fails. Do not present zero songs
  // as a verified absence or expose an unavailable profile's stored library.
  if(!songs.length){
    if(query.isError)return <p role="status" className="text-xs text-muted-foreground">{copy.unavailable} <button type="button" className="min-h-11 underline" onClick={()=>query.refetch()}>{copy.retry}</button></p>;
    return null;
  }
  const href=publisher?musicPublisherHref(publisher):"/music";
  return <section aria-label={copy.music} className="space-y-3 py-4">
    <header className="flex items-center justify-between gap-3">
      <h2 className="text-xl font-semibold">{copy.music}</h2>
      {href?<Link className="flex min-h-11 items-center text-sm font-semibold text-primary" to={href}>{publisher?copy.artistPage:copy.back} →</Link>:null}
    </header>
    <div className="grid gap-2 sm:grid-cols-2">{songs.map(song=><MusicReleaseRow key={song.id} song={song}/>)}</div>
  </section>;
}
