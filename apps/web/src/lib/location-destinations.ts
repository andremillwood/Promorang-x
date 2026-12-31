import { COUNTRY_MARKETS } from "@promorang/shared";
import { ALL_CITY_HUBS, firstCityHubForSlug, type CityOption } from "@/lib/city-hubs";
import { buildLocationPath, slugifySegment } from "@/lib/discovery";

type DestinationCountry = { code:string; slug:string; name:string; cities:readonly {slug:string;name:string}[] };
// Some configured selector hubs do not yet have a full commercial country
// configuration. Their location directories are safe public source lookups,
// not an implicit launch of payment, currency, or market features.
const countries=new Map<string,DestinationCountry>(COUNTRY_MARKETS.map(country=>[country.code,country]));
for(const hub of ALL_CITY_HUBS){
  if(!countries.has(hub.countryCode))countries.set(hub.countryCode,{code:hub.countryCode,slug:slugifySegment(hub.countryName),name:hub.countryName,cities:[]});
}
export function destinationCountry(slug:string){
  return [...countries.values()].find(country=>country.slug===slug);
}
export function canonicalHubSlug(market: DestinationCountry, hub: CityOption): string | undefined {
  if (hub.countryCode !== market.code || hub.id === "all-jamaica") return undefined;
  if (hub.scope === "state") return hub.id;
  const match=market.cities.find(city=>city.slug===hub.id || firstCityHubForSlug(undefined,city.slug)?.id===hub.id);
  return match?.slug || hub.id;
}
export function marketDestination(market: DestinationCountry, hub?: CityOption): string {
  return buildLocationPath(market.slug,hub ? canonicalHubSlug(market,hub) : undefined);
}
export function selectedDestination(market: DestinationCountry, hub: CityOption) {
  const selected=countries.get(hub.countryCode) || market;
  return {name:hub.countryCode===selected.code?hub.name:selected.name,path:marketDestination(selected,hub)};
}
export function marketLocations(market: DestinationCountry) {
  const locations=new Map(market.cities.map(city=>[city.slug,{city:city.name,citySlug:city.slug}]));
  for (const hub of ALL_CITY_HUBS) {
    const slug=canonicalHubSlug(market,hub);
    if(slug && !locations.has(slug)) locations.set(slug,{city:hub.name,citySlug:slug});
  }
  return [...locations.values()];
}
export const configuredLocations=[...countries.values()].map(country=>({country,locations:marketLocations(country)}));
