import { API_BASE_URL } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { useCommercialCopy } from "@/lib/useCommercialCopy";
import { useLocalizedText } from "@/i18n/I18nContext";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, MessageCircleWarning, RefreshCw, ScanLine, Search, Users, Wifi, WifiOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hostDoorCopy } from "@/i18n/host-door-copy";
import "./HostGuestOperations.css";

async function api(actor: string, sessionError: string, path: string, options?: RequestInit) {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.access_token || data.session.user.id !== actor) throw new Error(sessionError);
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token || ""}`,
      ...options?.headers,
    },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "Request failed");
  return body;
}

type DoorView="check-in"|"guests"|"messages";
const DOOR_VIEWS:DoorView[]=["check-in","guests","messages"];
type Notice={message:string;error?:boolean};
type Guest={id:string;full_name:string;status:string;group_name?:string|null;guest_count?:number;meeting_point?:string|null;pass_code?:string|null;checked_in_at?:string|null};
type Delivery={id:string;rsvp_id:string;status:string;updated_at?:string|null};

function actualCount(value:unknown,format:(n:number)=>string){return typeof value==="number"&&Number.isSafeInteger(value)&&value>=0?format(value):"—";}
function actualTime(value:unknown,locale:string){
  if(typeof value!=="string"&&typeof value!=="number")return null;
  const date=new Date(value);
  return Number.isNaN(date.valueOf())?null:date.toLocaleTimeString(locale,{hour:"2-digit",minute:"2-digit"});
}

export default function HostGuestOperations() {
  const {user,loading}=useAuth();
  const {momentId=""}=useParams();
  if(loading||!user||!momentId)return null;
  return <GuestBoard key={user.id+":"+momentId} actor={user.id} momentId={momentId}/>;
}

function GuestBoard({actor,momentId}:{actor:string;momentId:string}){
  const copy=useCommercialCopy();
  const localizedText=useLocalizedText();
  const {t:webT,locale,formatNumber}=useWebI18n();
  const text=hostDoorCopy[locale]||hostDoorCopy.en;
  const [params,setParams]=useSearchParams();
  const requested=params.get("view") as DoorView|null;
  const view=requested&&DOOR_VIEWS.includes(requested)?requested:"check-in";
  const tabsRef=useRef<Record<string,HTMLButtonElement|null>>({});
  const selectView=(value:string,focusTab=false)=>{
    if(!DOOR_VIEWS.includes(value as DoorView)||value===view)return;
    setParams(previous=>{const next=new URLSearchParams(previous);next.set("view",value);return next;},{preventScrollReset:true});
    if(focusTab)tabsRef.current[value]?.focus();
  };
  const [search,setSearch]=useState("");
  const [code,setCode]=useState("");
  const [arrivalNotice,setArrivalNotice]=useState<Notice|null>(null);
  const [deliveryNotice,setDeliveryNotice]=useState<Notice|null>(null);
  const [lastConfirmed,setLastConfirmed]=useState("");
  const checkInFlight=useRef(false);
  const retryFlight=useRef(false);
  const [busy,setBusy]=useState(false);
  const [retrying,setRetrying]=useState("");
  const [online,setOnline]=useState(()=>typeof navigator==="undefined"||navigator.onLine);
  const [reconciled,setReconciled]=useState<Record<string,string|null>>({});
  useEffect(()=>{
    const onOnline=()=>setOnline(true),onOffline=()=>setOnline(false);
    window.addEventListener("online",onOnline);window.addEventListener("offline",onOffline);
    return()=>{window.removeEventListener("online",onOnline);window.removeEventListener("offline",onOffline);};
  },[]);

  const query=useQuery({
    queryKey:["guest-operations",actor,momentId],gcTime:0,retry:false,
    queryFn:async({signal})=>{
      const board=await api(actor,copy("Sign in again to manage guests."),`/guest-rsvp/moments/${encodeURIComponent(momentId)}/operations`,{signal});
      if(board?.moment?.id!==momentId||!board.summary||!Array.isArray(board.guests)||!Array.isArray(board.deliveries))throw new Error(copy("Guest list unavailable"));
      return board;
    },
    refetchInterval:online?30000:false,
  });

  const checkIn=async(raw:string)=>{
    if(!raw.trim()||!online||query.isError||checkInFlight.current)return;
    checkInFlight.current=true;setBusy(true);setArrivalNotice(null);
    try{
      const data=await api(actor,copy("Sign in again to manage guests."),`/guest-rsvp/moments/${encodeURIComponent(momentId)}/check-in`,{method:"POST",body:JSON.stringify({code:raw,verification_method:"manual"})});
      if(typeof data?.guest?.full_name!=="string"||!data.guest.full_name.trim())throw new Error(text.passError);
      const message=(data.already_checked_in?text.already:text.confirmed).replace("{{name}}",data.guest.full_name);
      setArrivalNotice({message});setLastConfirmed(message);setCode(previous=>previous.trim().toUpperCase()===raw.trim().toUpperCase()?"":previous);
      await query.refetch();
    }catch(error){setArrivalNotice({message:error instanceof Error?error.message:text.passError,error:true});}
    finally{checkInFlight.current=false;setBusy(false);}
  };

  const retry=async(deliveryId:string)=>{
    if(!online||query.isError||retryFlight.current||isRetrySuppressed(deliveryId))return;
    retryFlight.current=true;setRetrying(deliveryId);setDeliveryNotice(null);
    try{
      const data=await api(actor,copy("Sign in again to manage guests."),`/guest-rsvp/moments/${encodeURIComponent(momentId)}/deliveries/${encodeURIComponent(deliveryId)}/retry`,{method:"POST",body:"{}"});
      if(data?.success===true){
        // The accepted retry is not a license to send the same delivery again while old roster data remains cached.
        setReconciled(previous=>({...previous,[deliveryId]:deliveries.find(item=>item.id===deliveryId)?.updated_at||null}));setDeliveryNotice({message:text.accepted});
      }else setDeliveryNotice({message:text.notConfirmed,error:true});
      await query.refetch();
    }catch(error){setDeliveryNotice({message:error instanceof Error?error.message:text.retryError,error:true});}
    finally{retryFlight.current=false;setRetrying("");}
  };

  const guests:Guest[]=query.data?.guests||[];
  const filtered=useMemo(()=>{
    const term=search.trim().toLowerCase();
    return guests.filter(guest=>!term||`${guest.full_name} ${guest.group_name||""} ${guest.pass_code||""}`.toLowerCase().includes(term));
  },[guests,search]);
  const deliveries:Delivery[]=query.data?.deliveries||[];
  const latestDelivery=new Map<string,Delivery>();
  deliveries.forEach(delivery=>{if(!latestDelivery.has(delivery.rsvp_id))latestDelivery.set(delivery.rsvp_id,delivery);});
  // A successful retry may leave the old failed row in the cache; wait for a
  // changed provider record. A later observed failure is actionable again.
  useEffect(()=>{
    if(!query.data)return;
    setReconciled(previous=>{
      const next={...previous};
      for(const [id,version] of Object.entries(previous)){
        const item=(query.data.deliveries as Delivery[]).find(row=>row.id===id);
        if(item&&(item.status!=="failed"||(item.updated_at&&item.updated_at!==version)))delete next[id];
      }
      return Object.keys(next).length===Object.keys(previous).length?previous:next;
    });
  },[query.dataUpdatedAt,query.data]);
  const isRetrySuppressed=(id:string)=>Object.prototype.hasOwnProperty.call(reconciled,id);
  const issues=guests.flatMap(guest=>{
    const delivery=latestDelivery.get(guest.id);
    return delivery?.status==="failed"&&!isRetrySuppressed(delivery.id)?[{guest,delivery}]:[];
  });
  const knownStatus=(guest:Guest)=>({checked_in:text.statusCheckedIn,confirmed:text.statusConfirmed,cancelled:text.statusCancelled,refunded:text.statusRefunded}[guest.status]||text.statusUnknown);
  const count=(value:unknown)=>actualCount(value,formatNumber);

  if(query.isLoading)return <section className="host-door" aria-busy="true"><div className="host-door-inner"><p role="status">{webT("common.loading")}</p></div></section>;
  if(query.error||!query.data)return <section className="host-door" role="alert"><div className="host-door-inner"><h1>{copy("Guest list unavailable")}</h1>{!online&&<p className="host-door-muted">{text.offlineTitle}</p>}<button type="button" className="host-door-secondary" disabled={!online||query.isFetching} onClick={()=>void query.refetch()}>{webT("release.18")}</button>
    {arrivalNotice&&<p role="status" className="host-door-notice">{arrivalNotice.message}</p>}{deliveryNotice&&<p role="status" className="host-door-notice">{deliveryNotice.message}</p>}
  </div></section>;

  const {moment,summary}=query.data;
  const lastUpdated=query.dataUpdatedAt?actualTime(query.dataUpdatedAt,locale):null;
  const failed=summary.delivery_failures;
  const failedNumber=typeof failed==="number"&&Number.isSafeInteger(failed)&&failed>=0;
  const failureCount=count(failed);

  return <section className="host-door" aria-labelledby="door-title"><div className="host-door-inner">
    <div className="host-door-top">
      <Link className="host-door-back" to="/dashboard?view=studio&tab=moments"><ArrowLeft size={16} aria-hidden="true"/>{copy("Host workspace")}</Link>
      <button type="button" className="host-door-secondary host-door-refresh" aria-label={webT("common.refresh")} disabled={!online||query.isFetching} onClick={()=>void query.refetch()}><RefreshCw size={16} aria-hidden="true"/><span>{webT("common.refresh")}</span></button>
    </div>
    <header className="host-door-header">
      <p className="host-door-kicker">{copy("Guest list and check-in")}</p><h1 id="door-title">{moment.title}</h1>
      <div className="host-door-meta"><span className="host-door-sync" data-offline={!online||undefined}>{online?<Wifi size={14} aria-hidden="true"/>:<WifiOff size={14} aria-hidden="true"/>}{online?text.sync:text.offline}</span><span className="host-door-status">{moment.status||text.statusUnknown}</span><span className="host-door-muted">{moment.location||webT("venueProfile.locationPending")}</span><span className="host-door-muted">{lastUpdated?`${text.lastSync} ${lastUpdated}`:text.syncUnknown}</span></div>
    </header>
    {!online&&<div role="status" className="host-door-notice" data-warning><strong>{text.offlineTitle}</strong>{text.offlineDetail}</div>}
    <div aria-label={text.summary}>
      <dl className="host-door-summary">
        <div><dt title={text.heldDetail}>{text.held}</dt><dd>{count(summary.places_held)}</dd></div>
        <div><dt title={text.arrivalsDetail}>{text.arrivals}</dt><dd>{count(summary.checked_in)}</dd></div>
      </dl>

    </div>
    <Tabs value={view} onValueChange={value=>selectView(value)} activationMode="manual">
      <TabsList className="host-door-tabs" aria-label={text.tabLabel}>
        <TabsTrigger value="check-in" ref={node=>{tabsRef.current["check-in"]=node;}}><ScanLine size={15} aria-hidden="true"/>{text.checkIn}</TabsTrigger>
        <TabsTrigger value="guests" ref={node=>{tabsRef.current.guests=node;}}><Users size={15} aria-hidden="true"/>{text.guests}</TabsTrigger>
        <TabsTrigger value="messages" ref={node=>{tabsRef.current.messages=node;}}><MessageCircleWarning size={15} aria-hidden="true"/>{text.messages}{(issues.length>0||!failedNumber||failed>0)&&<span className="host-door-tab-count" aria-label={issues.length>0?`${text.latestCount}: ${count(issues.length)}`:`${text.failed}: ${failureCount}`}>{issues.length>0?count(issues.length):failureCount}</span>}</TabsTrigger>
      </TabsList>
      <div className="host-door-task-body">
        {(busy||arrivalNotice)&&<div role={arrivalNotice?.error?"alert":"status"} className="host-door-notice" data-error={arrivalNotice?.error||undefined}><strong>{text.arrivalStatus}</strong>{busy?text.checking:arrivalNotice?.message}</div>}
        {(retrying||deliveryNotice)&&<div role={deliveryNotice?.error?"alert":"status"} className="host-door-notice" data-error={deliveryNotice?.error||undefined}><strong>{text.messageStatus}</strong>{retrying?text.retrying:deliveryNotice?.message}</div>}
        <TabsContent value="check-in" className="mt-0">
          <section className="host-door-panel" aria-labelledby="pass-heading">
            <h2 id="pass-heading">{text.guestPass}</h2>
            <div className="host-door-check-layout">
              <form className="host-door-form" onSubmit={event=>{event.preventDefault();if(view==="check-in")void checkIn(code);}}>
                <label htmlFor="pass-code" className="sr-only">{text.passCode}</label>
                <input id="pass-code" autoComplete="off" spellCheck={false} value={code} onChange={event=>setCode(event.target.value.toUpperCase())} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();if(view==="check-in")void checkIn(code);}}} placeholder="PR-12AB34CD" aria-describedby="door-pass-hint" disabled={!online||busy} className="host-door-input host-door-pass"/>
                <button type="submit" className="host-door-primary" disabled={busy||!code.trim()||!online}>{busy?text.checking:text.confirm}</button>
                <p className="host-door-muted" id="door-pass-hint">{text.passHint}</p>
                {!arrivalNotice&&!busy&&<p className="host-door-muted">{text.noArrival}</p>}
              </form>
              <div className="host-door-task-body">
                {lastConfirmed&&arrivalNotice?.message!==lastConfirmed&&<p className="host-door-muted"><strong>{text.lastConfirmed}:</strong> {lastConfirmed}</p>}
                <p className="host-door-muted">{text.attendance}</p>
                <details className="host-door-guide"><summary>{text.guide}</summary><p className="host-door-muted">{text.guideText}</p></details>
                <button type="button" className="host-door-secondary" onClick={()=>selectView("guests",true)}><Users size={16} aria-hidden="true"/>{text.viewGuests}</button>
              </div>
            </div>
          </section>
        </TabsContent>
        <TabsContent value="guests" className="mt-0">
          <section className="host-door-panel" aria-labelledby="roster-heading">
            <div className="host-door-panel-header"><h2 id="roster-heading">{text.guestList}</h2><label className="host-door-search"><Search size={16} aria-hidden="true"/><input className="host-door-input" aria-label={localizedText("reliability.search-guests.7802547")} value={search} onChange={event=>setSearch(event.target.value)} placeholder={text.searchPlaceholder}/></label></div>
            {filtered.length?<ul className="host-door-roster">{filtered.map(guest=>{
              // Canonical status governs actions; timestamps never silently override a cancelled/refunded status.
              const conflict=guest.status==="confirmed"&&Boolean(guest.checked_in_at);
              const confirmed=guest.status==="confirmed"&&!conflict;
              const checkedIn=guest.status==="checked_in";
              const delivery=latestDelivery.get(guest.id);
              const failedLatest=delivery?.status==="failed"&&!isRetrySuppressed(delivery.id);
              const recorded=checkedIn?actualTime(guest.checked_in_at,locale):null;
              return <li key={guest.id}>
                <div><div className="host-door-roster-head"><h3>{guest.full_name}</h3><span className={`host-door-status ${checkedIn?"host-door-entered":""}`}>{knownStatus(guest)}</span></div>
                <p className="host-door-muted">{guest.group_name||text.individual} · {count(guest.guest_count)} {guest.guest_count===1?webT("rsvp.place"):webT("rsvp.places")} · {guest.meeting_point||text.noMeeting}</p>
                {guest.pass_code&&<p className="host-door-roster-code">{guest.pass_code}</p>}{conflict&&<p className="host-door-failed host-door-muted">{text.statusConflict}</p>}</div>
                <div className="host-door-actions">
                  {confirmed&&guest.pass_code&&<button type="button" className="host-door-primary" disabled={!online||busy} onClick={()=>void checkIn(guest.pass_code!)}>{text.confirm}</button>}
                  {recorded&&<p className="host-door-muted host-door-entered">{text.recordedArrival} · {recorded}</p>}
                  {failedLatest&&<button type="button" className="host-door-secondary" onClick={()=>selectView("messages",true)}>{text.reviewMessage}</button>}
                </div>
              </li>;
            })}</ul>:<p className="host-door-empty">{guests.length?text.noMatches:text.noGuests}</p>}
          </section>
        </TabsContent>
        <TabsContent value="messages" className="mt-0">
          <section className="host-door-panel" aria-labelledby="messages-heading">
            <h2 id="messages-heading">{text.latestFailed}</h2><p className="host-door-muted">{text.latestDetail}</p>
            {issues.length?<ul className="host-door-roster">{issues.map(({guest,delivery})=><li key={delivery.id}>
              <div><h3>{guest.full_name}</h3><p className="host-door-failed host-door-muted">{text.messageIssue}</p></div>
              <div className="host-door-actions"><button type="button" className="host-door-secondary" disabled={!!retrying||!online} onClick={()=>void retry(delivery.id)}>{retrying===delivery.id?text.retrying:text.retryMessage}</button></div>
            </li>)}</ul>:<p className="host-door-empty">{text.noLatest}{failedNumber&&failed>0?` ${text.olderFailures}`:""}</p>}
          </section>
        </TabsContent>
      </div>
    </Tabs>
    <details className="host-door-more"><summary>{text.moreTotals}</summary><dl>
        <div><dt title={text.passesDetail}>{text.passes}</dt><dd>{count(summary.reservations)}</dd></div>
        <div><dt title={text.cancelledDetail}>{text.cancelled}</dt><dd>{count(summary.cancelled)}</dd></div>
        <div><dt title={text.failureDetail}>{text.failed}</dt><dd>{failureCount}</dd></div>
      </dl><p className="host-door-muted">{copy("Participation records do not confirm attendance.")} {text.failureDetail}</p></details>
  </div></section>;
}
