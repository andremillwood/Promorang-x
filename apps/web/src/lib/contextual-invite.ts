export type InviteKind = "moment" | "offer" | "content" | "scene" | "product";
const segment=/^[A-Za-z0-9][A-Za-z0-9_-]{0,199}$/;
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function publicInviteUrl(href:string,origin:string,kind:InviteKind):string|null {
  try {
    const base=new URL(origin),url=new URL(href,base);
    if(url.protocol!==base.protocol||url.username||url.password)return null;
    const official=(host:string)=>host==="promorang.co"||host==="www.promorang.co";
    if(url.origin!==base.origin&&!(official(url.hostname)&&official(base.hostname)&&url.protocol==="https:"))return null;
    const parts=url.pathname.split("/").filter(Boolean);
    let path:string|null=null;
    if(kind==="moment"&&parts[0]==="moments"&&segment.test(parts[1]||"")&&(parts.length===2||parts.length===3&&parts[2]==="record"))path=`/moments/${parts[1]}`;
    if(kind==="offer"&&parts.length===2&&["offers","shop"].includes(parts[0])&&segment.test(parts[1]||"")&&!["promocard","cart"].includes(parts[1]))path=`/${parts[0]}/${parts[1]}`;
    if(kind==="product"&&parts.length===2&&parts[0]==="shop"&&segment.test(parts[1]||"")&&parts[1]!=="cart")path=`/shop/${parts[1]}`;
    if(kind==="scene"&&parts.length===2&&["scenes","scene"].includes(parts[0])&&segment.test(parts[1]||""))path=`/scenes/${parts[1]}`;
    if(kind==="content"&&url.pathname==="/discover/content"){
      const id=url.searchParams.get("content");if(id&&uuid.test(id))path=`/discover/content?content=${id}`;
    }
    if(!path)return null;
    // No inherited ref, admin mode, auth, management tokens, fragment or private note in URL.
    return new URL(path,official(base.hostname)?"https://www.promorang.co":base.origin).href;
  }catch{return null;}
}
export function composeInviteText(title:string,reason:string,note:string){
  const clean=note.trim().slice(0,220);
  return [reason.trim(),title.trim(),clean].filter(Boolean).join("\n");
}
