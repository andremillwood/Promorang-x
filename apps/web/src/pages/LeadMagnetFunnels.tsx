import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, Check, ChevronLeft, Clock3, Circle } from "lucide-react";
import SEO from "@/components/SEO";
import { API_BASE_URL } from "@/lib/api";
import { rememberMarketingIntent, captureGrowthAttribution, getAnonymousId, trackGrowthEvent } from "@/lib/marketing-attribution";
import { BRAND_LANDING_PATH, rememberBrandEntry, writeSponsorBrief } from "@/lib/commercial-intent";
import {
  buildMerchantDemandOpening,
  merchantDemandRoute,
  persistMerchantDemand,
  type MerchantDemandOpening,
} from "@/lib/merchant-demand";
import "./LeadMagnetFunnels.css";
import { diagnosticCopy, localizedPlan, localizedDemandBoard, diagnosticToolPreview } from "@/i18n/diagnostic-copy";
import scenePhoto from "@/assets/moment-art-workshop.jpg";
import momentPhoto from "@/assets/moment-art-workshop.jpg";
import demandPhoto from "@/assets/placeholders/shopping-09.webp";
import creatorPhoto from "@/assets/placeholders/creator-02.webp";
import sponsorPhoto from "@/assets/placeholders/creator-06.webp";
const photos = {scene: scenePhoto, moment: momentPhoto, demand: demandPhoto, creator: creatorPhoto, sponsor: sponsorPhoto};

type FunnelKey = "scene" | "moment" | "demand" | "creator" | "sponsor";
type AnswerMap = Record<string, string>;

type FunnelResult = {
  score: number;
  name: string;
  insight: string;
  moves: string[];
  route: string;
  cta: string;
  demand?: MerchantDemandOpening;
};

type Funnel = {
  key: FunnelKey;
  questions: { id: string; options: string[] }[];
  result: (answers: AnswerMap) => FunnelResult;
};

const funnels: Record<FunnelKey, Funnel> = {
  scene: {
    key: "scene",
    questions: [
      { id: "energy", options: ["New energy and surprise", "Real conversation", "Creative inspiration", "A sense of belonging"] },
      { id: "room", options: ["A lively crowd", "A small, curated table", "A workshop or studio", "A familiar neighbourhood spot"] },
      { id: "reward", options: ["Meeting the right people", "Access I would not find alone", "A memory worth keeping", "A useful offer or reward"] },
      { id: "timing", options: ["After work", "Friday night", "Weekend daytime", "Sunday reset"] },
    ],
    result: (a) => ({ score: 78 + Object.keys(a).length * 3, name: a.room?.includes("small") ? "The Curated Table" : a.room?.includes("studio") ? "The Creative Current" : a.room?.includes("neighbourhood") ? "The Local Ritual" : "The Live Current", insight: `You do not need more things to do. You need ${a.energy?.toLowerCase() || "the right energy"} in a room that feels easy to enter.`, moves: ["Follow one Scene that matches your pace", "Choose a Moment with a clear host and promise", "Bring one person—or arrive through the guest list"], route: "/discover", cta: "See Moments for me" }),
  },
  moment: {
    key: "moment",
    questions: [
      { id: "promise", options: ["In one sentence", "After a little explanation", "It depends who asks", "We are still finding it"] },
      { id: "people", options: ["A proven returning community", "A warm list or group", "Several partner audiences", "Mostly cold reach"] },
      { id: "place", options: ["Confirmed and audience-friendly", "Likely, with details pending", "Several options", "Still open"] },
      { id: "return", options: ["A clear next invitation", "A community follow-up", "A recap and thank-you", "Nothing planned yet"] },
    ],
    result: (a) => ({ score: 61 + Object.values(a).filter(v => /one sentence|proven|confirmed|clear next/.test(v)).length * 9, name: "Your Moment Readiness", insight: "The idea has energy. Its biggest opportunity is making the social payoff obvious enough that the right person can decide in seconds.", moves: ["Rewrite the promise as one human outcome", "Name the first 25 people, not the total audience", "Design the return invitation before launch"], route: "/propose?from=moment", cta: "Turn this into an activation" }),
  },
  demand: {
    key: "demand",
    questions: [
      { id: "business", options: ["Food or drink", "Retail or beauty", "Studio or service", "Venue or experience"] },
      { id: "gap", options: ["Weekday daytime", "After work", "Late evening", "Weekend off-peak"] },
      { id: "strength", options: ["The atmosphere", "A signature product", "The people and service", "The location or space"] },
      { id: "goal", options: ["More first visits", "Higher basket value", "Repeat visits", "Creator content and awareness"] },
    ],
    result: (a) => {
      const demand = buildMerchantDemandOpening(a);
      return {
        score: demand.score,
        name: demand.name,
        insight: demand.insight,
        moves: demand.moves,
        route: merchantDemandRoute(a),
        cta: demand.cta,
        demand,
      };
    },
  },
  creator: {
    key: "creator",
    questions: [
      { id: "trust", options: ["Places I visit", "Products I choose", "Ideas or skills I teach", "Events and communities I join"] },
      { id: "response", options: ["People visit or buy", "People ask for details", "People save and share", "I have not tracked it"] },
      { id: "format", options: ["Short video", "Stories and live updates", "Long-form guides", "In-person hosting"] },
      { id: "value", options: ["I drive turnout", "I drive visits or sales", "I create valuable content", "I grow trusted communities"] },
    ],
    result: (a) => ({ score: a.response?.includes("visit") ? 91 : a.response?.includes("details") ? 84 : 76, name: "Your Movement Advantage", insight: `Your strongest commercial story is not “I post.” It is “I help people ${a.value?.replace("I ", "").toLowerCase() || "take meaningful action"} through ${a.format?.toLowerCase() || "trusted content"}."`, moves: ["Choose one behaviour to prove", "Build a brief around your native format", "Capture the join, visit or unlock—not just views"], route: "/for-creators", cta: "Find a creator mission" }),
  },
  sponsor: {
    key: "sponsor",
    questions: [
      { id: "human", options: ["They discover something new", "They feel they belong", "They gain useful access", "They create or contribute"] },
      { id: "action", options: ["Qualified attendance", "Visits or redemptions", "Creator output", "Repeat participation"] },
      { id: "role", options: ["Enable the experience", "Put the product in the room", "Open access", "Commission the story"] },
      { id: "proof", options: ["What people actually did", "Which creators moved action", "What commercial value returned", "Why people came back"] },
    ],
    result: (a) => ({ score: 86, name: "Your Activation Direction", insight: `Position the brand as the one that helps people ${a.human?.toLowerCase() || "participate"}. Let the experience, product and story lead; let ${a.proof?.toLowerCase() || "verified action"} justify the investment.`, moves: ["Write the human promise before the media line", `Design for ${a.action?.toLowerCase() || "one qualified action"}`, "Fund a small, measurable Moment before scaling"], route: BRAND_LANDING_PATH, cta: "Continue as a brand" }),
  },
};

const funnelLinks = Object.values(funnels);

export default function LeadMagnetFunnels() {
  const { funnel = "scene" } = useParams();
  const config = Object.prototype.hasOwnProperty.call(funnels,funnel) ? funnels[funnel as FunnelKey] : funnels.scene;
  return <Diagnostic key={config.key} config={config}/>;
}

function Diagnostic({config}: {config: Funnel}) {
  const { t: webT, locale } = useWebI18n();
  const copy = diagnosticCopy[locale] || diagnosticCopy.en;
  const intro = copy.funnels[config.key];
  const toolCopy = diagnosticToolPreview[locale] || diagnosticToolPreview.en;
  const preview = toolCopy.tools[config.key];
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AnswerMap>({});
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent, setConsent] = useState(false);
  const [saved, setSaved] = useState(false);
  const [captureError, setCaptureError] = useState("");
  const [saving, setSaving] = useState(false);
  const [complete, setComplete] = useState(false);
  const result = useMemo(() => config.result(answers), [answers, config]);
  const question = config.questions[step];
  const indices=config.questions.map(q=>q.options.indexOf(answers[q.id]));
  const plan=localizedPlan(locale, config.key, indices);
  const selected = answers[question.id];

  useEffect(() => {
    if (config.key !== "sponsor") return;
    rememberMarketingIntent("sponsor_diagnostic", "/free/sponsor", "brand");
    rememberBrandEntry();
  }, [config.key]);

  useEffect(() => {
    if (config.key !== "sponsor" || !complete) return;
    writeSponsorBrief({
      human: answers.human,
      action: answers.action,
      role: answers.role,
      proof: answers.proof,
      insight: plan.insight,
      name: plan.title,
    });
  }, [answers, complete, config.key, plan.insight, plan.title]);

  useEffect(() => {
    if (complete && config.key === "demand") persistMerchantDemand(answers);
  }, [complete, config.key, answers]);

  const begin = () => {
    if (config.key === "sponsor") {
      rememberMarketingIntent("sponsor_diagnostic_start", "/free/sponsor", "brand");
      rememberBrandEntry();
    }
    setStarted(true);
  };
  const select = (value: string) => { if (!started) begin(); setAnswers(prev => ({ ...prev, [question.id]: value })); };
  const advance = () => {
    if (!selected) return;
    if (step < config.questions.length - 1) setStep(step + 1);
    else setComplete(true);
    requestAnimationFrame(() => document.getElementById("diagnostic")?.focus());
  };
  const previous = () => {
    if (!complete) setStep(s => Math.max(0,s-1)); setComplete(false); setSaved(false);
    requestAnimationFrame(() => document.getElementById("diagnostic")?.focus());
  };
  const capture = async (event: FormEvent) => {
    event.preventDefault();
    if (saving || saved) return;
    const website = new FormData(event.currentTarget as HTMLFormElement).get("website") || "";
    setSaving(true); setCaptureError("");
    try {
      const attribution = captureGrowthAttribution();
      const touch = attribution?.lastTouch;
      const campaignAttribution = touch ? Object.fromEntries(["utm_source","utm_medium","utm_campaign","utm_content","utm_term","referral_code","promopush_campaign_id","promopush_channel_id","promopush_tracking_code"].flatMap(key => {
        const value=touch[key as keyof typeof touch];
        return typeof value==="string" && /^[a-zA-Z0-9._~:-]{1,160}$/.test(value)?[[key,value]]:[];
      })) : {};
      const response = await fetch(`${API_BASE_URL}/leads/capture`, { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({
        email, fullName, organizationName, phone, funnelKey:config.key, answers, result:{...result,name:plan.title,insight:plan.insight,moves:plan.moves},
        marketingConsent:consent, consentText:copy.marketingConsent,
        attribution:campaignAttribution, anonymousId:getAnonymousId(), landingPath:`/free/${config.key}`, referrerUrl:null, website,
      }) });
      const payload = await response.json(); if (!response.ok || payload.data?.saved !== true || !payload.data?.leadId) throw new Error(payload.error || copy.saveError);
      try {localStorage.setItem(`promorang_lead_${config.key}`, JSON.stringify({ leadId:payload.data?.leadId,capturedAt:new Date().toISOString() }));} catch {}
      setSaved(true);
      void trackGrowthEvent({eventName:"lead_magnet_captured",journey:config.key==="scene"?"participant":"commercial",stage:"captured",entityType:"crm_lead",entityId:payload.data?.leadId,properties:{funnelKey:config.key,qualification:payload.data?.qualification},idempotencyKey:`lead:${payload.data?.leadId}:${config.key}`}).catch(()=>{});
    } catch (error) { setCaptureError((error as Error).message); }
    finally { setSaving(false); }
  };

  return (
    <main className={`lm-page lm-${config.key}${complete?" lm-complete":""}`}>
      <SEO title={intro.title} description={intro.description} />
      <div className="lm-shell lm-layout">
        <header className="lm-hero">
          <div className="lm-hero-copy">
            <p className="lm-kicker">{intro.audience}</p>
            <h1>{intro.title}</h1>
            <p className="lm-promise">{intro.description}</p>
            <p className="lm-meta"><Clock3 size={16} aria-hidden="true"/> {copy.four} · {copy.account}</p>
          </div>
          <figure className="lm-preview">
            <img src={photos[config.key]} alt="" width={1024} height={683}/>
            <figcaption><span>{toolCopy.preview}</span><strong>{preview.title}</strong><p>{preview.description}</p></figcaption>
          </figure>
        </header>
        <section id="diagnostic" className="lm-diagnostic" tabIndex={-1} aria-label={copy.exercise}>
          {!complete ? (
            <div className="lm-question-card">
              <div className="lm-progress" role="progressbar" aria-valuemin={0} aria-valuemax={config.questions.length} aria-valuenow={step} aria-label={copy.exercise}>
                {config.questions.map((q,i)=><span key={q.id} data-state={i<step?"done":i===step?"current":"next"}/>)}
              </div>
              <p className="lm-section-label">{webT("findOrAsk.questionLabel")} {step + 1} {webT("web.of")} {config.questions.length}</p>
              <h2>{intro.questions[step][0]}</h2>
              <p className="lm-note">{intro.questions[step][1]}</p>
              <div className="lm-options" role="group" aria-label={intro.questions[step][0]}>
                {question.options.map((option, i) => <button type="button" key={option} onClick={() => select(option)} aria-pressed={selected===option}><span>{intro.questions[step][2][i]}</span>{selected===option ? <Check size={20} aria-hidden="true"/> : <Circle size={18} aria-hidden="true"/>}</button>)}
              </div>
              <div className="lm-step-actions">
                {step > 0 && <button type="button" className="lm-back" onClick={previous}><ChevronLeft size={18} aria-hidden="true"/>{copy.previous}</button>}
                <button type="button" className="lm-primary" disabled={!selected} onClick={advance}>{step===config.questions.length-1?copy.result:copy.next}<ArrowRight size={19} aria-hidden="true"/></button>
              </div>
              <p className="lm-truth">{copy.truth}</p>
            </div>
          ) : (
            <div className="lm-result">
              <p className="lm-section-label">{copy.result}</p>
              <h2>{plan.title}</h2><p>{plan.insight}</p>
              <div className="lm-answer-summary"><p>{toolCopy.resultBased}</p><ul>{config.questions.map((q,i)=><li key={q.id}>{intro.questions[i][2][q.options.indexOf(answers[q.id])]}</li>)}</ul></div>
              <p className="lm-truth">{copy.truth}</p>
              {result.demand && <section className="lm-demand-board" aria-label={copy.hypothesis}>
                <h3>{copy.hypothesis}</h3>
                <dl>{localizedDemandBoard(locale,indices).map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
                <p className="lm-note">{copy.exampleNote}</p>
              </section>}
              <div className="lm-moves"><h3>{copy.moves}</h3><ol>{plan.moves.map(move=><li key={move}>{move}</li>)}</ol></div>
              <Link className="lm-primary lm-result-cta" to={result.route} onClick={() => {if (config.key==="sponsor") {rememberMarketingIntent("develop_campaign_brief",result.route,"brand");rememberBrandEntry();}}}>{intro.cta}<ArrowRight size={19} aria-hidden="true"/></Link>
              <button className="lm-back" onClick={previous}><ChevronLeft size={18} aria-hidden="true"/>{copy.previous}</button>
              <details className="lm-save-details">
                <summary>{copy.keep}</summary>
                <form className="lm-capture" onSubmit={capture}>
                  <p>{copy.saveDisclosure} <Link to="/privacy">{copy.privacy}</Link></p>
                  <label><span>{webT("funnel.name")} ({webT("commercial.optional.206")})</span><input autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)}/></label>
                  <label><span>{webT("web.organization")} ({webT("commercial.optional.206")})</span><input autoComplete="organization" value={organizationName} onChange={e=>setOrganizationName(e.target.value)}/></label>
                  <label><span>{webT("funnel.email")}</span><input autoComplete="email" type="email" required value={email} onChange={e=>{setEmail(e.target.value);setSaved(false);}}/></label>
                  <label><span>{webT("promoPushCareersPage.labelPhone")} ({webT("commercial.optional.206")})</span><input autoComplete="tel" type="tel" value={phone} onChange={e=>setPhone(e.target.value)}/></label>
                  <label className="lm-consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>{copy.marketingConsent}</span></label>
                  <input className="lm-honeypot" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website"/>
                  <button type="submit" className="lm-primary" disabled={saving||saved}>{saving?webT("funnel.saving"):copy.save}</button>
                  {saved&&<p role="status">{copy.saved}</p>}{captureError&&<p role="alert">{captureError}</p>}
                </form>
              </details>
            </div>
          )}
        </section>
      </div>
      <nav className="lm-shell lm-more" aria-label={copy.more}><h2>{copy.more}</h2><ul>{funnelLinks.filter(f=>f.key!==config.key).map(f=><li key={f.key}><Link to={`/free/${f.key}`}>{copy.funnels[f.key].title}<ArrowRight size={18} aria-hidden="true"/></Link></li>)}</ul></nav>
    </main>
  );
}
