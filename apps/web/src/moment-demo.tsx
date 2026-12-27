// Isolated, public demonstration. No app providers, auth, router, telemetry,
// fetch clients, persisted state or production Moment IDs belong in this entry.
import React, { useEffect, useState, useRef } from "react";
import { QRCodeSVG } from "qrcode.react";
import { createRoot } from "react-dom/client";
import { ArrowLeft, Check, Ticket, Layers, UserRound, Wallet, CalendarDays, Download, ChevronRight } from "lucide-react";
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
// Deliberately under six characters: the legacy PromoKey scanner has a
// permissive >=6-char fallback. This is neither hex ticket code nor UUID.
export const DEMO_QR_PAYLOAD = "DEMO";
type View = "moment" | "collection" | "personal" | "vault" | "profile";
function readView(): View {
  const hash = window.location.hash.slice(1);
  return ["collection","personal","vault","profile"].includes(hash) ? hash as View : "moment";
}
function xmlText(value: string) { return value.replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;" }[char]!)); }
export function samplePassSvg(qr: string, title: string, kind: string, warning: string, note: string) {
  // No external image, active markup or production identifiers.
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="540" viewBox="0 0 480 540"><rect width="480" height="540" rx="20" fill="#f5f2e9"/><rect width="480" height="85" fill="#161616"/><text x="24" y="35" font-family="sans-serif" font-size="18" font-weight="bold" fill="#ff8540">PROMORANG • TEST ONLY</text><text x="24" y="62" font-family="sans-serif" font-size="15" fill="#fff">SAMPLE PASS</text><text x="24" y="120" font-family="sans-serif" font-size="18" font-weight="bold">${xmlText(title)}</text><text x="24" y="155" font-family="sans-serif" font-size="16">${xmlText(kind)}</text><svg x="128" y="182" width="224" height="224" viewBox="0 0 224 224">${qr}</svg><text x="240" y="432" text-anchor="middle" fill="#9f2900" font-family="sans-serif" font-size="18" font-weight="bold">DEMO</text><text x="240" y="469" text-anchor="middle" fill="#9f2900" font-family="sans-serif" font-size="15" font-weight="bold">${xmlText(warning)}</text><text x="240" y="494" text-anchor="middle" font-family="sans-serif" font-size="13">${xmlText(note)}</text><text x="240" y="519" text-anchor="middle" font-family="sans-serif" font-size="13">NO REAL TICKET · NO PAYMENT</text></svg>`;
}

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
  const [view, setView] = useState<View>(readView);
  const qrRef = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const onHash = () => { setView(readView()); window.scrollTo(0,0); };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange",onHash);
  },[]);
  const go = (next:View) => { if (readView() !== next) window.location.hash = next; setView(next); window.scrollTo(0,0); };
  function downloadPass() {
    const qr = qrRef.current;
    if (!qr || !receipt) return;
    // Use the rendered QR's full viewBox, not a second potentially divergent QR.
    const box = qr.getAttribute("viewBox") || "0 0 29 29";
    const drawing = `<svg width="224" height="224" viewBox="${box}">${qr.innerHTML}</svg>`;
    const pass = samplePassSvg(drawing,copy.title,copy[receipt],copy.notValid,copy.noCharge);
    const anchor = document.createElement("a");
    anchor.download = "PROMORANG-TEST-ONLY-pass.svg";
    anchor.href = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(pass);
    anchor.click();
  }
  const formatNumber = (value: number) => new Intl.NumberFormat(locale).format(value);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
    document.documentElement.style.colorScheme = theme;
    document.title = copy.title + " · " + copy.demo;
  }, [theme, locale, copy.title, copy.demo]);
  const reset = () => { setTicketKind("complimentary"); setReceipt(null); setPickedPiece(false); go("moment"); };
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
        <nav className="demo-moment__tabs" aria-label={copy.demo}>{([[ "moment",CalendarDays],["collection",Layers],["vault",Wallet],["profile",UserRound]] as const).map(([item,Icon])=><button type="button" key={item} aria-current={view===item || item==="collection" && view==="personal" ? "page":undefined} onClick={()=>go(item)}><Icon size={20} aria-hidden="true"/><span>{copy[item]}</span></button>)}</nav>
        <aside className="demo-moment__notice"><strong>{copy.demo}</strong><p>{copy.notice}</p></aside>
        {view === "moment" && <><div className="demo-moment__hero">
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
              <div className="demo-moment__qr"><QRCodeSVG ref={qrRef} value={DEMO_QR_PAYLOAD} size={224} level="M" marginSize={4} title={copy.qrNote} /><strong>{copy.notValid}</strong><small>{copy.qrNote}</small></div>
              <button type="button" className="demo-moment__primary" onClick={downloadPass}><Download size={18} aria-hidden="true"/>{copy.download}</button><p>{copy.receiptNote}</p><p>{copy.noCharge}</p>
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
            <button type="button" className="demo-moment__row" onClick={()=>go("collection")}>{copy.openCollection}<ChevronRight size={20}/></button>
          </section>
        </div>
        <p className="demo-moment__distinction">{copy.distinction}</p></>}
        {view === "collection" && <section className="demo-moment__detail"><h1>{copy.collectionName}</h1><div className="demo-piece-art"><Layers size={84}/><strong>{copy.demo}</strong></div>
          <IllustrativePieceAllocationSummary allocation={{total:exampleTotal,remaining:exampleRemaining-(pickedPiece?1:0),viewerStatus:pickedPiece?"held":"available",benefits:[copy.pieceBenefit]}} notice={copy.piecesNotice} labels={copy.labels} formatNumber={formatNumber}/>
          <button type="button" className="demo-moment__primary" onClick={()=>{setPickedPiece(true);go("personal");}}>{pickedPiece?copy.openPersonal:copy.piecesAction}</button>
        </section>}
        {view === "personal" && <section className="demo-moment__detail"><h1>{copy.personal}</h1>{pickedPiece?<><div className="demo-piece-art demo-piece-art--individual"><Layers size={74}/><strong>{copy.demo}</strong><span>{copy.pieceNumber}</span></div><p>{copy.pieceBenefit}</p><p>{copy.piecesStatus}</p></>:<p>{copy.emptyPiece}</p>}<button type="button" className="demo-moment__row" onClick={()=>go("collection")}>{copy.openCollection}<ChevronRight size={20}/></button></section>}
        {(view === "vault" || view === "profile") && <section className="demo-moment__detail"><h1>{copy[view]}</h1>{view==="profile"&&<div className="demo-profile"><UserRound size={38}/><div><h2>{copy.demoMember}</h2><small>{copy.demo}</small></div></div>}
          <div className="demo-moment__item"><Ticket size={28}/><div><h2>{copy.admission}</h2><p>{receipt?copy[receipt]:copy.emptyTicket}</p></div><button type="button" className="demo-moment__row" onClick={()=>go("moment")}>{receipt?copy.viewTicket:copy.moment}<ChevronRight size={20}/></button></div>
          <div className="demo-moment__item"><Layers size={28}/><div><h2>{copy.personal}</h2><p>{pickedPiece?copy.pieceNumber:copy.emptyPiece}</p></div><button type="button" className="demo-moment__row" onClick={()=>go(pickedPiece?"personal":"collection")}>{pickedPiece?copy.openPersonal:copy.openCollection}<ChevronRight size={20}/></button></div>
        </section>}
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
