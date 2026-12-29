import { createClient } from "@supabase/supabase-js";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import type { Library } from "./model";
import { projectMusicLibrary } from "./discovery";

type Reply<T> = PromiseLike<{ data: T | null; error: unknown }>;
type ScopedMusicDb = {
  rpc(fn: "music_library"): Reply<Library>;
  rpc(fn: "music_action", args: {
    action: string; target: string | null; name: string | null; tracks: string[] | null;
  }): Reply<string>;
};
function musicDb(accessToken:string|null) {
  const url=import.meta.env.VITE_SUPABASE_URL;
  const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY||import.meta.env.VITE_SUPABASE_ANON_KEY;
  if(!url||!key)throw new Error();
  return createClient(url,key,{accessToken:async()=>accessToken,
    auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}) as unknown as ScopedMusicDb;
}

export async function ensureMusicIdentity(actor: string|null) {
  const current=await supabase.auth.getSession();
  if(current.error || (current.data.session?.user?.id??null)!==actor)
    throw new Error();
  const token=current.data.session?.access_token??null;
  if(actor&&!token)throw new Error();
  return token;
}

export function useMusicLibrary(enabled=true) {
  const {session,user,loading}=useAuth();
  const actor=session?.user?.id??null;
  const ready=!loading && (user?.id??null)===actor && (!actor||!!session?.access_token);
  const query=useQuery({
    queryKey:["music-library",enabled?(ready?(actor||"guest"):"pending"):"idle"],
    enabled:ready&&enabled,
    queryFn:async()=>{
      if(!ready||!enabled)throw new Error();
      const token=await ensureMusicIdentity(actor);
      const {data,error}=await musicDb(token).rpc("music_library");
      const safe=error?null:projectMusicLibrary(data);
      if(!safe)throw new Error();
      await ensureMusicIdentity(actor);
      return safe;
    },
    retry:1,staleTime:0,gcTime:0,refetchInterval:60000,refetchOnWindowFocus:true,
  });
  return {actor,ready,query:{...query,data:ready&&!query.error?query.data:undefined}};
}
export async function recordMusicAction(actor:string, args:{action:string;target:string|null;name:string|null;tracks:string[]|null}) {
  const token=await ensureMusicIdentity(actor);
  const {data,error}=await musicDb(token).rpc("music_action",args);
  if(error||!data)throw new Error();
  await ensureMusicIdentity(actor);
  return data;
}
