import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { readOwnerToday, type OwnerTodayRole } from "@/services/operator-today";
import { useAuth } from "@/contexts/AuthContext";

export function useOwnerToday(role:OwnerTodayRole) {
  const {user,session,activeRole,activeOrgId,agencyClients,organizations,loading}=useAuth();
  const [online,setOnline]=useState(()=>typeof navigator==="undefined"||navigator.onLine);
  useEffect(()=>{
    const update=()=>setOnline(navigator.onLine);
    window.addEventListener("online",update);window.addEventListener("offline",update);
    return()=>{window.removeEventListener("online",update);window.removeEventListener("offline",update);};
  },[]);
  const managed=Boolean(activeOrgId&&((agencyClients||[]).some(client=>client.id===activeOrgId)||!(organizations||[]).some(org=>org.id===activeOrgId)));
  const actor=session?.user?.id;
  const agencyUnselected=role==="agency"&&!(organizations||[]).some(org=>org.id===activeOrgId&&org.type==="agency");
  const eligible=Boolean(actor&&user?.id===actor&&session?.access_token&&activeRole===role&&!loading&&!managed&&!agencyUnselected);
  const query=useQuery({
    queryKey:["owner-today",actor,role,activeOrgId||null],
    enabled:eligible&&online,
    queryFn:({signal})=>{if(!eligible||!online)throw new Error();return readOwnerToday(actor!,role,signal,activeOrgId||null);},
    staleTime:0,gcTime:0,retry:false,refetchOnWindowFocus:true,
  });
  return {managed,agencyUnselected,online,eligible,loading:loading||query.isLoading,error:query.isError||!eligible,
    fetching:query.isFetching,data:eligible&&online&&!query.isError?query.data:undefined,retry:()=>{if(eligible&&online)void query.refetch();}};
}
