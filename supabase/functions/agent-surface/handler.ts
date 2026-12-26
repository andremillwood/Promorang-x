// Deliberately limited to the deployed route contract. No privileged client.
export const PUBLIC_COLUMNS = [
  "id","slug","title","description","category","city","country","location",
  "venue_id","venue_name","venue_slug","image_url","starts_at","ends_at",
  "is_active","status","visibility","timezone","country_code","external_source_url",
].join(",");
export const ECONOMY_COLUMNS = "points_balance,keys_balance,gems_balance,user_tier";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, X-Agent-Id, apikey, x-client-info",
};
function json(status: number, value: unknown) {
  return new Response(JSON.stringify(value), { status, headers: {...cors,"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"} });
}
type Row = Record<string, unknown>;
type Result<T> = {data: T; error?: unknown; count?: number | null};
type Auth = { id: string | null, unavailable?: boolean };
export type Dependencies = {
  configured: boolean;
  authenticate: (token:string)=>Promise<Auth>;
  publicList: (limit:number)=>Promise<Result<Row[] | null>>;
  publicDetail: (id:string)=>Promise<Result<Row | null>>;
  ownEconomy: (token:string,id:string)=>Promise<Result<Row | null>>;
  now?: () => string;
};
function safePublicUrl(x:unknown): string|null {
  if(typeof x!=="string") return null;
  try{ const u=new URL(x); return u.protocol==="https:"&&!u.username&&!u.password ? x:null; }catch{return null;}
}
function pickMoment(row:Row):Row {
  const out:Row={};
  for(const key of PUBLIC_COLUMNS.split(",")) {
    // All keys explicitly approved; do not spread arbitrary backend rows.
    if(key in row)out[key]=key==="external_source_url" ? safePublicUrl(row[key]):row[key];
  }
  if(typeof row.venue_id==="string"&&UUID.test(row.venue_id)) {
    out.venue={id:row.venue_id,name:row.venue_name??null,slug:row.venue_slug??null,location:row.location??null,city:row.city??null,country:row.country??null};
  } else out.venue=null;
  return out;
}
function visible(row:Row):boolean {
  return row.is_active===true && row.visibility==="open" && typeof row.status==="string" &&
    !["draft","submitted","reviewed","cancelled","archived","closed"].includes(row.status);
}
function route(pathname:string):string|null {
  for(const prefix of ["/functions/v1/agent-surface","/agent-surface"]){
    if(pathname===prefix)return "/";
    if(pathname.startsWith(prefix+"/"))return pathname.slice(prefix.length);
  }
  return null;
}
async function actor(req:Request,deps:Dependencies):Promise<{token:string,id:string}|Response>{
  const h=req.headers.get("Authorization")??"";
  if(h.length>8192||!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/i.test(h))return json(401,{error:"Unauthorized"});
  const token=h.slice(7);
  try{
    const a=await deps.authenticate(token);
    if(a.unavailable)return json(503,{error:"Authentication unavailable"});
    if(typeof a.id!=="string"||!UUID.test(a.id))return json(401,{error:"Unauthorized"});
    return {token,id:a.id.toLowerCase()};
  }catch{return json(503,{error:"Authentication unavailable"});}
}
export function createHandler(deps:Dependencies) {
  return async function handle(req:Request):Promise<Response> {
    if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
    try {
      const u=new URL(req.url);const path=route(u.pathname);
      if(!path)return json(404,{error:"Not found"});
      if(req.method==="GET"&&path==="/health") {
        if(u.search)return json(400,{error:"Invalid query"});
        return json(deps.configured?200:503,{
          status:deps.configured?"ready":"unavailable",version:"1.0.1",
          timestamp:deps.now?.()??new Date().toISOString(),
          capabilities:deps.configured?["moments.discover","economy.query"]:[],
          unavailable_capabilities:["checkin.submit","attributions.track"],
          dependencies:"not_probed",
        });
      }
      if(!deps.configured)return json(503,{error:"Service unavailable"});
      if(req.method==="GET"&&path==="/moments"){
        const limits=u.searchParams.getAll("limit");
        if([...u.searchParams.keys()].some(k=>k!=="limit")||limits.length>1||limits.some(v=>!/^([1-9]|[1-4][0-9]|50)$/.test(v)))return json(400,{error:"Invalid query"});
        const limit=limits.length?Number(limits[0]):50;
        const r=await deps.publicList(limit);
        if(r.error||!Array.isArray(r.data)||r.data.some(row=>!visible(row))||typeof r.count!=="number"||!Number.isSafeInteger(r.count)||r.count<r.data.length||r.data.length>limit)return json(503,{error:"Public discovery unavailable"});
        return json(200,{data:r.data.map(pickMoment),meta:{total:r.count}});
      }
      if(req.method==="GET"&&path.startsWith("/moments/")){
        const id=path.slice("/moments/".length);
        if(u.search||!UUID.test(id))return json(400,{error:"Invalid Moment identifier"});
        const r=await deps.publicDetail(id.toLowerCase());
        if(r.error)return json(503,{error:"Public discovery unavailable"});
        if(!r.data||!visible(r.data)||typeof r.data.id!=="string"||r.data.id.toLowerCase()!==id.toLowerCase())return json(404,{error:"Moment not found"});
        return json(200,{data:pickMoment(r.data)});
      }
      if(req.method==="GET"&&path.startsWith("/economy/")){
        const id=path.slice("/economy/".length);
        if(u.search||!UUID.test(id))return json(400,{error:"Invalid account identifier"});
        const a=await actor(req,deps);
        if(a instanceof Response)return a;
        if(a.id!==id.toLowerCase())return json(403,{error:"Forbidden"});
        const r=await deps.ownEconomy(a.token,a.id);
        if(r.error)return json(503,{error:"Economy unavailable"});
        if(!r.data)return json(404,{error:"Account not found"});
        const b=r.data;
        // Null is unknown/uninitialized, never fabricated as a zero balance.
        const numeric=(x:unknown)=>x===null||(typeof x==="number"&&Number.isFinite(x))||(typeof x==="string"&&/^-?\d+(\.\d+)?$/.test(x));
        if(![b.points_balance,b.keys_balance,b.gems_balance].every(numeric)||!(b.user_tier===null||typeof b.user_tier==="string"))return json(503,{error:"Economy unavailable"});
        return json(200,{user_id:a.id,balances:{points:b.points_balance,keys:b.keys_balance,gems:b.gems_balance},tier:b.user_tier});
      }
      if(req.method==="POST"&&path==="/checkins"){
        const a=await actor(req,deps);if(a instanceof Response)return a;
        // No canonical validated check-in authority has been established for this route.
        return json(503,{error:"Agent check-in unavailable"});
      }
      return json(404,{error:"Not found"});
    }catch{return json(503,{error:"Service unavailable"});}
  };
}

