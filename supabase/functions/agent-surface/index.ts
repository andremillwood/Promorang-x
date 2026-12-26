import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHandler, PUBLIC_COLUMNS, ECONOMY_COLUMNS } from "./handler.ts";
const url=Deno.env.get("SUPABASE_URL")??"";
const anonKey=Deno.env.get("SUPABASE_ANON_KEY")??"";
const configured=!!url&&!!anonKey;
const client=(token?:string)=>createClient(url,anonKey,{
  auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  ...(token?{global:{headers:{Authorization:"Bearer "+token}}}:{})
});
serve(createHandler({
  configured,
  async authenticate(token){
    const {data,error}=await client().auth.getUser(token);
    if(error){const status=error.status; return {id:null,unavailable:status!==400&&status!==401&&status!==403};}
    return {id:data.user?.id??null};
  },
  async publicList(limit){
    return await client().from("view_public_moment_directory").select(PUBLIC_COLUMNS,{count:"exact"})
      .order("starts_at",{ascending:true}).limit(limit);
  },
  async publicDetail(id){
    return await client().from("view_public_moment_directory").select(PUBLIC_COLUMNS).eq("id",id).maybeSingle();
  },
  async ownEconomy(token,id){
    return await client(token).from("users").select(ECONOMY_COLUMNS).eq("id",id).maybeSingle();
  },
}));

