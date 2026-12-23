import { currentUiLocale } from "@/i18n/geo-locale";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useSearchParams } from "react-router-dom";
import { FormEvent, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, ArrowRight, CalendarClock, Check, CircleDollarSign, Filter, Mail, MessageSquarePlus, Search, Target, UserRound, Users } from "lucide-react";
import { useAdminCopy } from "@/i18n/admin-operations-copy";
import { API_BASE_URL } from "@/lib/api";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";

const stages = ["new", "qualified", "contacted", "discovery", "proposal", "won", "lost", "nurture"];
const stakeholderLabels: Record<string,string> = { participant:"Participant",host:"Host",merchant:"Merchant",creator:"Creator",brand:"Brand",agency:"Agency" };
const funnelLabels: Record<string,string> = { business:"Business Outcome Brief",scene:"Find Your Scene",moment:"Moment Score",demand:"Demand Snapshot",creator:"Creator Audit",sponsor:"Sponsor Brief" };

async function crmRequest(path: string, options: RequestInit = {}) {
  const { data } = await supabase.auth.getSession();
  const response = await fetch(`${API_BASE_URL}/leads/admin${path}`, { ...options, headers: { Authorization:`Bearer ${data.session?.access_token}`,"Content-Type":"application/json",...(options.headers||{}) } });
  const payload = await response.json(); if (!response.ok) throw new Error(payload.error || "CRM request failed"); return payload.data;
}

const when = (value?: string) => value ? new Intl.DateTimeFormat(currentUiLocale(),{month:"short",day:"numeric",year:"numeric"}).format(new Date(value)) : "Not set";

export function AdminLeadsCRM() {
  const { t: webT } = useWebI18n();
  const copy = useAdminCopy();
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const fromStakeholder = searchParams.get("stakeholder");
  const [filters,setFilters] = useState({search:"",stage:"all",stakeholder:fromStakeholder && Object.keys(stakeholderLabels).includes(fromStakeholder) ? fromStakeholder : "all",funnel:"all"});
  const [page,setPage] = useState(1);
  const [creating,setCreating] = useState(false);
  const [newLead,setNewLead] = useState({email:"",organizationName:"",fullName:"",stakeholderType:"brand",sourceNote:"",currency:"JMD",assignedTo:""});
  const [activityWarning,setActivityWarning] = useState(false);
  const [selected,setSelected] = useState<string|null>(null);
  const [note,setNote] = useState(""); const [task,setTask] = useState("");
  const params = new URLSearchParams({...filters,page:String(page),limit:"50"}).toString();
  const summary = useQuery({queryKey:["crm-summary"],queryFn:()=>crmRequest("/summary")});
  const leads = useQuery({queryKey:["crm-leads",filters,page],queryFn:()=>crmRequest(`?${params}`)});
  const detail = useQuery({queryKey:["crm-lead",selected],queryFn:()=>crmRequest(`/${selected}`),enabled:!!selected});
  const operators = useQuery({queryKey:["crm-operators"],queryFn:()=>crmRequest("/operators")});
  const refresh = () => { qc.invalidateQueries({queryKey:["crm-summary"]}); qc.invalidateQueries({queryKey:["crm-leads"]}); qc.invalidateQueries({queryKey:["crm-lead",selected]}); };
  const create = useMutation({mutationFn:()=>crmRequest("",{method:"POST",body:JSON.stringify({...newLead,assignedTo:newLead.assignedTo||null})}),onSuccess:(record)=>{setActivityWarning(record.auditWarning===true);setCreating(false);setNewLead({email:"",organizationName:"",fullName:"",stakeholderType:"brand",sourceNote:"",currency:"JMD",assignedTo:""});setFilters({search:"",stage:"all",stakeholder:"all",funnel:"all"});setPage(1);setSelected(record.id);refresh();}});
  const update = useMutation({mutationFn:(body:Record<string,unknown>)=>crmRequest(`/${selected}`,{method:"PATCH",body:JSON.stringify(body)}),onSuccess:refresh});
  const addNote = useMutation({mutationFn:()=>crmRequest(`/${selected}/notes`,{method:"POST",body:JSON.stringify({body:note})}),onSuccess:()=>{setNote("");refresh();}});
  const addTask = useMutation({mutationFn:()=>crmRequest(`/${selected}/tasks`,{method:"POST",body:JSON.stringify({title:task,priority:"normal"})}),onSuccess:()=>{setTask("");refresh();}});
  const completeTask = useMutation({mutationFn:(taskId:string)=>crmRequest(`/${selected}/tasks/${taskId}`,{method:"PATCH",body:JSON.stringify({status:"complete"})}),onSuccess:refresh});
  const rows = useMemo(() => leads.data?.leads || [], [leads.data?.leads]);
  const pipeline = useMemo(()=>stages.map(stage=>({stage,leads:rows.filter((lead:any)=>lead.lifecycle_stage===stage)})),[rows]);

  if (summary.isLoading) return <div className="grid gap-4 md:grid-cols-4">{Array.from({length:4}).map((_,i)=><Skeleton key={i} className="h-32 rounded-2xl"/>)}</div>;
  if (summary.error) return <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-sm text-destructive">{(summary.error as Error).message}. Apply the lead CRM migration and deploy the leads API.</div>;
  const s=summary.data||{};

  return <div className="space-y-7">
    <div className="flex justify-end"><Button onClick={()=>{setCreating(true);create.reset();}}>{copy("Add prospect")}</Button></div>
    {activityWarning && <p role="alert" className="rounded-lg border border-amber-500/40 p-3">{copy("Prospect created but the activity log needs review.")}</p>}
    {creating && <section className="rounded-2xl border bg-card p-5"><h2 className="text-xl font-semibold">{copy("Record a business prospect")}</h2><p className="mt-2 text-sm text-muted-foreground">{copy("This creates an internal record. It does not contact anyone or grant marketing consent.")}</p><form className="mt-4 grid gap-3 md:grid-cols-2" onSubmit={e=>{e.preventDefault();create.mutate();}}>
      <label className="text-sm">{copy("Business or organization")}<Input value={newLead.organizationName} onChange={e=>setNewLead({...newLead,organizationName:e.target.value})}/></label>
      <label className="text-sm">{copy("Contact name")}<Input value={newLead.fullName} onChange={e=>setNewLead({...newLead,fullName:e.target.value})}/></label>
      <label className="text-sm">{copy("Business email")}<Input type="email" required value={newLead.email} onChange={e=>setNewLead({...newLead,email:e.target.value})}/></label>
      <label className="text-sm">{copy("Stakeholder")}<select className="mt-1 h-10 w-full rounded-md border bg-background px-2" value={newLead.stakeholderType} onChange={e=>setNewLead({...newLead,stakeholderType:e.target.value})}>{Object.entries(stakeholderLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
      <label className="text-sm">{copy("Source or referral evidence")}<Input required value={newLead.sourceNote} onChange={e=>setNewLead({...newLead,sourceNote:e.target.value})}/></label>
      <label className="text-sm">{copy("Currency")}<select className="mt-1 h-10 w-full rounded-md border bg-background px-2" value={newLead.currency} onChange={e=>setNewLead({...newLead,currency:e.target.value})}>{["JMD","USD","EUR","GBP","CAD"].map(code=><option key={code}>{code}</option>)}</select></label>
      <label className="text-sm">{copy("Assigned operator")}<select className="mt-1 h-10 w-full rounded-md border bg-background px-2" value={newLead.assignedTo} onChange={e=>setNewLead({...newLead,assignedTo:e.target.value})}><option value="">{copy("Unassigned")}</option>{(operators.data || []).map((op:{id:string;name:string})=><option key={op.id} value={op.id}>{op.name}</option>)}</select></label>
      {operators.isError && <p role="alert">{copy("Operator list unavailable")}</p>}
      {create.isError && <p role="alert" className="text-sm text-destructive">{(create.error as Error)?.message || copy("Could not create prospect")}</p>}
      <div className="flex gap-2 md:col-span-2"><Button type="submit" disabled={create.isPending || (!newLead.organizationName.trim() && !newLead.fullName.trim())}>{copy("Save prospect")}</Button><Button type="button" variant="outline" onClick={()=>setCreating(false)}>{copy("Cancel")}</Button></div>
    </form></section>}

    <header className="overflow-hidden rounded-[2rem] border bg-[radial-gradient(circle_at_85%_0%,hsl(var(--primary)/.2),transparent_34%),hsl(var(--card))] p-6 sm:p-8">
      <p className="text-xs font-black uppercase tracking-[.2em] text-primary">Demand desk · first-party CRM</p>
      <div className="mt-3 grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end"><div><h2 className="font-serif text-4xl font-bold tracking-tight sm:text-5xl">Know who raised their hand—and why.</h2><p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">Move diagnostic intent into conversations, proposals and attributable revenue without losing the answers that make each lead useful.</p></div><div className="rounded-2xl border bg-background/80 px-5 py-4"><p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground">{webT("web.needsAttention")}</p><p className="mt-1 text-3xl font-black text-primary">{s.overdue||0}</p><p className="text-xs text-muted-foreground">overdue follow-ups</p></div></div>
    </header>

    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[["Total leads",s.total,Users],["Qualified",s.qualified,Target],["Open pipeline",s.byStage ? ["new","qualified","contacted","discovery","proposal","nurture"].reduce((sum,stage)=>sum+Number(s.byStage[stage]||0),0) : "—",CircleDollarSign],["Won",s.byStage?.won ?? 0,Check]].map(([label,value,Icon]:any)=><article key={label} className="rounded-2xl border bg-card p-5"><Icon className="h-5 w-5 text-primary"/><p className="mt-6 text-3xl font-black">{value}</p><p className="text-xs text-muted-foreground">{label}</p></article>)}
    </section>

    <section className="rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-muted-foreground"><Filter className="h-4 w-4"/>Shape the desk</div>
      <div className="mt-3 grid gap-3 md:grid-cols-[1fr_repeat(3,180px)]"><label className="relative"><Search className="absolute left-3 top-3.5 h-4 w-4 text-muted-foreground"/><Input aria-label="Search leads" className="pl-9" placeholder="Name, email or organization" value={filters.search} onChange={e=>{setPage(1);setFilters({...filters,search:e.target.value});}}/></label>
        {[{key:"stage",items:stages},{key:"stakeholder",items:Object.keys(stakeholderLabels)},{key:"funnel",items:Object.keys(funnelLabels)}].map(group=><select key={group.key} aria-label={`Filter by ${group.key}`} className="h-10 rounded-md border bg-background px-3 text-sm" value={(filters as any)[group.key]} onChange={e=>{setPage(1);setFilters({...filters,[group.key]:e.target.value});}}><option value="all">{webT("citySwitcher.all")} {group.key}s</option>{group.items.map(v=><option key={v} value={v}>{group.key==="funnel"?funnelLabels[v]:group.key==="stakeholder"?stakeholderLabels[v]:v.replaceAll("_"," ")}</option>)}</select>)}
      </div>
    </section>

    {leads.isError ? <div role="alert" className="rounded-xl border border-destructive/40 p-5"><p>{copy("CRM records unavailable")}</p><Button variant="outline" className="mt-3" onClick={()=>leads.refetch()}>{copy("Refresh")}</Button></div> : leads.isLoading ? <Skeleton className="h-96 rounded-2xl"/> : !rows.length ? <section className="rounded-2xl border border-dashed p-16 text-center"><UserRound className="mx-auto h-8 w-8 text-primary"/><h3 className="mt-4 text-xl font-bold">No leads match this view.</h3><p className="mt-2 text-sm text-muted-foreground">Completed lead diagnostics will appear here after capture.</p></section> : <section className="overflow-x-auto pb-3"><div className="grid min-w-[1560px] grid-cols-8 gap-3">{pipeline.map(column=><div key={column.stage} className="rounded-2xl bg-muted/45 p-2"><div className="flex items-center justify-between px-2 py-2"><p className="text-xs font-black uppercase tracking-wider">{column.stage}</p><span className="rounded-full bg-background px-2 py-1 text-[10px] font-bold">{column.leads.length}</span></div><div className="space-y-2">{column.leads.map((lead:any)=><button key={lead.id} onClick={()=>setSelected(lead.id)} className="w-full rounded-xl border bg-card p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><div className="flex items-center justify-between gap-2"><span className="rounded-full bg-primary/10 px-2 py-1 text-[9px] font-black uppercase text-primary">{lead.source === "operator_manual" ? copy("Manual prospect") : lead.qualification_score}</span><span className="text-[9px] text-muted-foreground">{when(lead.last_captured_at)}</span></div><h3 className="mt-3 truncate font-bold">{lead.full_name||lead.email.split("@")[0]}</h3><p className="truncate text-[11px] text-muted-foreground">{lead.organization_name||lead.email}</p><p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">{lead.result_insight}</p><div className="mt-3 border-t pt-2 text-[10px] font-bold text-muted-foreground">{stakeholderLabels[lead.stakeholder_type]} · {funnelLabels[lead.funnel_key]}</div></button>)}</div></div>)}</div></section>}

    {leads.data && <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>{copy("Previous")}</Button><span className="text-sm tabular-nums">{copy("Page")} {page} / {Math.max(1, Math.ceil(leads.data.count/50))}</span><Button variant="outline" disabled={page*50>=leads.data.count} onClick={()=>setPage(p=>p+1)}>{copy("Next")}</Button></div>}
    <Sheet open={!!selected} onOpenChange={open=>!open&&setSelected(null)}><SheetContent className="w-[min(96vw,48rem)] sm:max-w-3xl"><SheetHeader><SheetTitle className="font-serif text-3xl">{detail.data?.lead?.full_name||detail.data?.lead?.email||"Lead record"}</SheetTitle><SheetDescription>{detail.data?.lead?.organization_name||funnelLabels[detail.data?.lead?.funnel_key]} · qualification and relationship record</SheetDescription></SheetHeader>{detail.isError ? <p role="alert" className="mt-4 text-destructive">{copy("Lead detail unavailable")}</p> : detail.isLoading?<Skeleton className="mt-6 h-96"/>:detail.data&&<LeadDetail data={detail.data} operators={operators.data || []} update={update} note={note} setNote={setNote} task={task} setTask={setTask} addNote={addNote} addTask={addTask} completeTask={completeTask}/>}</SheetContent></Sheet>
  </div>;
}

function LeadDetail({data,operators,update,note,setNote,task,setTask,addNote,addTask,completeTask}:any){
  const { t: webT } = useWebI18n();const copy = useAdminCopy();const lead=data.lead;return <div className="mt-6 space-y-6 pb-8">
  {[update,addNote,addTask,completeTask].some(m=>m.isError) && <p role="alert" className="rounded-lg border border-destructive/40 p-3 text-sm text-destructive">{copy("Lead update failed")}</p>}
  <div className="grid grid-cols-3 gap-2"><div className="rounded-xl bg-primary p-4 text-primary-foreground"><p className="text-3xl font-black">{lead.qualification_score}</p><p className="text-[10px] font-black uppercase">Qualification</p></div><div className="rounded-xl border p-4"><p className="text-3xl font-black">{lead.diagnostic_score}</p><p className="text-[10px] font-black uppercase text-muted-foreground">Diagnostic</p></div><div className="rounded-xl border p-4"><p className="text-3xl font-black">{lead.capture_count}</p><p className="text-[10px] font-black uppercase text-muted-foreground">Captures</p></div></div>
  <section className="rounded-2xl border p-5"><div className="flex flex-wrap items-center gap-2"><a href={`mailto:${lead.email}`} className="inline-flex items-center gap-2 font-bold text-primary"><Mail className="h-4 w-4"/>{lead.email}</a>{lead.phone&&<span className="text-sm text-muted-foreground">· {lead.phone}</span>}</div><h3 className="mt-5 font-serif text-2xl font-bold">{lead.result_name}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{lead.result_insight}</p><div className="mt-4 flex flex-wrap gap-2">{Object.entries(lead.answers||{}).map(([key,value])=><span key={key} className="rounded-full bg-muted px-3 py-1 text-[11px]"><b className="capitalize">{key}:</b> {String(value)}</span>)}</div></section>
  <section className="grid gap-3 sm:grid-cols-2"><label className="text-xs font-bold">{copy("Assigned operator")}<select className="mt-1 h-11 w-full rounded-lg border bg-background px-3 text-sm" value={lead.assigned_to||""} onChange={e=>update.mutate({assignedTo:e.target.value||null})}><option value="">{copy("Unassigned")}</option>{operators.map((op:{id:string;name:string})=><option key={op.id} value={op.id}>{op.name}</option>)}</select></label><label className="text-xs font-bold">Pipeline stage<select className="mt-1 h-11 w-full rounded-lg border bg-background px-3 text-sm capitalize" value={lead.lifecycle_stage} onChange={e=>update.mutate({lifecycleStage:e.target.value})}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><label className="text-xs font-bold">Next follow-up<Input className="mt-1" type="datetime-local" defaultValue={lead.next_follow_up_at?.slice(0,16)||""} onBlur={e=>update.mutate({nextFollowUpAt:e.target.value?new Date(e.target.value).toISOString():null})}/></label><label className="text-xs font-bold">{copy("Estimated pipeline value")} ({lead.currency || "—"})<Input className="mt-1" type="number" min="0" defaultValue={lead.estimated_value||""} onBlur={e=>update.mutate({estimatedValue:e.target.value})}/></label><label className="text-xs font-bold">{copy("Realized revenue")} ({lead.currency || "—"})<Input className="mt-1" type="number" min="0" defaultValue={lead.realized_value||""} onBlur={e=>update.mutate({realizedValue:e.target.value})}/></label></section>
  <section className="rounded-2xl border p-5"><h3 className="flex items-center gap-2 font-bold"><MessageSquarePlus className="h-4 w-4 text-primary"/>Relationship notes</h3><form className="mt-3 flex gap-2" onSubmit={(e:FormEvent)=>{e.preventDefault();addNote.mutate();}}><Input value={note} onChange={e=>setNote(e.target.value)} placeholder="What matters for the next conversation?" required/><Button disabled={addNote.isPending}>{webT("web.add")}</Button></form></section>
  <section className="rounded-2xl border p-5"><h3 className="flex items-center gap-2 font-bold"><CalendarClock className="h-4 w-4 text-primary"/>Next actions</h3><form className="mt-3 flex gap-2" onSubmit={(e:FormEvent)=>{e.preventDefault();addTask.mutate();}}><Input value={task} onChange={e=>setTask(e.target.value)} placeholder="Create a follow-up task" required/><Button disabled={addTask.isPending}>{webT("start.createCta")}</Button></form><div className="mt-3 space-y-2">{data.tasks.map((t:any)=><div key={t.id} className="flex items-center justify-between rounded-xl bg-muted/50 p-3 text-sm"><span className={t.status==="complete"?"line-through text-muted-foreground":"font-medium"}>{t.title}</span>{t.status==="open"&&<button onClick={()=>completeTask.mutate(t.id)} className="text-xs font-bold text-primary">{webT("funnel.complete")}</button>}</div>)}</div></section>
  <section><h3 className="text-xs font-black uppercase tracking-wider text-muted-foreground">Relationship timeline</h3><div className="mt-3 border-l pl-5">{data.activities.map((a:any)=><article key={a.id} className="relative border-b py-3 before:absolute before:-left-[25px] before:top-5 before:h-2 before:w-2 before:rounded-full before:bg-primary"><div className="flex justify-between gap-3"><p className="text-sm font-bold">{a.title}</p><time className="text-[10px] text-muted-foreground">{when(a.created_at)}</time></div>{a.body&&<p className="mt-1 text-xs leading-5 text-muted-foreground">{a.body}</p>}</article>)}</div></section>
  <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs leading-5 text-muted-foreground"><AlertCircle className="mb-2 h-4 w-4 text-amber-600"/>Marketing consent: <b>{lead.marketing_consent?"Granted":"Not granted"}</b>. Operational replies to a request are distinct from ongoing marketing.</div>
  </div>}
