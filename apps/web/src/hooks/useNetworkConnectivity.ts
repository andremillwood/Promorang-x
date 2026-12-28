import {useSyncExternalStore} from "react";
function subscribe(onChange:()=>void){
 if(typeof window==="undefined")return ()=>{};
 window.addEventListener("online",onChange);window.addEventListener("offline",onChange);
 return()=>{window.removeEventListener("online",onChange);window.removeEventListener("offline",onChange)};
}
const getSnapshot=()=>typeof navigator==="undefined"||navigator.onLine!==false;
const getServerSnapshot=()=>true;
/** Browser connectivity hint only. It cannot prove API reachability or successful writes. */
export function useNetworkConnectivity(){return useSyncExternalStore(subscribe,getSnapshot,getServerSnapshot)}
