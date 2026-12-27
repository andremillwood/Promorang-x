// Isolated, public demonstration. No app providers, auth, router, telemetry,
// fetch clients, persisted state or production Moment IDs belong in this entry.
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, Check, Ticket } from "lucide-react";
import { PromorangMark } from "@/components/promorang/PromorangMark";
import { IllustrativePieceAllocationSummary } from "@/components/participation/ParticipationPresentation";
import { momentDemoCopy, momentDemoLocaleLabels } from "@/i18n/moment-demo-copy";
import { localeFromPath, localizePath } from "@/i18n/locale-routing";
import type { Locale } from "@/i18n/translations";
import art from "@/assets/moment-concert.jpg";
import "./moment-demo.css";

type TicketKind = "complimentary" | "general";
const demoPath = "/moments/demo-experience";
const exampleTotal = 20;
const exampleRemaining = 8;

function initialLocale(): Locale {
  const prefix = localeFromPath(window.location.pathname);
  const query = new URLSearchParams(window.location.search).get("lang");
  return prefix || (query === "pt-BR" || query === "es-419" ? query : "en");
}

/** Theme preference is read only; simulation is never persisted. */
function initialTheme(): "light" | "dark" {
  try {
    const preference = window.localStorage.getItem("theme");
    if (preference === "light" || preference === "dark") return preference;
  } catch { /* Storage is optional. */ }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function MomentDemo({ locale = initialLocale() }: { locale?: Locale }) {
  const copy = momentDemoCopy[locale];
  const [theme, setTheme] = useState(initialTheme);
  const [ticketKind, setTicketKind] = useState<TicketKind>("complimentary");
  const [receipt, setReceipt] = useState<TicketKind | null>(null);
  const [pickedPiece, setPickedPiece] = useState(false);
  const formatNumber = (value: number) => new Intl.NumberFormat(locale).format(value);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    document.documentElement.style.colorScheme = theme;
    document.title = copy.title + " · " + copy.demo;
  }, [theme, locale, copy.title, copy.demo]);
  const reset = () => { setTicketKind("complimentary"); setReceipt(null); setPickedPiece(false); };
  function languageHref(target: Locale) {
    return window.location.pathname.endsWith(".html")
      ? "/moment-demo.html?lang=" + encodeURIComponent(target)
      : localizePath(demoPath, target);
  }

  return (
    <div className="demo-moment participation-surface" data-demo-mode="illustrative">
      <header className="demo-moment__header"><div className="demo-moment__header-inner">
        <a className="demo-moment__back" href={localizePath("/discover", locale)} aria-label={copy.back}><ArrowLeft size={20} aria-hidden="true" /></a>
        <PromorangMark size={34} />
        <span className="demo-moment__flag">{copy.demo}</span>
        <button className="demo-moment__reset" type="button" onClick={reset}>{copy.reset}</button>
      </div></header>
      <main className="demo-moment__main">
        <aside className="demo-moment__notice"><strong>{copy.demo}</strong><p>{copy.notice}</p></aside>
        <div className="demo-moment__hero">
          <div className="demo-moment__art"><img src={art} alt="" /><span>{copy.artwork}</span></div>
          <div><h1>{copy.title}</h1><p className="demo-moment__subtitle">{copy.subtitle}</p><p className="demo-moment__metadata">{copy.scene}</p></div>
        </div>
        <div className="demo-moment__sections">
          <section className="demo-moment__block" aria-labelledby="sample-tickets">
            <div className="demo-moment__section-head"><Ticket aria-hidden="true" size={26} /><div><h2 id="sample-tickets">{copy.admission}</h2><p>{copy.choose}</p></div></div>
            <fieldset className="demo-moment__options" aria-label={copy.admission}>
              {(["complimentary", "general"] as const).map(kind => <label key={kind} className="demo-moment__option" data-selected={ticketKind === kind}>
                <input type="radio" name="sample-ticket-kind" checked={ticketKind === kind} onChange={() => { setTicketKind(kind); setReceipt(null); }} />
                <span><strong>{copy[kind]}</strong><small>{kind === "complimentary" ? copy.complimentaryDetail : copy.generalDetail}</small></span>
              </label>)}
            </fieldset>
            <button type="button" className="demo-moment__primary" onClick={() => setReceipt(ticketKind)}>{copy.simulate}</button>
            <div aria-live="polite">{receipt && <article className="demo-moment__receipt" aria-label={copy.receipt}>
              <h3><Ticket size={19} aria-hidden="true" />{copy.receipt}</h3>
              <dl><div><dt>{copy.chosen}</dt><dd>{copy[receipt]}</dd></div><div><dt>{copy.state}</dt><dd>{copy.simulated}</dd></div></dl>
              <strong>{copy.receiptNote}</strong><p>{copy.noCharge}</p>
            </article>}</div>
          </section>
          <section className="demo-moment__block">
            <IllustrativePieceAllocationSummary
              allocation={{ total:exampleTotal, remaining:exampleRemaining - (pickedPiece ? 1 : 0), viewerStatus:pickedPiece ? "held" : "available", benefits:[copy.pieceBenefit] }}
              notice={copy.piecesNotice} labels={copy.labels} formatNumber={formatNumber}
            />
            <button type="button" className="demo-moment__secondary" disabled={pickedPiece} onClick={() => setPickedPiece(true)}>
              {pickedPiece && <Check size={18} aria-hidden="true"/>}{pickedPiece ? copy.piecesDone : copy.piecesAction}
            </button>
            <div aria-live="polite">{pickedPiece && <p className="demo-moment__success">{copy.piecesStatus}</p>}</div>
          </section>
        </div>
        <p className="demo-moment__distinction">{copy.distinction}</p>
        <footer className="demo-moment__footer">
          <p>{copy.noSession}</p>
          <div className="demo-moment__settings">
            <label>{copy.theme}<select aria-label={copy.theme} value={theme} onChange={e => setTheme(e.target.value === "dark" ? "dark" : "light")}><option value="light">{copy.light}</option><option value="dark">{copy.dark}</option></select></label>
            <nav aria-label={copy.language}>{(["en","es-419","pt-BR"] as const).map(lang => <a key={lang} href={languageHref(lang)} aria-current={lang === locale ? "page" : undefined}>{momentDemoLocaleLabels[lang]}</a>)}</nav>
          </div>
        </footer>
      </main>
    </div>
  );
}

const mount = typeof document !== "undefined" && document.getElementById("moment-demo-root");
if (mount) createRoot(mount).render(<MomentDemo />);
