import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, Search, ChevronDown } from "lucide-react";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nContext";
import { useMarket } from "@/contexts/MarketContext";
import { locationEditorialCopy } from "@/i18n/location-editorial-copy";
import { configuredLocations, selectedDestination } from "@/lib/location-destinations";
import { buildLocationPath } from "@/lib/discovery";
import "./LocationArchive.css";

const normalize=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export default function LocationDirectory(){
  const { locale, formatNumber }=useI18n();
  const copy=locationEditorialCopy[locale];
  // MarketProvider already resolves a manually selected or coarse-IP-suggested
  // market. The directory never requests location, reads raw IP, or redirects.
  const { country, city }=useMarket();
  const selected=selectedDestination(country,city);
  const [query,setQuery]=useState("");
  const term=normalize(query);
  const rows=configuredLocations.flatMap(group=>{
    const matchedCountry=normalize(group.country.name).includes(term);
    const locations=matchedCountry ? group.locations : group.locations.filter(location=>normalize(location.city).includes(term));
    return matchedCountry || locations.length ? [{...group,locations}] : [];
  });
  const prioritized = [...rows].sort((left,right)=>Number(right.country.code===city.countryCode)-Number(left.country.code===city.countryCode));
  const visible = term ? prioritized : prioritized.slice(0,7);
  const remainder = term ? [] : prioritized.slice(7);
  const countryCard = (group:typeof rows[number])=><article className="location-directory-country" key={group.country.code}><Link className="location-directory-country-title" to={buildLocationPath(group.country.slug)}><h3>{group.country.name}</h3><ArrowRight size={18}/></Link>{group.locations.length>0 && <details open={Boolean(term)}><summary>{copy.cities} ({formatNumber(group.locations.length)})<ChevronDown size={15} aria-hidden/></summary><div>{group.locations.map(location=><Link key={location.citySlug} to={buildLocationPath(group.country.slug,location.citySlug)}>{location.city}<ArrowRight size={14} aria-hidden/></Link>)}</div></details>}</article>;
  return <main className="location-editorial location-directory">
    <SEO title={copy.directory} description={copy.directoryLead} url="https://www.promorang.co/locations"/>
    <header className="location-hero location-directory-hero">
      <div className="location-hero-copy"><span className="location-eyebrow">{copy.destination}</span><h1>{copy.directoryHeading}</h1><p>{copy.directoryLead}</p></div>
      <div className="location-directory-selected"><p className="location-eyebrow">{copy.selected}</p><MapPin size={32} aria-hidden/><h2>{selected.name}</h2><Link className="location-primary" to={selected.path}>{copy.browse}<ArrowRight size={18}/></Link></div>
    </header>
    <section className="location-section location-directory-section"><div className="location-section-head"><h2>{copy.countries}</h2><label className="location-directory-search"><Search size={18} aria-hidden/><input aria-label={copy.search} placeholder={copy.search} value={query} onChange={event=>setQuery(event.target.value)}/></label></div>
      <div className="location-directory-grid">{visible.map(countryCard)}</div>
      {remainder.length>0 && <details className="location-directory-remainder"><summary>{copy.moreDestinations} ({formatNumber(remainder.length)})<ChevronDown size={18} aria-hidden/></summary><div className="location-directory-grid">{remainder.map(countryCard)}</div></details>}
      {!rows.length && <p className="location-section-empty" role="status">{copy.noMatches}</p>}
    </section>
  </main>;
}
