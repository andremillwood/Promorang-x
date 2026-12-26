import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { isStandalone } from "@/lib/pwa-install";
import hero from "@/assets/public-home-nightlife-hero.jpg";
import community from "@/assets/moments/jazz-night.jpg";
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

// Only the authenticated-route redirect from the exact manifest start URL.
// Direct /auth, explicit commercial/offer intent, or another deep link is unaffected.
export function hasInstalledWelcomeEntry(nextPath: string, fromPath: string, search: string, hash = "") {
  try {
    if (nextPath !== launchPath || fromPath !== launchPath || hash || !isStandalone()) return false;
    const params = new URLSearchParams(search);
    if (params.get("mode") !== "login" || params.get("next") !== launchPath) return false;
    if ([...params.keys()].some(key => key !== "mode" && key !== "next")) return false;
    if (params.getAll("mode").length !== 1 || params.getAll("next").length !== 1) return false;
    return window.localStorage.getItem(WELCOME_SEEN_KEY) !== "1";
  } catch {
    // In restricted storage contexts, don't show an intro that could repeat.
    return false;
  }
}

export function markInstalledWelcomeSeen() {
  try { window.localStorage.setItem(WELCOME_SEEN_KEY, "1"); } catch { /* Dismissal still works in memory. */ }
}

export function InstalledLaunchScreen() {
  const { t } = useI18n();
  return <div className="installed-launch-screen" role="status" aria-live="polite">
    <img src="/pwa-192-v2.png" alt="" aria-hidden="true" width={104} height={104} />
    <span>{t("installedWelcome.loading")}</span>
  </div>;
}

const slides = [
  { section:"installedWelcome.discoverKicker", titleKey:"installedWelcome.discoverTitle", copy:"installedWelcome.discoverCopy", image:hero, className:"welcome-moments" },
  { section:"installedWelcome.participateKicker", titleKey:"installedWelcome.participateTitle", copy:"installedWelcome.participateCopy", image:community, className:"welcome-people" },
  { section:"installedWelcome.cardKicker", titleKey:"installedWelcome.cardTitle", copy:"installedWelcome.cardCopy", image:"/promocard-foil.webp", className:"welcome-card" },
] as const;

export function InstalledWelcome({ onChoose }: { onChoose: (mode: "login" | "signup") => void }) {
  const { t, formatNumber } = useI18n();
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const slide = slides[step];
  const last = step === slides.length - 1;
  const move = (next: number) => {
    setStep(next);
    // Keep focus on the new title after moving, without any timed overlay.
    window.requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  };
  return (
    <main className="installed-welcome">
      <div className={`welcome-art ${slide.className}`} aria-hidden="true">
        <img className="welcome-image" src={slide.image} alt="" />
        <div className="welcome-art-caption">
          <img src="/pwa-192-v2.png" alt="" width={52} height={52} />
          <span>PROMORANG</span>
        </div>
      </div>
      <div className="welcome-editorial">
        <div className="welcome-toolbar">
          <div className="welcome-progress" aria-hidden="true">{slides.map((_, i) => <span key={i} data-active={i <= step} />)}</div>
          <button className="welcome-subtle" type="button" onClick={() => onChoose("login")}>{t("installedWelcome.skip")}</button>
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
            <button type="button" className="welcome-primary" onClick={() => last ? onChoose("signup") : move(step + 1)}>
              {last ? t("auth.create") : t("installedWelcome.next")}<ArrowRight aria-hidden="true" />
            </button>
          </div>
          <div className="welcome-choices">
            <button type="button" onClick={() => onChoose("login")}>{t("auth.signIn")}</button>
            {!last && <button type="button" onClick={() => onChoose("signup")}>{t("auth.signUp")}</button>}
            <Link to="/discover" onClick={markInstalledWelcomeSeen}>{t("installedWelcome.explore")}</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
