import { useState, type ReactNode } from "react";
import { Copy, Send } from "lucide-react";
import { Dialog,DialogContent,DialogHeader,DialogTitle,DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nContext";
import { contextualInviteCopy } from "@/i18n/contextual-invite-copy";
import { composeInviteText,publicInviteUrl,type InviteKind } from "@/lib/contextual-invite";
export function ContextualInvite({title,href,kind,trigger}:{title:string;href:string;kind:InviteKind;trigger:ReactNode}) {
 const {locale}=useI18n(),copy=contextualInviteCopy[locale];
 const [open,setOpen]=useState(false),[choice,setChoice]=useState(0),[note,setNote]=useState(""),[state,setState]=useState<"idle"|"copied"|"manual">("idle");
 const url=publicInviteUrl(href,window.location.origin,kind);
 const text=composeInviteText(title,copy[kind][choice],note);
 const message=url?`${text}\n${url}`:"";
 function changeOpen(next:boolean){setOpen(next);if(!next){setChoice(0);setNote("");setState("idle")}}
 async function copyMessage(){if(!url)return;try{await navigator.clipboard.writeText(message);setState("copied")}catch{setState("manual")}}
 async function send(){if(!url)return;try{if(navigator.share){await navigator.share({title,text,url});changeOpen(false)}else await copyMessage()}catch(e){if(!(e instanceof DOMException&&e.name==="AbortError"))setState("manual")}}
 return <Dialog open={open} onOpenChange={changeOpen}><DialogTrigger asChild>{trigger}</DialogTrigger>
 <DialogContent aria-describedby={undefined} className="sm:max-w-md max-h-[85dvh] overflow-y-auto p-5 rounded-2xl max-sm:!top-auto max-sm:!bottom-0 max-sm:!left-0 max-sm:!translate-x-0 max-sm:!translate-y-0 max-sm:!w-full max-sm:!max-w-none max-sm:rounded-t-2xl max-sm:rounded-b-none max-sm:pb-[max(1.25rem,env(safe-area-inset-bottom))]">
 <DialogHeader><DialogTitle>{copy.invite}</DialogTitle></DialogHeader>
 {!url?<p role="status" className="text-sm text-muted-foreground">{copy.unavailable}</p>:<>
 <p className="font-bold text-base break-words">{title}</p>
 <div role="group" aria-label={copy.why} className="grid gap-2">
   <p className="text-sm font-semibold">{copy.why}</p>
   {copy[kind].map((reason,i)=><button type="button" key={i} aria-pressed={choice===i} className={`w-full text-left min-h-11 rounded-lg px-3 py-2 font-semibold text-sm border ${choice===i?"border-primary text-primary":"border-border text-foreground"}`} onClick={()=>{setChoice(i);setState("idle")}}>{reason}</button>)}
 </div>
 <label className="grid gap-2 text-sm text-muted-foreground">{copy.note}<textarea maxLength={220} value={note} onChange={e=>{setNote(e.target.value);setState("idle")}} className="min-h-20 p-3 rounded-lg border border-border bg-background text-foreground" /></label>
 <div className="grid gap-2"><Button onClick={()=>void send()} className="min-h-12"><Send size={16} aria-hidden="true" className="mr-2"/>{copy.send}</Button>
 <Button variant="outline" onClick={()=>void copyMessage()} className="min-h-11"><Copy size={16} aria-hidden="true" className="mr-2"/>{copy.copy}</Button></div>
 {state==="copied"?<p className="text-sm text-muted-foreground" role="status">{copy.copied}</p>:state==="manual"?<label className="grid gap-2 text-sm">{copy.manual}<textarea readOnly value={message} onFocus={e=>e.target.select()} className="min-h-24 p-3 rounded-lg border border-border bg-background" /></label>:null}
 </>}
 </DialogContent></Dialog>;
}
