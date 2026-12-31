import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import "./PublicHomeBar.css";
import logo from "@/assets/promorang-logo-full.png";
import { ArrowRight, WalletCards, ChevronDown } from "lucide-react";
import { LanguageSelector } from "@/components/LanguageSelector";
import { CityQuickSwitcher } from "@/components/location/CityQuickSwitcher";
import { useI18n } from "@/i18n/I18nContext";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { canShowExperiencePreview } from "@/components/marketing/ExperiencePreview";
import { publicAcquisitionCopy, publicAcquisitionJoinHref } from "@/i18n/public-acquisition-copy";
import { desktopHomeCopy, desktopNavGroups } from "@/i18n/desktop-home-copy";

export function PublicHomeBar() {
  const { t: webT } = useI18n();
  const auth = useAuth();
  const { user } = auth;
  const location = useLocation();
  const isDesktopLanding = location.pathname === "/";
  const isAcquisition = isDesktopLanding && canShowExperiencePreview(auth);
  const isDiscoverGuide = location.pathname === "/discover" && !user;
  const isActive = (href: string) => {
    const [pathname, search = ""] = href.split("?");
    if (pathname === "/discover") {
      if (/^\/creators(\/|$)/.test(location.pathname)) return !search;
      if (location.pathname !== pathname) return false;
      const selected = new URLSearchParams(location.search).get("tab");
      const target = new URLSearchParams(search).get("tab");
      if (target === "perks") return selected === "perks" || selected === "offers";
      if (target === "moments") return selected === "moments";
      return selected !== "perks" && selected !== "offers" && selected !== "moments";
    }
    return location.pathname === pathname || location.pathname.startsWith(`${pathname}/`);
  };
  const { t, locale } = useI18n();
  const campaign = publicAcquisitionCopy[locale];
  const partnerRoutes = ["/hosting","/for-merchants","/for-creators","/for-brands","/for-communities","/for-agencies"];
  const outcome = (href:string) => {
    const partner=partnerRoutes.indexOf(href);
    if(partner>=0)return campaign.partners[partner].title;
    if(href==="/discover")return campaign.benefits[0].title;
    if(href==="/scenes")return campaign.benefits[1].title;
    if(href==="/discover?tab=perks")return campaign.benefits[2].title;
    if(href==="/card")return campaign.cardTitle;
    if(href==="/solutions")return campaign.businessAction;
    if(href==="/how-it-works")return campaign.returnLine;
    return undefined;
  };


  return (
    <header className={`public-home-bar sticky top-0 z-50 border-b border-white/10 bg-black/95 px-4 pt-[max(0.25rem,env(safe-area-inset-top))] text-white backdrop-blur-xl md:px-6${isDiscoverGuide ? " public-home-bar--discover" : ""}${isDesktopLanding ? " public-home-bar--landing" : ""}${isAcquisition ? " public-home-bar--acquisition" : ""}`}>
      <div className="mx-auto max-w-[1440px]">
        <div className="public-home-bar-row flex min-h-14 flex-wrap items-center justify-between gap-x-3 gap-y-1 py-1 md:h-[4.25rem] md:flex-nowrap md:py-0">
          <Link to="/" className="public-home-brand flex shrink-0 items-center" aria-label={webT("web.homeAlt")}>
            <img src={logo} alt="Promorang" className="h-6 w-auto max-w-[132px] md:h-7 md:max-w-none" />
            <span className="public-home-desktop-wordmark" aria-hidden="true">PROMORANG</span>
          </Link>

          <nav aria-label={t("publicHome.mobileNavigation")} className="public-home-supernav hidden h-full items-center lg:flex">
            {desktopNavGroups.map(group => (
              <div className="public-home-supernav-group" key={group.href}>
                <Link to={group.href} aria-current={isActive(group.href) ? "page" : undefined} className="public-home-supernav-link">{t(group.label)}</Link>
                {group.items?.length ? <DropdownMenu>
                  <DropdownMenuTrigger asChild><button type="button" className="public-home-supernav-trigger" aria-label={desktopHomeCopy[locale].menu.replace("{section}", t(group.label))}><ChevronDown size={15} aria-hidden="true" /></button></DropdownMenuTrigger>
                  <DropdownMenuContent className={`public-home-supernav-menu${isAcquisition && ["/discover","/solutions","/discover?tab=perks"].includes(group.href) ? " public-home-megamenu" : ""}${isAcquisition && group.href === "/solutions" ? " public-home-megamenu--business" : isAcquisition && group.href === "/discover?tab=perks" ? " public-home-megamenu--access" : ""}`} align="start" sideOffset={8} collisionPadding={12}>
                    {group.items.map(([label,href]) => <DropdownMenuItem asChild key={href}><Link to={isAcquisition && href==="/card" ? publicAcquisitionJoinHref : href} aria-label={isAcquisition && href==="/card" ? campaign.cardAction : t(label)} aria-current={isActive(href) ? "page" : undefined}><span><strong>{isAcquisition && href==="/card" ? campaign.cardAction : t(label)}</strong>{isAcquisition && outcome(href) ? <small>{outcome(href)}</small> : null}</span><ArrowRight size={15} aria-hidden="true" /></Link></DropdownMenuItem>)}
                  </DropdownMenuContent>
                </DropdownMenu> : null}
              </div>
            ))}
          </nav>

          <div className="public-home-controls flex items-center gap-2">
            <div className="public-home-settings flex min-w-0 items-center gap-2">
              <CityQuickSwitcher className="min-h-11 max-w-[190px]" />
              <LanguageSelector tone="marketing" className="min-h-11" />
            </div>
            <Link
              to={user ? "/card" : "/auth?mode=login&role=participant"}
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-orange-500 px-3.5 text-[10px] font-black uppercase tracking-[0.11em] text-black shadow-[0_10px_24px_rgba(255,85,0,.2)] transition hover:bg-orange-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
            >
              <WalletCards className="hidden h-3.5 w-3.5 sm:block" />
              <span className="hidden sm:inline">{user ? t("publicNav.myCard") : t("publicNav.signIn")}</span>
              <span className="sm:hidden">{user ? t("publicNav.card") : t("publicNav.signIn")}</span>
              <ArrowRight className="hidden h-3.5 w-3.5 sm:block" />
            </Link>
          </div>
        </div>
        <nav aria-label={t("publicHome.mobileNavigation")} className="hidden gap-5 overflow-x-auto border-t border-white/10 md:flex lg:hidden">
          {[[t("publicNav.discover"), "/discover"], [t("publicNav.shop"), "/shop"], [t("publicNav.perks"), "/discover?tab=perks"], [t("publicNav.business"), "/solutions"]].map(([label, href]) => (
            <Link key={href} to={href} aria-current={isActive(href) ? "page" : undefined} className="aria-[current=page]:text-orange-300 aria-[current=page]:underline underline-offset-8 inline-flex min-h-11 shrink-0 items-center text-sm font-semibold text-white/85 hover:text-orange-300 focus-visible:outline-orange-300">{label}</Link>
          ))}
        </nav>
      </div>
      <span className="marketing-current-nav-line" aria-hidden="true" />
    </header>
  );
}
