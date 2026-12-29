import { supabase } from "@/integrations/supabase/client";
import { translate } from "@/i18n/I18nContext";

export type OwnerTodayRole = "host" | "merchant";
export type OwnerTodayTask =
  | { kind:"host-window"|"host-upcoming"|"host-draft"|"host-review"; title:string; startsAt?:string; timeZone?:string }
  | { kind:"merchant-pending"; receiptType:"claim"|"reservation"|"purchase"|"redemption" }
  | { kind:"merchant-listing"; title:string; active:boolean|null };
export type OwnerTodaySnapshot = { task:OwnerTodayTask|null; partial:boolean };

const db = supabase as any;
const uuid = (id:string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
const scheduleStatuses=["scheduled","approved_unfunded","funded","joinable","active","processing"];
const reviewStatuses=["draft","submitted","reviewed"];
const receiptTypes=["claim","reservation","purchase","redemption"] as const;
const owner = (row:any, id:string) => row?.host_id===id || row?.organizer_id===id;
const named = (row:any, field:string) => typeof row?.[field]==="string" && row[field].trim() ? row[field].trim() : null;
const date = (value:unknown) => typeof value==="string" && Number.isFinite(Date.parse(value)) ? Date.parse(value) : null;

async function assertOwner(actorId:string, signal?:AbortSignal) {
  if (!uuid(actorId) || signal?.aborted) throw new Error(translate("web.unavailable"));
  const {data,error}=await supabase.auth.getSession();
  if (error || !data.session?.access_token || data.session.user.id!==actorId || signal?.aborted) throw new Error(translate("web.unavailable"));
}

async function rows(makeQuery:()=>any,signal?:AbortSignal,owned?:(row:any)=>boolean) {
  try {
    const result=await makeQuery().abortSignal(signal || new AbortController().signal);
    if (result.error || !Array.isArray(result.data) || (owned&&result.data.some(row=>!owned(row)))) throw new Error(translate("web.unavailable"));
    return {rows:result.data as any[],unavailable:false};
  } catch { return {rows:[] as any[],unavailable:true}; }
}

function chooseHostTask(result:any[],actorId:string,now:number,kind:"host-window"|"host-upcoming"|"host-draft"|"host-review"):OwnerTodayTask|null {
  for(const row of result) {
    const title=named(row,"title");
    if(!owner(row,actorId)||!title||!["stakeholder_created","imported"].includes(row.content_origin))continue;
    if(kind==="host-draft"||kind==="host-review"){
      if(!reviewStatuses.includes(row.status))continue;
      return {kind:row.status==="draft"?"host-draft":"host-review",title};
    }
    if(row.is_active!==true || row.recurrence_enabled!==false || row.schedule_precision!=="exact" || !scheduleStatuses.includes(row.status))continue;
    const start=date(row.starts_at),end=date(row.ends_at);
    if(start===null || (end!==null&&end<=start))continue;
    if(kind==="host-window" ? !(start<=now&&end!==null&&end>now) : start<=now)continue;
    const zone=typeof row.recurrence_timezone==="string"?row.recurrence_timezone:undefined;
    // Local time is displayed only with a valid recorded zone, never the viewer's browser zone.
    return {kind,title,...(zone?{startsAt:row.starts_at,timeZone:zone}:{})};
  }
  return null;
}

/** Existing actor-authorized records only; never reads a managed client or
 * service-role source. A query boundary failure is not an empty workspace. */
export async function readOwnerToday(actorId:string,role:OwnerTodayRole,signal?:AbortSignal):Promise<OwnerTodaySnapshot>{
  await assertOwner(actorId,signal);
  let result:OwnerTodaySnapshot;
  if(role==="host"){
    const now=Date.now(),stamp=new Date(now).toISOString();
    const source=()=>db.from("moments")
      .select("id,host_id,organizer_id,title,status,starts_at,ends_at,recurrence_enabled,recurrence_timezone,schedule_precision,is_active,content_origin")
      .or(`host_id.eq.${actorId},organizer_id.eq.${actorId}`)
      .in("content_origin",["stakeholder_created","imported"]);
    const schedule=()=>source().eq("is_active",true).eq("recurrence_enabled",false)
      .eq("schedule_precision","exact").in("status",scheduleStatuses);
    const [current,upcoming,drafts]=await Promise.all([
      rows(()=>schedule().lte("starts_at",stamp).gt("ends_at",stamp).order("starts_at",{ascending:true}).limit(8),signal,row=>owner(row,actorId)),
      rows(()=>schedule().gt("starts_at",stamp).order("starts_at",{ascending:true}).limit(8),signal,row=>owner(row,actorId)),
      rows(()=>source().in("status",reviewStatuses).order("updated_at",{ascending:false}).limit(8),signal,row=>owner(row,actorId)),
    ]);
    if([current,upcoming,drafts].every(x=>x.unavailable))throw new Error(translate("web.unavailable"));
    result={task:chooseHostTask(current.rows,actorId,now,"host-window")||
      chooseHostTask(upcoming.rows,actorId,now,"host-upcoming")||chooseHostTask(drafts.rows,actorId,now,"host-draft"),
      partial:[current,upcoming,drafts].some(x=>x.unavailable)};
  }else if(role==="merchant"){
    // The existing receipt policy permits only own merchant/customer receipts.
    // Filter merchant ownership again, do not read buyer identity/code/amount/order/settlement.
    const [pending,products]=await Promise.all([
      rows(()=>db.from("commerce_receipts").select("id,merchant_id,receipt_type,status")
        .eq("merchant_id",actorId).eq("status","pending").in("receipt_type",receiptTypes)
        .order("occurred_at",{ascending:true}).limit(8),signal,row=>row?.merchant_id===actorId),
      rows(()=>db.from("merchant_products").select("id,merchant_id,name,is_active")
        .eq("merchant_id",actorId).order("updated_at",{ascending:false,nullsFirst:false}).limit(8),signal,row=>row?.merchant_id===actorId)
    ]);
    if(pending.unavailable&&products.unavailable)throw new Error(translate("web.unavailable"));
    const receipt=pending.rows.find(row=>row?.merchant_id===actorId&&row.status==="pending"&&receiptTypes.includes(row.receipt_type));
    const listings=products.rows.filter(row=>row?.merchant_id===actorId&&named(row,"name"));
    const product=listings.find(row=>row.is_active===true)||listings[0];
    result={task:receipt?{kind:"merchant-pending",receiptType:receipt.receipt_type}:
      product?{kind:"merchant-listing",title:product.name.trim(),active:typeof product.is_active==="boolean"?product.is_active:null}:null,
      partial:pending.unavailable||products.unavailable};
  }else throw new Error(translate("web.unavailable"));
  await assertOwner(actorId,signal);
  return result;
}

export function formatOwnerSchedule(startsAt:string|undefined,timeZone:string|undefined,locale:string):string|null{
  if(!startsAt || !timeZone || date(startsAt)===null || (!timeZone.includes("/")&&timeZone!=="UTC"))return null;
  try {return new Intl.DateTimeFormat(locale,{timeZone,weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"}).format(new Date(startsAt));}catch{return null;}
}

/** Host Studio matches the same host-or-organizer boundary as Today. Unlike
 * the older raw projection, no check-in credentials, payment data or metadata. */
export async function readHostedMomentRecords(actorId:string,signal?:AbortSignal) {
  await assertOwner(actorId,signal);
  const {data,error}=await db.from("moments")
    .select("id,host_id,organizer_id,title,description,category,location,venue_name,starts_at,ends_at,max_participants,reward,image_url,is_active,created_at,updated_at,status,recurrence_enabled,recurrence_timezone,schedule_precision")
    .or(`host_id.eq.${actorId},organizer_id.eq.${actorId}`)
    .order("starts_at",{ascending:true,nullsFirst:false})
    .abortSignal(signal||new AbortController().signal);
  if(error||!Array.isArray(data)||data.some(row=>!owner(row,actorId)))throw new Error(translate("web.unavailable"));
  await assertOwner(actorId,signal);
  return data.filter((row:any)=>owner(row,actorId)).map((row:any)=>({
    id:row.id,host_id:row.host_id,organizer_id:row.organizer_id,title:row.title,description:row.description,
    category:row.category,location:row.location,venue_name:row.venue_name,starts_at:row.starts_at,ends_at:row.ends_at,
    max_participants:row.max_participants,reward:row.reward,image_url:row.image_url,is_active:row.is_active,
    created_at:row.created_at,updated_at:row.updated_at,status:row.status,recurrence_enabled:row.recurrence_enabled,
    recurrence_timezone:row.recurrence_timezone,schedule_precision:row.schedule_precision,
  }));
}
