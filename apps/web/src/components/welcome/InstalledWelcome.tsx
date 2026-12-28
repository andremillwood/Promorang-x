import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { isStandalone } from "@/lib/pwa-install";
import hero from "@/assets/public-home-nightlife-hero.jpg";
import community from "@/assets/moments/jazz-night.jpg";
import launchArtwork from "@/assets/promorang-installed-launch.jpg";
import "./installed-welcome.css";

const WELCOME_SEEN_KEY = "promorang.installed-welcome.seen.v1";
const launchPath = "/today?source=pwa";

export function isInstalledLaunch(path: string, search: string, hash = "") {
  try {
    return path === "/today" && search === "?source=pwa" && !hash && isStandalone();
  } catch {
    return false;
  }
}

// Exact installed launch destination, not a general sign-in or role/deep-link flow.
export function isInstalledAuthLaunch(path: string, search: string, hash = "") {
  try {
    if (path !== "/auth" || hash || !isStandalone()) return false;
    const params = new URLSearchParams(search);
    return params.get("mode") === "login" && params.get("next") === launchPath
      && [...params.keys()].every(key => key === "mode" || key === "next")
      && params.getAll("mode").length === 1 && params.getAll("next").length === 1;
  } catch {
    return false;
  }
}

// A standalone WebView can restore the exact /auth URL without React Router's
// in-memory redirect state. Accept absent state, but never a conflicting origin.
export function hasInstalledWelcomeEntry(nextPath: string, fromPath: string, search: string, hash = "") {
  if (nextPath !== launchPath || (fromPath && fromPath !== launchPath) || !isInstalledAuthLaunch("/auth", search, hash)) return false;
  // A session marker complements the persistent marker if a storage write fails.
  // If neither store is readable, skip instead of potentially trapping the user in intro.
  let readable = false;
  for (const name of ["localStorage","sessionStorage"] as const) {
    try {
      const seen = window[name].getItem(WELCOME_SEEN_KEY);
      readable = true;
      if (seen === "1") return false;
    } catch { /* Try the other storage facility. */ }
  }
  return readable;
}

export function markInstalledWelcomeSeen() {
  for (const name of ["localStorage","sessionStorage"] as const) {
    try { window[name].setItem(WELCOME_SEEN_KEY, "1"); } catch { /* Dismissal still works in memory. */ }
  }
}

export function isWelcomeReplayRoute(path: string, search: string, hash = "") {
  return path === "/help" && search === "?intro=1" && !hash;
}

export function InstalledLaunchScreen() {
  const { t } = useI18n();
  const [failed, setFailed] = useState(false);
  return <div className="installed-launch-screen" role="status" aria-live="polite">
    {!failed && <img className="installed-launch-artwork" src={launchArtwork} alt="" width={864} height={1536} onError={() => setFailed(true)} />}
    {failed && <img className="installed-launch-fallback" src="/pwa-192-v2.png" alt="" width={104} height={104} />}
    <div className="installed-launch-progress">
      <svg className="installed-launch-return" viewBox="0 0 160 160" fill="none" focusable="false" aria-hidden="true">
        <path d="M80 8a72 72 0 1 1-65 41" stroke="currentColor" strokeWidth="8" strokeLinecap="round" pathLength="1" />
      </svg>
      <span>{t("installedWelcome.loading")}</span>
    </div>
  </div>;
}

const slides = [
  { section:"installedWelcome.discoverKicker", titleKey:"installedWelcome.discoverTitle", copy:"installedWelcome.discoverCopy", image:hero, className:"welcome-moments" },
  { section:"installedWelcome.participateKicker", titleKey:"installedWelcome.participateTitle", copy:"installedWelcome.participateCopy", image:community, className:"welcome-people" },
  { section:"installedWelcome.cardKicker", titleKey:"installedWelcome.cardTitle", copy:"installedWelcome.cardCopy", image:"/promocard-foil.webp", className:"welcome-card" },
] as const;

type WelcomeAction = { onChoose: (mode: "login" | "signup") => void; onClose?: never } | { onChoose?: never; onClose: () => void };

export function InstalledWelcome({ onChoose, onClose }: WelcomeAction) {
  const { t, formatNumber } = useI18n();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const gesture = useRef<{x:number;y:number}|null>(null);
  const slide = slides[step];
  const last = step === slides.length - 1;
  const move = (next: number) => {
    if(next<0 || next>=slides.length || next===step) return;
    setStep(next);
    // Keep focus on the new title after moving, without any timed overlay.
    window.requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  return (
    <main className="installed-welcome">
      <div className={`welcome-art ${slide.className}`} aria-hidden="true"
        onTouchStart={event=>{gesture.current=event.touches.length===1?{x:event.touches[0].clientX,y:event.touches[0].clientY}:null}}
        onTouchCancel={()=>{gesture.current=null}}
        onTouchEnd={event=>{
          const start=gesture.current;gesture.current=null;
          if(!start || event.changedTouches.length!==1) return;
          const {clientX,clientY}=event.changedTouches[0];
          const dx=clientX-start.x,dy=clientY-start.y;
          if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.4) move(step+(dx<0?1:-1));
        }}>
        <img key={step} className="welcome-image welcome-image-transition" src={slide.image} alt="" />
        <div className="welcome-art-caption">
          <img src="/pwa-192-v2.png" alt="" width={52} height={52} />
          <span>PROMORANG</span>
        </div>
      </div>
      <div className="welcome-editorial">
        <div className="welcome-toolbar">
          <div className="welcome-progress" aria-hidden="true">{slides.map((_, i) => <span key={i} data-active={i <= step} />)}</div>
          <button className="welcome-subtle" type="button" onClick={() => onClose ? onClose() : onChoose("login")}>{t(onClose ? "installedWelcome.close" : "installedWelcome.skip")}</button>
        </div>
        <p className="welcome-step" aria-live="polite">{t("installedWelcome.step", { current: formatNumber(step + 1), total: formatNumber(slides.length) })}</p>
        <div className="welcome-story">
          <p className="welcome-eyebrow">{t(slide.section)}</p>
          <h1 ref={heading} tabIndex={-1}>{t(slide.titleKey)}</h1>
          <p className="welcome-copy">{t(slide.copy)}</p>
        </div>
        <div className="welcome-actions">
          <div className="welcome-move">
            {step > 0 && <button type="button" className="welcome-back" onClick={() => move(step - 1)} aria-label={t("common.back")}><ArrowLeft aria-hidden="true" /></button>}
            <button type="button" className="welcome-primary" onClick={() => last ? (onClose ? onClose() : onChoose("signup")) : move(step + 1)}>
              {last ? t(onClose ? "installedWelcome.done" : "auth.create") : t("installedWelcome.next")}<ArrowRight aria-hidden="true" />
            </button>
          </div>
          {!onClose && <div className="welcome-choices">
            <button type="button" onClick={() => onChoose("login")}>{t("auth.signIn")}</button>
            {!last && <button type="button" onClick={() => onChoose("signup")}>{t("auth.signUp")}</button>}
            <Link to="/discover" onClick={markInstalledWelcomeSeen}>{t("installedWelcome.explore")}</Link>
          </div>}
        </div>
      </div>
    </main>
  );
}
