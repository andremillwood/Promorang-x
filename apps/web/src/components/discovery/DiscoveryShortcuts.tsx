import { CalendarDays, MapPin, Music, Radio } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import "./DiscoveryShortcuts.css";

export function DiscoveryShortcuts({ label }: { label?: string } = {}) {
  const { t } = useI18n();
  const destinations = [
    { to: "/discover/moments", icon: CalendarDays, label: t("publicNav.moments") },
    { to: "/music", icon: Music, label: t("publicHome.category.music") },
    { to: "/scenes", icon: Radio, label: t("publicHome.filterScenes") },
    { to: "/discover/venues", icon: MapPin, label: t("search.places") },
  ];
  return (
    <nav className="discovery-shortcuts" aria-label={label || t("publicHome.categoryNavigation")}>
      {destinations.map(({ to, icon: Icon, label }) => (
        <Link key={to} to={to}><Icon size={21} aria-hidden />{label}</Link>
      ))}
    </nav>
  );
}
