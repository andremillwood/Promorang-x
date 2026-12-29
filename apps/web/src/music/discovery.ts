import type { Song, Library, Playlist } from "./model";
import { secureLink } from "./model";
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const id=(value:unknown):value is string=>typeof value==="string"&&UUID.test(value);
const nonempty=(value:unknown,max:number):value is string=>typeof value==="string"&&!!value.trim()&&value.length<=max;
function publicLink(value:unknown) {
  if(typeof value!=="string")return null;
  const u=secureLink(value);
  if(!u||u.hash)return null;
  if(u.search&&(!["youtube.com","www.youtube.com","m.youtube.com"].includes(u.hostname)||u.pathname!=="/watch"||!/^\?v=[\w-]{11}$/.test(u.search)))return null;
  return u.href;
}
export function musicSongHref(songId:string) {
  return id(songId)?"/music?song="+encodeURIComponent(songId):null;
}
export function musicPublisherHref(publisherId:string) {
  return id(publisherId)?"/music?artist="+encodeURIComponent(publisherId)+"&artistKind=owned":null;
}
function projectSong(value:unknown):Song|null{
  if(!value||typeof value!=="object")return null;
  const s=value as Record<string,unknown>;
  const url=publicLink(s.url);
  if(!id(s.id)||!id(s.publisher)||!nonempty(s.title,200)||!url||
    (s.ends_at!=null&&(typeof s.ends_at!=="string"||!Number.isFinite(Date.parse(s.ends_at))))||
    !Number.isSafeInteger(s.votes)||Number(s.votes)<0||typeof s.voted!=="boolean"||typeof s.following!=="boolean")return null;
  if(s.curated!=null&&typeof s.curated!=="boolean")return null;
  const editorial=s.curated===true;
  if(editorial&&(!["pending","approved","declined",null,undefined].includes(s.request_status as never)||
    (s.manager!=null&&!id(s.manager))||(s.claimable!=null&&typeof s.claimable!=="boolean")))return null;
  return {...(editorial?{curated:true,manager:id(s.manager)?s.manager:null,claimable:s.claimable===true,
    request_status:(s.request_status??null) as Song["request_status"]}:{}),
    id:s.id,publisher:s.publisher,title:s.title,artist:nonempty(s.artist,100)?s.artist:null,genre:nonempty(s.genre,40)?s.genre:null,
    url,cover:publicLink(s.cover),moment:null,ends_at:typeof s.ends_at==="string"?s.ends_at:null,
    votes:Number(s.votes),voted:s.voted,following:s.following};
}
export function projectMusicLibrary(value:unknown):Library|null {
  if(!value||typeof value!=="object")return null;
  const source=value as Record<string,unknown>;
  if(typeof source.week!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(source.week)||!Array.isArray(source.songs)||source.songs.length>100||!Array.isArray(source.lists)||source.lists.length>50)return null;
  const parsed=source.songs.map(projectSong);
  if(parsed.some(s=>!s))return null;
  const songs=(parsed as Song[]).filter(s=>!s.ends_at||Date.parse(s.ends_at)>Date.now());
  const allowed=new Set(songs.map(s=>s.id));
  if(allowed.size!==songs.length)return null;
  const lists:Playlist[]=[];
  for(const value of source.lists){
    if(!value||typeof value!=="object")return null;
    const p=value as Record<string,unknown>;
    if(!id(p.id)||!nonempty(p.title,60)||typeof p.mine!=="boolean"||!Array.isArray(p.tracks)||p.tracks.length>50||p.tracks.some(t=>!id(t)))return null;
    const tracks=p.tracks.filter(t=>allowed.has(t));
    if(p.mine||tracks.length)lists.push({id:p.id,title:p.title,mine:p.mine,tracks});
  }
  return {week:source.week,songs,lists};
}
// Respect the library's canonical recent ordering inside each group; following
// is a genuine preference, not a claim of location or payout.
export function discoverySongs(songs:Song[],publisher?:string,limit=6) {
  const seen=new Set<string>();
  return songs.filter(song=>{
    if(!musicSongHref(song.id)||seen.has(song.id)||(publisher&&(song.curated?song.manager!==publisher:song.publisher!==publisher))||!publicLink(song.url)||(song.ends_at&&Date.parse(song.ends_at)<=Date.now()))return false;
    seen.add(song.id);return true;
  }).sort((a,b)=>publisher?0:Number(b.following)-Number(a.following)).slice(0,limit);
}
export type MixedFeedRow<T> = {kind:"inventory";value:T}|{kind:"music";value:Song};
export function weaveMusic<T>(inventory:T[],songs:Song[]):MixedFeedRow<T>[] {
  const rows:MixedFeedRow<T>[]=[];
  let pointer=0;
  for(let i=0;i<inventory.length;i++){
    rows.push({kind:"inventory",value:inventory[i]});
    if((i+1)%2===0&&pointer<songs.length)rows.push({kind:"music",value:songs[pointer++]});
  }
  while(pointer<songs.length)rows.push({kind:"music",value:songs[pointer++]});
  return rows;
}
