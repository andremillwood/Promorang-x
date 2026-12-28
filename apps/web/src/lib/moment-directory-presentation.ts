import type { CanonicalMoment } from "@/services/moment-feed";
import { matchesCityHub, type CityOption } from "@/lib/city-hubs";
export type MomentDirectoryView="current"|"recurring"|"recent";
const current=(m:CanonicalMoment)=>["live","starting_soon","upcoming"].includes(m.lifecycle);
const normalized=(s:string)=>s.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function filterMomentDirectory(moments:CanonicalMoment[],city:CityOption,view:MomentDirectoryView,query:string,category:string,now=Date.now()){
 const q=query.trim().toLocaleLowerCase(),selected=normalized(category);
 return moments.filter(m=>{
  if(!m.id||!m.title?.trim()||!matchesCityHub(m,city))return false;
  if(view==="recent"){if(m.lifecycle!=="recently_ended")return false}
  else if(!current(m)||!Number.isFinite(Date.parse(m.effective_ends_at))||Date.parse(m.effective_ends_at)<=now)return false;
  if(view==="recurring"&&!m.recurrence_enabled)return false;
  if(selected&&selected!=="all"&&normalized(m.category||"")!==selected&&!normalized(m.category||"").split(" ").includes(selected))return false;
  if(!q)return true;
  return [m.title,m.description,m.location,m.venue_name,m.city,m.country,m.category,...(m.associated_brand_names||[])].filter(Boolean).some(v=>String(v).toLocaleLowerCase().includes(q));
 }).sort((a,b)=>{
  const order=["live","starting_soon","upcoming","recently_ended"];
  return order.indexOf(a.lifecycle)-order.indexOf(b.lifecycle)||(view==="recent"?Date.parse(b.starts_at)-Date.parse(a.starts_at):Date.parse(a.starts_at)-Date.parse(b.starts_at));
 });
}
export function momentDirectoryDate(m:CanonicalMoment,locale:string){
 if(!m.starts_at||!Number.isFinite(Date.parse(m.starts_at)))return "";
 const imported=m.content_origin==="imported"||m.content_origin==="scraped",zone=m.recurrence_timezone||m.timezone;
 const exact=Boolean(zone&&m.schedule_precision!=="date"&&(!imported||m.schedule_precision==="exact"));
 try{return new Intl.DateTimeFormat(locale,{month:"short",day:"numeric",...(exact?{hour:"numeric",minute:"2-digit",timeZoneName:"short"}:{}),timeZone:zone||"UTC"}).format(new Date(m.starts_at))}catch{return ""}
}
