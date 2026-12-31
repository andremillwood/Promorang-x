import {useEffect,useState,useCallback,useRef} from "react";
import {supabase} from "@/integrations/supabase/client";
import {API_BASE_URL} from "@/lib/api";
import {failedSources,waitingSources,readEntryStatus,readMomentOffers,readMomentEconomy,type EntrySources,type Source} from "@/lib/moment-entry";

export function useMomentEntrySources(momentId:string|null,actor:string|undefined) {
  const scope=momentId&&actor?actor+":"+momentId:"";
  const [version,setVersion]=useState(0);
  const [loaded,setLoaded]=useState<{scope:string;version:number;sources:EntrySources}|null>(null);
  const latest=useRef({scope,version});
  latest.current={scope,version};
  const refresh=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{
    if(!scope||!momentId||!actor)return;
    const controller=new AbortController();let active=true;
    const put=(sources:EntrySources)=>{
      if(active&&latest.current.scope===scope&&latest.current.version===version)setLoaded({scope,version,sources});
    };
    const timeout=window.setTimeout(()=>{put(failedSources());active=false;controller.abort();},12000);
    const read=async<T,>(op:Promise<T>):Promise<Source<T>>=>{
      try{return {state:"ready",data:await op};}catch{return {state:"error"};}
    };
    const json=async(path:string,token?:string)=>{
      const response=await fetch(API_BASE_URL+path,{signal:controller.signal,headers:token?{Authorization:"Bearer "+token}:undefined});
      if(!response.ok)throw new Error();
      return response.json();
    };
    void (async()=>{
      try {
        const {data}=await supabase.auth.getSession();
        const session=data.session;
        if(!session?.access_token||session.user?.id!==actor)throw new Error();
        if(!active)return;
        const [status,economy,offers]=await Promise.all([
          read(json("/participation/moments/"+encodeURIComponent(momentId)+"/status",session.access_token).then(x=>readEntryStatus(x,momentId,actor))),
          read(json("/moment-economy/moments/"+encodeURIComponent(momentId)).then(x=>readMomentEconomy(x,momentId))),
          read((async()=>{
            const {data,error}=await supabase.rpc("acquisition_action" as never,{op:"moment_actions",d:{moment:momentId}} as never);
            if(error)throw error;
            return readMomentOffers(data);
          })())
        ]);
        put({status,economy,offers});
      }catch{put(failedSources());}finally{window.clearTimeout(timeout);}
    })();
    return ()=>{active=false;window.clearTimeout(timeout);controller.abort();};
  },[scope,momentId,actor,version]);
  const sources=loaded?.scope===scope&&loaded.version===version?loaded.sources:scope?waitingSources():failedSources();
  return {sources,refresh};
}
