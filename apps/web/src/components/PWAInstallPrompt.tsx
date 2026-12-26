import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, X, Share, PlusSquare } from "lucide-react";
import { triggerHaptic } from "@/lib/nativeWebApis";
import logo from "@/assets/promorang-logo-full.png";
import { useI18n } from "@/i18n/I18nContext";
import { useLocation } from "react-router-dom";
import { clearInstallPrompt, getInstallPrompt, isStandalone, subscribeInstallPrompt } from "@/lib/pwa-install";

const PWA_DISMISSAL_KEY = "promorang:pwa_prompt_dismissed:mobile-home-v2";

export function PWAInstallPrompt() {
  const { t } = useI18n();
  const webT = t;
  const location = useLocation();
  // Install is a secondary, in-flow action on browsing entry surfaces only.
  // The module-level pending event remains available while visiting other pages.
  const eligibleRoute = ["/", "/discover", "/today", "/home"].includes(location.pathname.replace(/\/+$/, "") || "/");
  const deferredPrompt = useSyncExternalStore(subscribeInstallPrompt, getInstallPrompt, () => null);
  const [showIOSPrompt, setShowIOSPrompt] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia !== "function" || isStandalone()) return;
    if (!window.matchMedia("(max-width: 900px), (pointer: coarse)").matches) return;
    try {
      const lastDismissed = Number(localStorage.getItem(PWA_DISMISSAL_KEY));
      if (lastDismissed && Date.now() - lastDismissed < 7 * 24 * 60 * 60 * 1000) return;
    } catch { /* Storage restrictions must not prevent installation. */ }
    const userAgent = navigator.userAgent.toLowerCase();
    const isIOS = /iphone|ipad|ipod/.test(userAgent) ||
      (userAgent.includes("macintosh") && navigator.maxTouchPoints > 1);
    const timer = window.setTimeout(() => {
      setShowIOSPrompt(isIOS);
      setDismissed(false);
    }, 2500);
    const installed = () => { clearTimeout(timer); setDismissed(true); setShowIOSPrompt(false); };
    const mode = window.matchMedia("(display-mode: standalone)");
    const changed = () => { if (isStandalone()) installed(); };
    window.addEventListener("appinstalled", installed);
    mode.addEventListener("change", changed);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("appinstalled", installed);
      mode.removeEventListener("change", changed);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt || installing) return;
    triggerHaptic("medium");
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      handleDismiss();
    } catch {
      // A consumed or unsupported browser prompt cannot be used again.
      setDismissed(true);
    } finally {
      clearInstallPrompt();
      setInstalling(false);
    }
  };

  const handleDismiss = () => {
    triggerHaptic("light");
    setDismissed(true);
    setShowIOSPrompt(false);
    try { localStorage.setItem(PWA_DISMISSAL_KEY, String(Date.now())); } catch { /* Session dismissal still applies. */ }
  };

  if (!eligibleRoute || dismissed || (!deferredPrompt && !showIOSPrompt)) return null;

  return (
    <aside aria-label={t("pwa.installTitle")} className="mx-4 my-6 max-w-xl min-w-0 rounded-lg border border-primary/30 bg-[#0e0e11] p-4 text-white sm:mx-auto" data-pwa-in-flow="true">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-primary to-amber-500 p-1.5 flex items-center justify-center shrink-0 shadow-md">
            <img src={logo} alt="Promorang" className="h-full w-full object-contain" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h4 className="text-base font-semibold leading-tight text-white">{t("pwa.installTitle")}</h4>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-white/80">
              {t("pwa.installSub")}
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-label={t("pwa.dismiss")}
          onClick={handleDismiss}
          className="grid min-h-11 min-w-11 place-items-center shrink-0 rounded-full p-1 text-white/75 hover:bg-white/10 hover:text-white transition"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
        {showIOSPrompt ? (
          <p className="flex flex-wrap items-center gap-1.5 text-sm leading-relaxed text-white/90">
            <span>{webT("web.tap")}</span>
            <Share className="h-3.5 w-3.5 text-primary inline" />
            <span>{webT("web.then")}</span>
            <strong className="text-white font-bold">{webT("web.addHome")}</strong>
            <PlusSquare className="h-3.5 w-3.5 text-primary inline" />
          </p>
        ) : (
          <p className="text-sm leading-relaxed text-white/75">{t("pwa.fastLightweight")}</p>
        )}

        {!showIOSPrompt && deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            disabled={installing}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-black text-black shadow-[0_0_15px_rgba(255,106,0,0.4)] transition-all hover:bg-orange-400 active:scale-95"
          >
            <Download className="w-3.5 h-3.5" />
            {t("pwa.installButton")}
          </button>
        )}
      </div>
    </aside>
  );
}

export default PWAInstallPrompt;
