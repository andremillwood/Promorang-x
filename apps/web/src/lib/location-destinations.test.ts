import { describe, expect, it } from "vitest";
import { COUNTRY_MARKETS, getCountryMarket } from "@promorang/shared";
import { ALL_CITY_HUBS, resolveCityHub } from "@/lib/city-hubs";
import { canonicalHubSlug, configuredLocations, marketDestination, marketLocations, selectedDestination } from "./location-destinations";

describe("canonical market destination links",()=>{
  it("covers each configured market exactly once with unique existing geographic keys",()=>{
    expect(configuredLocations.length).toBeGreaterThanOrEqual(COUNTRY_MARKETS.length);
    expect(COUNTRY_MARKETS.every(market=>configuredLocations.some(item=>item.country.code===market.code))).toBe(true);
    const paths=configuredLocations.flatMap(group=>[marketDestination(group.country),...group.locations.map(location=>marketDestination(group.country)+"/"+location.citySlug)]);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every(path=>/^\/locations\/[a-z0-9-]+(?:\/[a-z0-9-]+)?$/.test(path))).toBe(true);
  });
  it("gives every existing market-selector hub a canonical path, including states",()=>{
    for(const hub of ALL_CITY_HUBS){
      const market=configuredLocations.find(item=>item.country.code===hub.countryCode)!.country;
      const slug=canonicalHubSlug(market,hub);
      expect(market.code).toBe(hub.countryCode);
      if(hub.id==="all-jamaica")expect(slug).toBeUndefined();
      else expect(marketLocations(market).map(item=>item.citySlug)).toContain(slug);
    }
    expect(marketDestination(getCountryMarket("US"),resolveCityHub("us-florida")!)).toBe("/locations/united-states/us-florida");
    expect(marketDestination(getCountryMarket("TT"),resolveCityHub("trinidad")!)).toBe("/locations/trinidad-and-tobago/port-of-spain");
    expect(marketDestination(getCountryMarket("BR"),resolveCityHub("rio")!)).toBe("/locations/brazil/rio-de-janeiro");
  });
  it("does not let a foreign selector override a chosen country or turn all Jamaica into a city",()=>{
    expect(marketDestination(getCountryMarket("JM"),resolveCityHub("all-jamaica")!)).toBe("/locations/jamaica");
    expect(marketDestination(getCountryMarket("GB"),resolveCityHub("kingston")!)).toBe("/locations/united-kingdom");
    expect(selectedDestination(getCountryMarket("JM"),resolveCityHub("nairobi")!).path).toBe("/locations/kenya/nairobi");
  });
});
