import { useState, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { selectedDestination } from "@/lib/location-destinations";
import { MapPin, ChevronDown, Check, Search, Globe } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useMarket } from "@/contexts/MarketContext";
import { useI18n } from "@/i18n/I18nContext";
import { ALL_CITY_HUBS, type CityOption, type RegionCategory } from "@/lib/city-hubs";
import { cn } from "@/lib/utils";

export type { CityOption, RegionCategory } from "@/lib/city-hubs";
export { ALL_CITY_HUBS, POPULAR_CITIES } from "@/lib/city-hubs";

export function CityQuickSwitcher({
  className = "",
  tone = "marketing",
}: {
  className?: string;
  tone?: "marketing" | "app";
}) {
  const { t } = useI18n();
  const { country, city, setCity } = useMarket();
  const location = useLocation();
  const navigate = useNavigate();
  const [filterText, setFilterText] = useState("");
  const [activeTab, setActiveTab] = useState<RegionCategory>("all");

  const handleSelectCity = (next: CityOption) => {
    setCity(next);
    if (/^\/locations(?:\/|$)/.test(location.pathname)) navigate(selectedDestination(country,next).path);
    toast.success(t("citySwitcher.nowBrowsing", { city: next.name }), {
      description: next.badge === "Live Pulse"
        ? t("citySwitcher.liveDescription")
        : next.badge === "Island-Wide"
          ? t("citySwitcher.islandDescription")
          : t("citySwitcher.growingDescription"),
    });
  };

  const filteredCities = useMemo(() => {
    let list = ALL_CITY_HUBS;
    if (activeTab !== "all") {
      list = list.filter((item) => item.category === activeTab);
    }
    if (filterText.trim()) {
      const query = filterText.toLowerCase().trim();
      list = list.filter(
        (item) =>
          item.name.toLowerCase().includes(query) ||
          (item.region && item.region.toLowerCase().includes(query)) ||
          item.countryName.toLowerCase().includes(query)
      );
    }
    return list;
  }, [activeTab, filterText]);

  const regionCounts = useMemo(() => {
    return {
      all: ALL_CITY_HUBS.length,
      jamaica: ALL_CITY_HUBS.filter((item) => item.category === "jamaica").length,
      caribbean: ALL_CITY_HUBS.filter((item) => item.category === "caribbean").length,
      latam: ALL_CITY_HUBS.filter((item) => item.category === "latam").length,
      africa: ALL_CITY_HUBS.filter((item) => item.category === "africa").length,
      diaspora: ALL_CITY_HUBS.filter((item) => item.category === "diaspora").length,
    };
  }, []);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "inline-flex min-w-0 items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all outline-none focus-visible:ring-2 focus-visible:ring-orange-300 cursor-pointer shadow-sm",
          tone === "marketing"
            ? "border-white/10 bg-white/[0.04] hover:bg-white/[0.08] text-white/80 hover:text-white"
            : "border-border bg-muted/50 hover:bg-muted text-foreground",
          className,
        )}
      >
        <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
        <span className="max-w-[125px] truncate">{city.name}</span>
        <ChevronDown className={cn("w-3 h-3 shrink-0", tone === "marketing" ? "text-white/40" : "text-muted-foreground")} />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-80 max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-2rem)] overflow-y-auto p-2.5 rounded-2xl shadow-2xl border-white/10 bg-[#0e0e11]/98 backdrop-blur-2xl text-white space-y-2 animate-in fade-in-50 zoom-in-95 duration-150"
      >
        <div className="px-1 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white/40 border-b border-white/10 pb-1.5 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-white/70">
            <Globe className="w-3.5 h-3.5 text-primary" /> {t("citySwitcher.title")}
          </span>
          <span className="text-primary text-[10px] font-bold bg-primary/10 px-2 py-0.5 rounded-full">
            {t("citySwitcher.globalHubs", { count: ALL_CITY_HUBS.length })}
          </span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            aria-label={t("citySwitcher.search")}
            placeholder={t("citySwitcher.search")}
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-white/40 focus:outline-none focus:border-primary/60 transition"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
          {[
            { id: "all" as const, label: t("citySwitcher.all"), count: regionCounts.all },
            { id: "jamaica" as const, label: "🇯🇲 JA", count: regionCounts.jamaica },
            { id: "caribbean" as const, label: `🌴 ${t("citySwitcher.caribbean")}`, count: regionCounts.caribbean },
            { id: "latam" as const, label: "🌎 LatAm", count: regionCounts.latam },
            { id: "africa" as const, label: `🌍 ${t("citySwitcher.africa")}`, count: regionCounts.africa },
            { id: "diaspora" as const, label: `✈️ ${t("citySwitcher.diaspora")}`, count: regionCounts.diaspora },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveTab(tab.id);
              }}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition shrink-0 ${
                activeTab === tab.id
                  ? "bg-primary text-white shadow-sm"
                  : "bg-white/5 text-white/60 hover:text-white hover:bg-white/10"
              }`}
            >
              {tab.label}
              <span className="ml-1 opacity-60">({tab.count})</span>
            </button>
          ))}
        </div>

        <div className="max-h-[320px] overflow-y-auto space-y-0.5 pr-0.5 scrollbar-thin scrollbar-thumb-white/10">
          {filteredCities.map((item) => {
            const isSelected = city.id === item.id;
            return (
              <DropdownMenuItem
                key={item.id}
                onClick={() => handleSelectCity(item)}
                className={`flex items-center justify-between p-2 rounded-xl cursor-pointer hover:bg-white/[0.08] transition ${
                  isSelected ? "bg-primary/20 text-primary font-bold shadow-sm" : "text-white/80"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSelected ? "text-primary" : "text-white/40"}`} />
                  <div className="flex flex-col min-w-0">
                    <span className="text-xs truncate">{item.name}</span>
                    <span className="text-[9px] text-white/40 truncate">
                      {item.region ? `${item.region} • ` : ""}{item.countryName}
                    </span>
                  </div>
                </div>
                {item.badge && (
                  <span className={`text-[8px] font-black uppercase px-1.5 py-0.5 rounded shrink-0 ml-1.5 ${
                    item.badge === "Live Pulse" || item.badge === "Island-Wide"
                      ? "bg-primary/20 text-primary"
                      : item.badge === "Pilot"
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-white/10 text-white/60"
                  }`}>
                    {item.badge === "Live Pulse" ? t("citySwitcher.livePulse") : item.badge}
                  </span>
                )}
                {isSelected && !item.badge && <Check className="w-3.5 h-3.5 text-primary shrink-0 ml-1.5" />}
              </DropdownMenuItem>
            );
          })}

          {filteredCities.length === 0 && (
            <div className="p-6 text-center text-xs text-white/40 space-y-1">
              <p>{t("citySwitcher.noMatch")}</p>
              <p className="text-[10px] text-white/30">{t("citySwitcher.noMatchHelp")}</p>
            </div>
          )}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
