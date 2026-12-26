import { useState } from "react";
import { Link } from "react-router-dom";
import coffee from "@/assets/moments/coffee-code.jpg";
import food from "@/assets/moment-food-festival.jpg";
import { trackGrowthEvent } from "@/lib/marketing-attribution";

import type { Locale } from "@/i18n/translations";
import { pilotCopy } from "@/i18n/pilot-copy";

export function PilotPreview({ merchant, locale = "en" }: { merchant: string | null; locale?: Locale }) {
  const copy = pilotCopy[locale];
  const [visits, setVisits] = useState(75);
  const [visitsChanged, setVisitsChanged] = useState(false);
  const cafe = merchant === "rituals";
  const name = cafe ? "Rituals Coffee" : merchant === "munchies" ? "Munchies Yard" : copy.business;
  const track = (action: string) => void trackGrowthEvent({
    eventName: "cta_clicked", stage: "captured", journey: "commercial",
    entityType: "pilot_preview", properties: { action, visits, example: name },
  });
  return <aside aria-label={copy.label} className={`${cafe || merchant === "munchies" ? "order-first lg:order-last" : ""} min-w-0 rounded-3xl border border-white/20 bg-black p-4 text-white sm:p-6`}>
    <div data-pm="hero" className="relative isolate overflow-hidden rounded-2xl bg-zinc-900 p-5 sm:p-7">
      <img src={cafe ? coffee : food} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />
      <p className="text-xs font-bold uppercase tracking-widest text-orange-300">{copy.heading}</p>
      <h2 className="mt-12 font-serif text-3xl font-bold">{name}</h2>
      <p className="mt-2 text-sm">{cafe ? copy.coffee : copy.lunch}</p>
    </div>
    <p className="mt-5 text-sm leading-relaxed text-white/75">{copy.example}</p>
    <fieldset className="my-4">
      <legend className="mb-2 text-sm font-bold">{copy.question}</legend>
      <div className="flex gap-2">{[25,75,125].map(n =>
        <button key={n} type="button" aria-pressed={visits === n} onClick={() => { if (n !== visits) { setVisitsChanged(true); setVisits(n); } }}
          className={`min-h-11 flex-1 rounded-full border border-white/30 font-semibold tabular-nums ${visits === n ? "bg-white text-black" : "bg-black text-white"}`}>{n}</button>)}</div>
    </fieldset>
    <p className="text-sm text-white/75">{copy.sales}</p>
    <output aria-live="polite" className="block text-3xl font-semibold leading-tight tabular-nums break-words">
      <span key={visits} data-pm={visitsChanged ? "progress" : undefined} className="inline-block">J${(visits * 1200).toLocaleString(locale)}</span>
    </output>
    <Link to="/business/start?outcome=bring-people-in" onClick={() => track("start_merchant_brief")}
      className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-orange-500 px-4 text-sm font-bold text-black">{copy.action}</Link>
  </aside>;
}
