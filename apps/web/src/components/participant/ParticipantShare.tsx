import { useLocalizedText } from "@/i18n/I18nContext";
import { useState } from "react";
import { Check, Share2 } from "lucide-react";
export function ParticipantShare({title,href}: {title:string;href:string}) {
  const localizedText = useLocalizedText();
 const [state,setState] = useState<"idle"|"copied"|"failed">("idle");
 async function share() {
  const url = new URL(href,window.location.origin).href;
  try {
   if (navigator.share) { await navigator.share({title,url}); return; }
   await navigator.clipboard.writeText(url); setState("copied");
  } catch (error) {
   if (!(error instanceof DOMException && error.name === "AbortError")) setState("failed");
  }
 }
 return <div className="participant-share"><button type="button" aria-label={localizedText("reliability.share-value0.912919a", { value0: String(title) })} onClick={() => void share()}>{state === "copied" ? <Check size={18} /> : <Share2 size={18} />}</button>{state === "copied" ? <span role="status">{localizedText("reliability.link-copied.44b0d66")}</span> : state === "failed" ? <label className="participant-share-fallback">{localizedText("reliability.copy-this-link.e6aa061")}<input aria-label={localizedText("reliability.link-to-value0.dfa1ce2", { value0: String(title) })} readOnly value={new URL(href,window.location.origin).href} onFocus={event=>event.currentTarget.select()} /></label> : null}</div>;
}
