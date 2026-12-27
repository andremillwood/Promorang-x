import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Compass, UsersRound, Users, Globe2 } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { profileCommunityCopy } from "@/i18n/profile-community-copy";
import { readOwnProfileCommunity, type ProfileCommunity as Community } from "@/lib/profile-community";
import { BrandImage } from "@/components/media/BrandImage";
export function ProfileCommunity({userId}:{userId:string}) {
  const {locale}=useI18n();const copy=profileCommunityCopy[locale];
  const [value,setValue]=useState<Community|null>(null);
  const [error,setError]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    let current=true;setValue(null);setError(false);
    readOwnProfileCommunity(userId).then(data=>{if(current)setValue(data)}).catch(()=>{if(current)setError(true)});
    return()=>{current=false};
  },[userId,retry]);
  return <section className="profile-community" aria-label={copy.title}>
    <div className="profile-community-heading"><h2>{copy.title}</h2><span>{copy.private}</span></div>
    <div className="profile-social-links">
      <Link to="/people"><UsersRound aria-hidden="true" size={22}/><span>{copy.people}</span><ArrowUpRight aria-hidden="true" size={15}/></Link>
      <Link to="/crews"><Users aria-hidden="true" size={22}/><span>{copy.crew}</span><ArrowUpRight aria-hidden="true" size={15}/></Link>
      <Link to="/scenes"><Compass aria-hidden="true" size={22}/><span>{copy.scenes}</span><ArrowUpRight aria-hidden="true" size={15}/></Link>
    </div>
    {error ? <p className="profile-community-status" role="alert">{copy.unavailable} <button onClick={()=>setRetry(n=>n+1)}>{copy.retry}</button></p> : !value ? <div className="profile-community-skeleton" aria-busy="true"/> : <>
      {!!value.crew && <Link to="/crews" className="profile-crew-current"><span className="profile-crew-emblem"><Users aria-hidden="true" size={24}/></span><span><small>{copy.crew}</small><strong>{value.crew.name || copy.yourCrew}</strong></span><ArrowUpRight size={17} aria-hidden="true"/></Link>}
      {value.scenes.length>0 && <div className="profile-scene-rail">{value.scenes.slice(0,5).map(scene=><Link key={scene.id} to={`/scenes/${encodeURIComponent(scene.slug)}`}><div className="profile-scene-image">{scene.image_url ? <BrandImage selectionKey={scene.id} src={scene.image_url} title={scene.title} kind="moment"/> : <Globe2 size={27} aria-hidden="true"/>}</div><strong>{scene.title}</strong></Link>)}</div>}
      {value.crewUnavailable || value.scenesUnavailable || value.sceneCount>value.scenes.length ? <p className="profile-community-status" role="status">{copy.partial} <button onClick={()=>setRetry(n=>n+1)}>{copy.retry}</button></p> : !value.crew && !value.scenes.length ? <p className="profile-community-status">{copy.empty}</p> : null}
    </>}
  </section>;
}
