import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  COUNTRY_MARKETS,
  type CountryMarket,
  type MarketFeature,
  getCountryMarket,
  getCityMarket,
  isMarketFeatureEnabled,
} from "@promorang/shared";
import { useI18n } from "@/i18n/I18nContext";
import {
  ALL_CITY_HUBS,
  CITY_STORAGE_KEY,
  type CityOption,
  firstCityHubForPlace,
  firstCityHubForSlug,
  getCityHubByCountry,
  getDefaultCityHub,
  resolveCityHub,
} from "@/lib/city-hubs";
import { useVisitorPlace } from "@/hooks/useVisitorLocation";
import { destinationCountry } from "@/lib/location-destinations";

const STORAGE_KEY = "promorang:country";

type MarketContextValue = {
  country: CountryMarket;
  countries: readonly CountryMarket[];
  city: CityOption;
  cities: readonly CityOption[];
  setCountry: (value: string) => void;
  setCity: (value: CityOption | string) => void;
  isFeatureEnabled: (feature: MarketFeature) => boolean;
  formatCurrency: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatLocalDate: (value: Date | string | number, options?: Intl.DateTimeFormatOptions, timezone?: string) => string;
};

const MarketContext = createContext<MarketContextValue | null>(null);

const readStoredCityId = () => {
  if (typeof window === "undefined") return getDefaultCityHub().id;
  return resolveCityHub(window.localStorage.getItem(CITY_STORAGE_KEY))?.id ?? getCityHubByCountry(window.localStorage.getItem(STORAGE_KEY) || "")?.id ?? getDefaultCityHub().id;
};

export function MarketProvider({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { locale, setLocale } = useI18n();
  const locationRoute = /^\/locations(?:\/|$)/.test(location.pathname);
  const routeCountry = location.pathname.match(/^\/locations\/([^/]+)/)?.[1];
  const routeCity = location.pathname.match(/^\/locations\/[^/]+\/([^/]+)/)?.[1];
  const [countryCode, setCountryCode] = useState(() => {
    const storedCity = resolveCityHub(typeof window === "undefined" ? null : window.localStorage.getItem(CITY_STORAGE_KEY));
    if (storedCity) return storedCity.countryCode;
    if (typeof window === "undefined") return "JM";
    return getCountryMarket(window.localStorage.getItem(STORAGE_KEY)).code;
  });
  const [cityId, setCityId] = useState(readStoredCityId);
  const mayInferMarket = !routeCountry && typeof window !== "undefined" && !window.localStorage.getItem(CITY_STORAGE_KEY) && !window.localStorage.getItem(STORAGE_KEY);
  const visitorPlace = useVisitorPlace(mayInferMarket);

  useEffect(() => {
    if (routeCountry) return;
    if (typeof window === "undefined") return;
    if (window.localStorage.getItem(CITY_STORAGE_KEY) || window.localStorage.getItem(STORAGE_KEY)) return;
    const detected = firstCityHubForPlace(visitorPlace);
    if (!detected) return;
    setCityId(detected.id);
    window.localStorage.setItem(CITY_STORAGE_KEY, detected.id);
    const nextCountry = getCountryMarket(detected.countryCode);
    window.localStorage.setItem(STORAGE_KEY, nextCountry.code);
    setCountryCode(nextCountry.code);
    if (!locationRoute) setLocale(nextCountry.locale, { explicit: false });
  }, [routeCountry, visitorPlace, setLocale, locationRoute]);

  // A permanent destination URL is a browsing context, not a global market
  // preference or language choice. Deep links never overwrite existing choices.
  const routeDestination = routeCountry ? destinationCountry(routeCountry) : undefined;
  const scopedCountry = COUNTRY_MARKETS.find(market => market.slug === routeCountry);
  const matchedRouteHub = routeCity ? firstCityHubForSlug(undefined, routeCity) : null;
  const scopedCity = routeDestination
    ? matchedRouteHub?.countryCode === routeDestination.code ? matchedRouteHub
      : routeDestination.code === "JM" && !routeCity ? resolveCityHub("all-jamaica")
      : getCityHubByCountry(routeDestination.code)
    : null;
  const country = useMemo(() => scopedCountry ?? getCountryMarket(countryCode), [countryCode, scopedCountry]);
  const city = useMemo(() => scopedCity ?? resolveCityHub(cityId) ?? getDefaultCityHub(), [cityId, scopedCity]);

  const setCountry = useCallback((value: string) => {
    const next = getCountryMarket(value);
    window.localStorage.setItem(STORAGE_KEY, next.code);
    setCountryCode(next.code);
    if (!locationRoute) setLocale(next.locale, { explicit: false });
    setCityId((currentId) => {
      const currentHub = resolveCityHub(currentId);
      if (currentHub?.countryCode === next.code) return currentId;
      const fallback = getCityHubByCountry(next.code);
      if (!fallback) return currentId;
      window.localStorage.setItem(CITY_STORAGE_KEY, fallback.id);
      return fallback.id;
    });
  }, [setLocale, locationRoute]);

  const setCity = useCallback((value: CityOption | string) => {
    const next = typeof value === "string" ? resolveCityHub(value) : value;
    if (!next) return;
    window.localStorage.setItem(CITY_STORAGE_KEY, next.id);
    setCityId(next.id);
    const nextCountry = getCountryMarket(next.countryCode);
    window.localStorage.setItem(STORAGE_KEY, nextCountry.code);
    setCountryCode(nextCountry.code);
    if (!locationRoute) setLocale(nextCountry.locale, { explicit: false });
  }, [setLocale, locationRoute]);

  const value = useMemo<MarketContextValue>(() => ({
    country,
    countries: COUNTRY_MARKETS,
    city,
    cities: ALL_CITY_HUBS,
    setCountry,
    setCity,
    isFeatureEnabled: (feature) => isMarketFeatureEnabled(country, feature),
    formatCurrency: (amount, options) => new Intl.NumberFormat(locale, { style: "currency", currency: country.currency, ...options }).format(amount),
    formatLocalDate: (date, options, timezone = getCityMarket(country, city.id)?.timezone || country.timezone) => new Intl.DateTimeFormat(locale, { timeZone: timezone, ...options }).format(new Date(date)),
  }), [country, city, locale, setCountry, setCity]);

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket() {
  const context = useContext(MarketContext);
  if (!context) throw new Error("useMarket must be used within MarketProvider");
  return context;
}
