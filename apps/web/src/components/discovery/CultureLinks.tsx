import { NavLink } from "react-router-dom";
import { Activity, Gem, Music2, PlaySquare } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import "./DirectoryHeader.css";

export function CultureLinks() {
  const { t } = useI18n();
  return (
    <nav className="culture-links" aria-label={t("culture.browse")}>
      {[
        { path: "/music", label: t("settings.catMusic"), Icon: Music2 },
        { path: "/discover/content", label: t("explorePage.secContentTitle"), Icon: PlaySquare },
        { path: "/content-drops", label: t("culture.drops"), Icon: Gem },
        { path: "/pulse", label: t("hostDash.pulse"), Icon: Activity },
      ].map(({ path, label, Icon }) => (
        <NavLink key={path} to={path} end>
          <Icon size={17} aria-hidden />{label}
        </NavLink>
      ))}
    </nav>
  );
}
