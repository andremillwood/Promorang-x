import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, CheckCircle2, Film, MapPin, MessageCircle, Radio, Plus, Send } from "lucide-react";
import { useMarket } from "@/contexts/MarketContext";
import { useCreateFindOrAskDiscovery } from "@/hooks/useFindOrAsk";
import { useI18n } from "@/i18n/I18nContext";
import { askPostCopy } from "@/i18n/ask-post-copy";
import "./AskPostV8.css";
import { FindOrAskDemandRail } from "@/components/discovery/FindOrAskDemandRail";
import { useAuth } from "@/contexts/AuthContext";
import { ExperienceShell } from "@/components/people/ExperienceShell";
import { MarketOpportunityInbox } from "@/components/market/MarketOpportunityInbox";
import { resolveDemandRole } from "@/lib/discovery-demand";

export default function DemandInbox() {
  const { activeRole, user } = useAuth();
  const role = resolveDemandRole(activeRole);
  if (!activeRole || activeRole === "participant") return <AskPostComposer key={user?.id || "guest"} />;

  return (
    <ExperienceShell
      eyebrow="MARKET OPPORTUNITIES"
      title="What is the market asking for?"
      description="See what people are asking for before you decide whether and how to respond. Interest can guide a decision, but it is not a promise of conversion."
      backTo="/dashboard"
    >
      <MarketOpportunityInbox role={role} />
    </ExperienceShell>
  );
}

type Kind = "question" | "demand";
type Review = { query: string; kind: Kind; city: string; language: string; authorName: string };

function AskPostComposer() {
  const { user, profile } = useAuth();
  const { city } = useMarket();
  const { locale } = useI18n();
  const copy = askPostCopy[locale] || askPostCopy.en;
  const create = useCreateFindOrAskDiscovery();
  const [kind, setKind] = useState<Kind>("question");
  const [draft, setDraft] = useState("");
  const [review, setReview] = useState<Review | null>(null);
  const [receipt, setReceipt] = useState<{ duplicate: boolean } | null>(null);
  const [failure, setFailure] = useState(false);
  const lock = useRef(false);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const trimmed = draft.trim();
  const length = Array.from(trimmed).length;
  const valid = length >= 3 && length <= 280;
  const authorName = String(profile?.display_name || user?.user_metadata?.full_name || copy.communityMember).trim() || copy.communityMember;
  const changed = review && (review.city !== city.name || review.language !== locale || review.authorName !== authorName);

  useEffect(() => { if (review || receipt) heading.current?.focus(); }, [review, receipt]);
  const resetReview = () => { setReview(null); setFailure(false); requestAnimationFrame(() => textarea.current?.focus()); };
  const submit = async () => {
    if (!user || !review || changed || lock.current) return;
    lock.current = true;
    setFailure(false);
    try {
      const result = await create.mutateAsync({ ...review, source: "home", recovery: review.kind === "question" ? "ask_people" : "request_something" });
      if (!result?.discovery_id || result.semantic_kind !== review.kind || result.status !== "active" || typeof result.duplicate !== "boolean") { setFailure(true); return; }
      setReceipt({ duplicate: result.duplicate });
      setReview(null);
      setDraft("");
    } catch { setFailure(true); }
    finally { lock.current = false; }
  };

  return <main className="ask-post-v8"><div className="ask-post-wrap">
    <header className="ask-post-header"><p className="ask-post-location"><MapPin size={16} aria-hidden="true"/>{city.name}</p><h1>{copy.title}</h1><p>{copy.intro}</p></header>
    <div className="ask-post-layout">
      <section className="ask-post-composer" aria-label={copy.title}>
        {receipt ? <div className="ask-post-receipt" role="status"><CheckCircle2 size={30} aria-hidden="true"/><h2 tabIndex={-1} ref={heading}>{receipt.duplicate ? copy.duplicate : copy.saved}</h2><p>{receipt.duplicate ? copy.duplicateText : copy.savedText}</p><button className="ask-post-primary" onClick={() => { setReceipt(null); requestAnimationFrame(() => textarea.current?.focus()); }}>{copy.another}<Plus size={18} aria-hidden="true"/></button></div>
        : review ? <div className="ask-post-review"><h2 tabIndex={-1} ref={heading}>{copy.reviewTitle}</h2><p className="ask-post-review-kind">{review.kind === "question" ? copy.question : copy.want}</p><p className="ask-post-preview">{review.query}</p><p>{copy.location}: {review.city}</p><p>{copy.author}: {review.authorName}</p><p>{copy.publicNote}</p>{changed ? <p role="alert">{copy.changed}</p> : null}{failure ? <p role="alert">{copy.error}</p> : null}<div className="ask-post-actions"><button className="ask-post-secondary" disabled={create.isPending} onClick={resetReview}>{copy.edit}</button><button className="ask-post-primary" type="button" disabled={create.isPending || Boolean(changed) || !user} onClick={() => void submit()}>{create.isPending ? copy.sending : copy.submit}<Send size={18} aria-hidden="true"/></button></div></div>
        : <><div className="ask-post-intents" role="group" aria-label={copy.title}><button type="button" aria-pressed={kind === "question"} onClick={() => setKind("question")}><MessageCircle size={19} aria-hidden="true"/>{copy.question}</button><button type="button" aria-pressed={kind === "demand"} onClick={() => setKind("demand")}><Radio size={19} aria-hidden="true"/>{copy.want}</button></div>
          <p className="ask-post-hint">{kind === "question" ? copy.questionHint : copy.wantHint}</p>
          <label htmlFor="ask-post-draft">{kind === "question" ? copy.questionLabel : copy.wantLabel}</label>
          <textarea ref={textarea} id="ask-post-draft" value={draft} maxLength={560} rows={4} placeholder={kind === "question" ? copy.questionPlaceholder : copy.wantPlaceholder} onChange={e => setDraft(e.target.value)} aria-describedby="ask-post-count ask-post-privacy"/>
          <div className="ask-post-meta"><span><MapPin size={15} aria-hidden="true"/>{city.name}</span><span id="ask-post-count">{length}/280</span></div>
          <p id="ask-post-privacy" className="ask-post-privacy">{copy.publicNote}</p>
          {user ? <button type="button" className="ask-post-primary" disabled={!valid} onClick={() => {setFailure(false);setReview({query:trimmed,kind,city:city.name,language:locale,authorName});}}>{copy.review}<ArrowRight size={18} aria-hidden="true"/></button> : <Link className="ask-post-primary" to="/auth?mode=login&role=participant&next=%2Fdemand%3Fask%3D1">{copy.signIn}<ArrowRight size={18} aria-hidden="true"/></Link>}
          <Link to="/discover" className="ask-post-find">{copy.find}<ArrowRight size={16} aria-hidden="true"/></Link>
        </>}
      </section>
      <section className="ask-post-contributions" aria-label={copy.contribute}><h2>{copy.contribute}</h2>{[{title:copy.moment,desc:copy.momentDesc,to:"/create?launch=moment",Icon:CalendarDays},{title:copy.content,desc:copy.contentDesc,to:"/create?launch=content",Icon:Film},{title:copy.other,desc:copy.otherDesc,to:"/create?launch=choose",Icon:Plus}].map(({title,desc,to,Icon}) => <Link className="ask-post-contribution" key={to} to={to}><span className="ask-post-icon"><Icon size={21} aria-hidden="true"/></span><span><strong>{title}</strong><small>{desc}</small></span><ArrowRight size={17} aria-hidden="true"/></Link>)}</section>
    </div>
    <section className="ask-post-local"><h2>{copy.local}</h2><p>{copy.localDesc}</p><FindOrAskDemandRail city={city.name} showEmpty /></section>
  </div></main>;
}
