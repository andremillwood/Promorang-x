import { useState } from "react";
import { Link } from "react-router-dom";
import coffee from "@/assets/moments/coffee-code.jpg";
import food from "@/assets/moment-food-festival.jpg";
import { trackGrowthEvent } from "@/lib/marketing-attribution";

export function PilotPreview({ merchant }: { merchant: string | null }) {
  const [visits, setVisits] = useState(75);
  const [visitsChanged, setVisitsChanged] = useState(false);
  const cafe = merchant === "rituals";
  const name = cafe ? "Rituals Coffee" : merchant === "munchies" ? "Munchies Yard" : "Your business";
  const track = (action: string) => void trackGrowthEvent({
    eventName: "cta_clicked", stage: "captured", journey: "commercial",
    entityType: "pilot_preview", properties: { action, visits, example: name },
  });
  return <aside aria-label="Illustrative campaign" className={`${cafe || merchant === "munchies" ? "order-first lg:order-last" : ""} min-w-0 rounded-3xl border border-white/20 bg-black p-4 text-white sm:p-6`}>
    <div data-pm="hero" className="relative isolate overflow-hidden rounded-2xl bg-zinc-900 p-5 sm:p-7">
      <img src={cafe ? coffee : food} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />
      <p className="text-xs font-bold uppercase tracking-widest text-orange-300">PromoCard · Concept</p>
      <h2 className="mt-12 font-serif text-3xl font-bold">{name}</h2>
      <p className="mt-2 text-sm">{cafe ? "A pastry with your afternoon coffee" : "A complimentary drink with lunch"}</p>
    </div>
    <p className="mt-5 text-sm text-white/75">Illustration only. Assume 2,500 people reached, 250 claims and J$1,200 spent per redeemed offer.</p>
    <fieldset className="my-4">
      <legend className="mb-2 text-sm font-bold">How many customers redeem?</legend>
      <div className="flex gap-2">{[25,75,125].map(n =>
        <button key={n} type="button" aria-pressed={visits === n} onClick={() => { if (n !== visits) { setVisitsChanged(true); setVisits(n); } }}
          className={`min-h-11 flex-1 rounded-full border border-white/30 font-bold ${visits === n ? "bg-white text-black" : "bg-black text-white"}`}>{n}</button>)}</div>
    </fieldset>
    <p className="text-sm text-white/75">Estimated gross sales before costs</p>
    <output aria-live="polite" className="block text-3xl font-bold tabular-nums">
      <span key={visits} data-pm={visitsChanged ? "progress" : undefined} className="inline-block">J${(visits * 1200).toLocaleString("en-US")}</span>
    </output>
    <Link to="/business/start?outcome=bring-people-in" onClick={() => track("start_merchant_brief")}
      className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-orange-500 px-4 text-sm font-bold text-black">Plan my first promotion</Link>
  </aside>;
}
