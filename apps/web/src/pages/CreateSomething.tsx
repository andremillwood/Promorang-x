import { trackGrowthEvent } from "@/lib/marketing-attribution";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, ChevronRight, Film, MessageCircle, Package, Radio, Rocket, Ticket } from "lucide-react";
import { CREATE_INTENTS, resolveCreateIntent } from "@promorang/shared";
import { useExperienceActions } from "@/hooks/usePeopleExperience";
import { useExperiencePath } from "@/hooks/useExperiencePath";
import { ExperienceShell } from "@/components/people/ExperienceShell";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useI18n } from "@/i18n/I18nContext";
import { localizedCreateIntent } from "@/i18n/localize";
import { createLaunchpadCopy } from "@/i18n/create-launchpad-copy";
import "./CreateSomething.css";

const launchTypes = [
  { id: "content", icon: Film, desc: "contentDesc", ready: "contentReady", href: "/content-drops?tab=create", roles: ["brand", "merchant", "agency", "host", "admin"] },
  { id: "moment", icon: CalendarDays, desc: "momentDesc", ready: "momentReady", href: "/create/moment?intent=attend", roles: null },
  { id: "product", icon: Package, desc: "productDesc", ready: "productReady", href: "/dashboard/products/add", roles: ["merchant"] },
  { id: "deal", icon: Ticket, desc: "dealDesc", ready: "dealReady", href: "/offers", roles: ["brand", "merchant", "host", "creator", "admin"] },
] as const;

export default function CreateSomething() {
  const { t, locale } = useI18n();
  const copy = createLaunchpadCopy[locale] || createLaunchpadCopy.en;
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { ask } = useExperienceActions();
  const to = useExperiencePath();
  const { toast } = useToast();
  const { user, activeRole } = useAuth();
  const selected = resolveCreateIntent(params.get("intent"));
  const [question, setQuestion] = useState("");
  const [saved, setSaved] = useState<{ id: string; question: string } | null>(null);
  const receipt = useRef<HTMLHeadingElement>(null);
  const launch = params.get("launch");
  const launchType = launchTypes.find((item) => item.id === launch);
  const chooseLaunch = launch === "choose";
  const inLaunch = chooseLaunch || !!launchType;
  const canOpenEditor = !!user && !!launchType && (!launchType.roles || (launchType.roles as readonly string[]).includes(activeRole || ""));

  useEffect(() => {
    if (saved) receipt.current?.focus();
  }, [saved]);

  const createHref = (next: { intent?: string; launch?: string } = {}) => {
    const query = new URLSearchParams();
    for (const key of ["hub", "scene_slug"]) {
      const value = params.get(key);
      if (value) query.set(key, value);
    }
    if (next.intent) query.set("intent", next.intent);
    if (next.launch) query.set("launch", next.launch);
    const search = query.toString();
    return to(`/create${search ? `?${search}` : ""}`);
  };

  const submitAsk = async () => {
    if (!user || !question.trim() || ask.isPending) return;
    try {
      const result = await ask.mutateAsync({
        question,
        sceneId: params.get("hub") || undefined,
        category: "community",
        kind: params.get("hub") ? "demand" : undefined,
      });
      if (!result?.id) {
        toast({ title: t("create.askFailed"), description: copy.askNotSaved, variant: "destructive" });
        return;
      }
      if (params.get("hub")) void trackGrowthEvent({ eventName: "cta_clicked", journey: "participant", stage: "outcome", entityType: "scene", entityId: params.get("hub")!, properties: { action: "scene_contribution_completed", kind: "want", contributionId: result.id } });
      if (params.get("scene_slug")) setSaved({ id: result.id, question: question.trim() });
      else {
        toast({ title: t("create.asked"), description: t("create.askedCopy") });
        navigate(to("/happened"));
      }
    } catch (error) {
      toast({ title: t("create.askFailed"), description: (error as Error).message, variant: "destructive" });
    }
  };

  const row = (href: string, Icon: typeof Rocket, label: string, description: string, featured = false) => (
    <Link key={href} to={href} className={`launchpad-row${featured ? " launchpad-feature" : ""}`}>
      <Icon aria-hidden="true" size={24} strokeWidth={1.8} />
      <span className="launchpad-row-text"><strong>{label}</strong><span>{description}</span></span>
      <ChevronRight aria-hidden="true" size={20} strokeWidth={1.8} />
    </Link>
  );
  const planLink = user ? (
    <div className="launchpad-plan">
      <h2>{copy.plan}</h2>
      <p>{copy.planDesc}</p>
      <Link to="/create/campaign" className="launchpad-outline">{copy.plan}<ArrowRight aria-hidden="true" size={18}/></Link>
    </div>
  ) : null;

  return (
    <ExperienceShell title={launchType ? copy[launchType.id] : chooseLaunch ? copy.launchTitle : copy.create}
      description={launchType ? copy[launchType.desc] : chooseLaunch ? copy.launchSubtitle : copy.intro}
      className="create-launchpad">
      {inLaunch ? (
        <>
          <Link to={createHref(launchType ? { launch: "choose" } : {})} className="launchpad-back">
            <ArrowLeft aria-hidden="true" size={20}/>{launchType ? copy.backLaunch : copy.backCreate}
          </Link>
          {launchType ? (
            <>
              <section className="launchpad-readiness">
                {canOpenEditor ? (
                  <>
                    <h2>{copy.readiness}</h2>
                    <p>{copy[launchType.ready]}</p>
                    <p>{copy.readinessIntro}</p>
                    <Link className="launchpad-primary" to={to(launchType.href)}>{copy.next}<ArrowRight aria-hidden="true" size={20}/></Link>
                  </>
                ) : (
                  <div className="launchpad-unavailable">
                    <p>{user ? copy.access : copy.signIn}</p>
                    {user && launchType.id === "content" ? <Link className="launchpad-outline" to="/content-drops">{copy.browseContent}<ArrowRight aria-hidden="true" size={18}/></Link>
                    : user ? <Link className="launchpad-outline" to="/business/start">{copy.business}<ArrowRight aria-hidden="true" size={18}/></Link> : null}
                  </div>
                )}
              </section>
              {canOpenEditor ? planLink : null}
            </>
          ) : (
            <>
              <section className="launchpad-types" aria-label={copy.choose}>
                {launchTypes.map((item) => (
                  <Link className="launchpad-type" key={item.id} to={createHref({ launch: item.id })}>
                    <item.icon aria-hidden="true" size={28} strokeWidth={1.8}/>
                    <strong>{copy[item.id]}</strong><span>{copy[item.desc]}</span>
                    <ChevronRight aria-hidden="true" size={18} className="launchpad-type-chevron"/>
                  </Link>
                ))}
              </section>
              <section className="launchpad-lifecycle">
                <h2>{copy.lifecycle}</h2>
                <ol>{[copy.stage1, copy.stage2, copy.stage3, copy.stage4].map((step) => <li key={step}>{step}</li>)}</ol>
                <p>{copy.lifecycleDesc}</p>
              </section>
              {planLink}
            </>
          )}
        </>
      ) : (
        <>
          {saved ? (
            <section className="launchpad-readiness">
              <h2 ref={receipt} tabIndex={-1} role="status">{t("launch.wantSaved")}</h2>
              <p className="break-words">{saved.question}</p>
              <Link to={`/scenes/${encodeURIComponent(params.get("scene_slug")!)}?want=${encodeURIComponent(saved.id)}#want-${encodeURIComponent(saved.id)}`} className="launchpad-primary">{t("launch.viewWant")}</Link>
            </section>
          ) : selected.intent === "answer" ? (
            <section className="launchpad-readiness">
              <h2>{t("create.askTitle")}</h2>
              <textarea aria-label={t("create.askTitle")} value={question}
                onChange={(event) => setQuestion(event.target.value)} rows={4} placeholder={t("create.askPh")} className="launchpad-input"/>
              <button type="button" disabled={!user || !question.trim() || ask.isPending} onClick={submitAsk}
                className="launchpad-primary">{t("create.askThem")}</button>
            </section>
          ) : null}
          <div className="launchpad-entry">
            {row(createHref({ launch: "choose" }), Rocket, copy.launch, copy.launchIntro, true)}
            {row(createHref({ intent: "answer" }), MessageCircle, copy.ask, copy.askDesc)}
            {row("/demand", Radio, copy.demand, copy.demandDesc)}
          </div>
          <details className="launchpad-other"><summary>{copy.other}</summary>
            <div>
              {CREATE_INTENTS.filter((item) => item.intent !== "answer").map((item) => {
                const [path, qs] = item.href.split("?");
                const dest = ["/give", "/people", "/create", "/earn", "/happened", "/card", "/start"].some(
                  (prefix) => path === prefix || path.startsWith(`${prefix}/`),
                ) ? to(item.href) : qs ? `${path}?${qs}` : path;
                return row(dest, ArrowRight, localizedCreateIntent(item.intent, t).label, localizedCreateIntent(item.intent, t).prompt);
              })}
            </div>
          </details>
        </>
      )}
    </ExperienceShell>
  );
}
