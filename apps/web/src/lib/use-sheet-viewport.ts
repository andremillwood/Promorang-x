import { useEffect, useState } from "react";

export function calculateSheetViewport(layoutHeight:number, visualTop:number, visualHeight:number) {
  const height=Math.max(0,visualHeight);
  return {
    height,
    bottom:Math.max(0,layoutHeight-Math.max(0,visualTop)-height),
  };
}

/** Only used by opt-in responsive sheets. The physical keyboard can shrink the visual viewport independently of the layout viewport. */
export function useSheetViewport(enabled:boolean) {
  const [value,setValue]=useState<{height:number;bottom:number}|null>(null);
  useEffect(()=>{
    if(!enabled||typeof window==="undefined") return;
    const v=window.visualViewport;
    const update=()=>{
      const layout=document.documentElement.clientHeight||window.innerHeight;
      const next=calculateSheetViewport(layout,v?.offsetTop??0,v?.height??window.innerHeight);
      setValue(previous=>previous?.height===next.height&&previous.bottom===next.bottom?previous:next);
    };
    update();window.addEventListener("resize",update);v?.addEventListener("resize",update);v?.addEventListener("scroll",update);
    return()=>{window.removeEventListener("resize",update);v?.removeEventListener("resize",update);v?.removeEventListener("scroll",update)};
  },[enabled]);
  return enabled?value:null;
}
