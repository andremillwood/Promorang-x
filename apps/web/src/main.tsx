import { I18nProvider } from "./i18n/I18nContext.tsx";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./styles/participation.css";
import { installMotion } from "./lib/participation-motion";
const disposeMotion = installMotion();
if (import.meta.hot) import.meta.hot.dispose(disposeMotion);
import "./styles/participant-world.css";

import { HelmetProvider } from 'react-helmet-async';

// Let lazy route loading errors reach the React recovery boundary. In
// particular, do not prevent Vite preload rejections or force a page reload:
// either can strand a user, especially while offline or entering data.

if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("/sw.js", { updateViaCache: "none" })
            .then((registration) => {
                registration.onupdatefound = () => {
                    const installingWorker = registration.installing;
                    if (installingWorker) {
                        installingWorker.onstatechange = () => {
                            if (installingWorker.state === "installed" && navigator.serviceWorker.controller) {
                                console.log("New Promorang update ready.");
                            }
                        };
                    }
                };
            })
            .catch((error) => {
                console.warn("PWA Service Worker registration failed:", error);
            });
    });
}

const syncDisplayMode = () => {
    const standalone =
        window.matchMedia("(display-mode: standalone)").matches ||
        (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    document.documentElement.toggleAttribute("data-pwa", standalone);
};

syncDisplayMode();
window.matchMedia("(display-mode: standalone)").addEventListener?.("change", syncDisplayMode);

createRoot(document.getElementById("root")!).render(
    <HelmetProvider>
        <I18nProvider>
            <App />
        </I18nProvider>
    </HelmetProvider>
);
