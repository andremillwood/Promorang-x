import { useParticipationCopy } from "@/components/participant/ParticipationProgress";
import { Medal } from "lucide-react";
import { useLocalizedText } from "@/i18n/I18nContext";
import { PromoCardAccessMark, PromoCardNavCount } from "@/components/promocard/PromoCardPresence";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Music, CalendarDays, Radio, ShoppingBag, PanelLeft, Archive, Bell, BookOpen, Plus, MapPin, BriefcaseBusiness, Check, ChevronDown, Compass, CreditCard, Home, LogOut, Settings, Store, Ticket, UserRound, UserRoundPlus, Vault, Wallet, WandSparkles } from "lucide-react";
import { PromorangMark } from "@/components/promorang/PromorangMark";
import { LanguageSelector } from "@/components/LanguageSelector";
import { useAuth } from "@/contexts/AuthContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { WorkspaceRole } from "@/lib/auth-roles";
import { firstGivenName } from "@promorang/shared";
import "@/components/participant/ParticipantReference.css";
import { useMarket } from "@/contexts/MarketContext";
import { PrimaryNavigationLink, usePrimaryNavigationFallback } from "@/components/navigation/PrimaryNavigationLink";
import { HeaderSearchPreview } from "@/components/HeaderSearchPreview";

type ParticipantWorldLayoutProps = {
  children: ReactNode;
};



const discoveryRoots = ["/discover", "/discovery", "/discoveries", "/scenes", "/moments", "/venues", "/creators"];

const roleLabels: Partial<Record<WorkspaceRole, { label: string; icon: typeof UserRound }>> = {
  participant: { label: "Participant", icon: UserRound },
  creator: { label: "Creator", icon: WandSparkles },
  host: { label: "Host", icon: Home },
  merchant: { label: "Merchant", icon: Store },
  brand: { label: "Brand", icon: BriefcaseBusiness },
  agency: { label: "Agency", icon: BriefcaseBusiness },
  promoter: { label: "Promoter", icon: WandSparkles },
  marketing: { label: "Marketing", icon: BriefcaseBusiness },
  admin: { label: "Admin", icon: Settings },
};

export function ParticipantWorldLayout({ children }: ParticipantWorldLayoutProps) {
  const localizedText = useLocalizedText();
  const { t: webT } = useWebI18n();
  const progressCopy = useParticipationCopy();
  const { city } = useMarket();
  const [collapsed, setCollapsed] = useState(false);
  const navItems = [
    { label: webT("publicHome.navHome"), to: "/today", icon: Home },
    { label: webT("drops.discover"), to: "/discover", icon: Compass },
    { label: localizedText("reliability.ask-post.095c997"), to: "/demand?ask=1", icon: Plus },
    { label: webT("publicHome.navCard"), to: "/card", icon: CreditCard },
    { label: webT("how.layer3Link3"), to: "/vault", icon: Vault },
  ];
  const desktopItems = [
    ...navItems.slice(0, 2),
    { label: webT("publicNav.moments"), to: "/discover/moments", icon: CalendarDays },
    { label: webT("publicHome.category.music"), to: "/music", icon: Music },
    { label: webT("publicHome.filterScenes"), to: "/scenes", icon: Radio },
    { label: webT("publicNav.shop"), to: "/shop", icon: ShoppingBag },
    ...navItems.slice(2),
    { label: progressCopy.title, to: "/progress", icon: Medal },
  ];
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { activeRole, roles, setActiveRole, signOut, profile, user } = useAuth();
  const currentRole = activeRole || "participant";
  const primaryNavigation = usePrimaryNavigationFallback(currentRole === "participant", user ? "participant" : undefined);
  const currentRoleLabel = roleLabels[currentRole]?.label || "Participant";
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const displayName = firstGivenName({
    displayName: profile?.display_name,
    fullName: profile?.full_name || user?.user_metadata?.full_name || user?.user_metadata?.name,
    username: profile?.username,
    email: user?.email,
    fallback: "You",
  });
  // The wallet hook can synthesize a zero row and profile fields are not
  // reconciled ledger evidence. Keep Wallet navigation, not unverified amounts.
  const walletStatus = webT("wallet.shellBalancesUnverified");
  const openWallet = webT("rewards.openWallet");

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  const switchRole = (role: WorkspaceRole) => {
    setActiveRole(role);
    navigate("/today");
  };

  const isActive = (to: string, desktop = false) => {
    if (desktop && to === "/discover" && ["/discover/moments", "/scenes"].some(root =>
      pathname === root || pathname.startsWith(root + "/"))) return false;
    if (to === "/today") return pathname === "/today" || pathname === "/dashboard" || pathname === "/home";
    if (to === "/demand?ask=1") return ["/demand", "/create", "/create/moment"].includes(pathname);
    if (to.includes("?")) return false;
    if (to === "/vault") return ["/vault", "/memories"].some((root) => pathname === root || pathname.startsWith(`${root}/`));
    if (to === "/discover") {
      return discoveryRoots.some((root) => pathname === root || pathname.startsWith(`${root}/`));
    }
    return pathname === to || pathname.startsWith(`${to}/`);
  };

  return (
    <div data-collapsed={collapsed} className="participant-reference-shell min-h-[100dvh] overflow-x-clip bg-[#070706] text-stone-100">
      <header className="participant-chrome-top sticky top-0 z-50 border-b border-white/10">
        <div className="mx-auto flex h-16 max-w-[1480px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <NavLink
            to="/today"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            aria-label={webT("publicHome.brandHome")}
          >
            <PromorangMark size={30} />
            <span className="participant-wordmark text-lg font-bold tracking-tight">PROMORANG</span>
          </NavLink>

          <NavLink to="/discover" className="participant-city" aria-label={localizedText("reliability.explore-value0.ff0ec92", { value0: String(city.name) })}><MapPin size={16} aria-hidden="true" /><span title={city.name}>{city.name.split(" & ")[0]}</span></NavLink>
          <nav id="participant-primary" className="hidden min-w-0 items-center gap-0.5 md:flex lg:gap-1" aria-label={webT("publicHome.mobileNavigation")}>
            <button type="button" className="participant-collapse" aria-expanded={!collapsed}
              aria-controls="participant-primary" aria-label={webT("publicHome.mobileNavigation")}
              onClick={() => setCollapsed(value => !value)}>
              <PanelLeft size={20} aria-hidden />
            </button>
            {desktopItems.map(({ label, to, icon: Icon }) => {
              const ItemLink = to === "/demand?ask=1" || to === "/discover" ? Link : NavLink;
              return <ItemLink
                title={label}
                key={to}
                to={to}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 lg:gap-2 lg:px-4",
                  isActive(to, true)
                    ? "bg-white/10 text-white"
                    : "text-stone-400 hover:bg-white/5 hover:text-white",
                )}
                aria-current={isActive(to, true) ? "page" : undefined}
              >
                {to === "/card" ? <PromoCardAccessMark className="!h-4 !w-4"/> : <Icon className="h-4 w-4" aria-hidden="true" />}
                <span className="rail-label">{label}</span>{to === "/card" ? <PromoCardNavCount/> : null}
              </ItemLink>;
            })}
          </nav>

          <div className="w-10 shrink-0 lg:min-w-[220px] lg:max-w-sm lg:flex-1 lg:px-3 xl:px-6">
            <HeaderSearchPreview className="h-10 w-10 justify-center px-0 [&>span>span]:hidden lg:h-auto lg:w-full lg:justify-between lg:px-3.5 lg:[&>span>span]:inline" />
          </div>

          <div className="flex items-center gap-1.5">
            <NavLink
              to="/wallet"
              className="hidden min-h-12 shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 transition-colors hover:border-orange-500/35 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 xl:flex"
              aria-label={`${openWallet}. ${walletStatus}`}
              data-wallet-status="header"
            >
              <Wallet className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" />
              <span className="min-w-0"><strong className="block text-xs font-semibold text-stone-100">{openWallet}</strong><span className="block text-[10px] leading-4 text-stone-300">{walletStatus}</span></span>
            </NavLink>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="hidden min-h-10 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 text-sm font-semibold text-stone-200 transition-colors hover:border-orange-500/35 hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 2xl:flex"
                  aria-label={`Switch workspace. Currently ${currentRoleLabel}`}
                >
                  <UserRound className="h-4 w-4 text-orange-400" aria-hidden="true" />
                  <span className="hidden sm:inline">{currentRoleLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-stone-500" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>{webT("dashboard.switchWorkspace")}</DropdownMenuLabel>
                {roles.map((role) => {
                  const roleInfo = roleLabels[role];
                  const RoleIcon = roleInfo?.icon || UserRound;
                  return (
                    <DropdownMenuItem key={role} onClick={() => switchRole(role)} className="flex items-center gap-3 py-3">
                      <span className="grid h-8 w-8 place-items-center rounded-lg bg-orange-500/15 text-orange-400">
                        <RoleIcon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="font-semibold">{roleInfo?.label || role}</span>
                      {role === currentRole ? <Check className="ml-auto h-4 w-4 text-orange-500" aria-hidden="true" /> : null}
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <NavLink to="/help" className="text-stone-500">{webT("dashboard.howRoleAccessWorks")}</NavLink>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <LanguageSelector tone="marketing" className="h-10 border-white/10 bg-white/[0.04] text-stone-200 hover:bg-white/[0.07]" />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="flex items-center gap-1 rounded-full p-1 transition-colors hover:bg-white/[0.07] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500" aria-label={`Open account menu for ${displayName}`}>
                  <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-orange-500 to-amber-300 text-sm font-black text-[#080808] ring-1 ring-white/20">
                    {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : (user?.email || "?").charAt(0).toUpperCase()}
                  </span>
                  <ChevronDown className="hidden h-3.5 w-3.5 text-stone-500 sm:block" aria-hidden="true" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[calc(100vw-1rem)] max-w-sm max-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-1rem)] overflow-x-hidden overflow-y-auto overscroll-contain touch-pan-y [-webkit-overflow-scrolling:touch] border-white/10 bg-[#11110f] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-stone-100 sm:w-80 sm:max-h-[min(78dvh,680px)]">
                <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-br from-orange-500 to-amber-300 font-black text-[#080808]">
                    {avatarUrl ? <img src={avatarUrl} alt="" className="h-full w-full object-cover" /> : (user?.email || "?").charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0"><p className="truncate text-sm font-bold">{displayName}</p><p className="truncate text-xs text-stone-500">{user?.email}</p></div>
                </div>

                <DropdownMenuItem asChild><NavLink to="/wallet" className="my-2 flex min-h-12 items-center gap-3 rounded-xl border border-white/10 bg-black/25 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500" aria-label={`${openWallet}. ${walletStatus}`} data-wallet-status="menu">
                  <Wallet className="h-5 w-5 shrink-0 text-orange-400" aria-hidden="true" />
                  <span className="min-w-0"><strong className="block text-sm font-semibold text-stone-100">{openWallet}</strong><span className="block text-xs leading-5 text-stone-300">{walletStatus}</span></span>
                </NavLink></DropdownMenuItem>

                <div className="2xl:hidden">
                  <DropdownMenuLabel className="sticky top-0 z-10 bg-[#11110f] py-2 text-[10px] uppercase tracking-widest text-stone-500">{webT("dashboard.switchWorkspace")}</DropdownMenuLabel>
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-1">
                    {roles.map((role) => {
                      const roleInfo = roleLabels[role];
                      const RoleIcon = roleInfo?.icon || UserRound;
                      return <DropdownMenuItem key={role} onClick={() => switchRole(role)} className="flex min-h-12 items-center gap-2.5 rounded-lg border border-transparent px-3 data-[highlighted]:border-orange-500/20 data-[highlighted]:bg-orange-500/10"><RoleIcon className="h-4 w-4 shrink-0 text-orange-400" aria-hidden="true" /><span className="truncate">{roleInfo?.label || role}</span>{role === currentRole ? <Check className="ml-auto h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" /> : null}</DropdownMenuItem>;
                    })}
                  </div>
                  <DropdownMenuSeparator className="bg-white/10" />
                </div>

                <DropdownMenuLabel className="text-[10px] uppercase tracking-widest text-stone-500">Your account</DropdownMenuLabel>
                <DropdownMenuItem asChild><NavLink to="/profile" className="flex items-center gap-2.5"><UserRound className="h-4 w-4" />{webT("how.merchantStep1Badge")}</NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/activity" className="flex items-center gap-2.5"><Bell className="h-4 w-4" />{localizedText("activity.eyebrow")}</NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/promoshare" className="flex items-center gap-2.5"><Ticket className="h-4 w-4 text-violet-400" /><span><strong className="block font-semibold">PromoShare entries</strong><span className="block text-[10px] text-stone-500">Draws, eligibility and activity</span></span></NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/growth/referrals" className="flex items-center gap-2.5"><UserRoundPlus className="h-4 w-4 text-orange-400" /><span><strong className="block font-semibold">Invite &amp; earn</strong><span className="block text-[10px] text-stone-500">Referral links and commissions</span></span></NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/progress" className="flex items-center gap-2.5"><Medal className="h-4 w-4" />{progressCopy.title}</NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/vault" className="flex items-center gap-2.5"><Archive className="h-4 w-4" />{webT("how.layer3Link3")}</NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/dashboard/settings" className="flex items-center gap-2.5"><Settings className="h-4 w-4" />{webT("lens.settings")}</NavLink></DropdownMenuItem>
                <DropdownMenuItem asChild><NavLink to="/help?intro=1" className="flex items-center gap-2.5"><BookOpen className="h-4 w-4" aria-hidden="true" />{webT("installedWelcome.review")}</NavLink></DropdownMenuItem>
                <DropdownMenuSeparator className="bg-white/10" />
                <DropdownMenuItem onClick={handleSignOut} className="flex items-center gap-2.5 text-rose-400 focus:text-rose-300"><LogOut className="h-4 w-4" />{webT("nav.signOut")}</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="min-h-[calc(100dvh-4rem)] min-w-0 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">{children}</main>

      <nav
        className="participant-chrome-bottom fixed inset-x-0 bottom-0 z-50 grid grid-cols-5 border-t border-white/10 pt-2 md:hidden"
        aria-label={webT("publicHome.mobileNavigation")}
      >
        {navItems.map(({ label, to, icon: Icon }) => (
          <PrimaryNavigationLink
            key={to}
            policy={primaryNavigation}
            navLink={to !== "/demand?ask=1" && to !== "/discover"}
            to={to}
            className={cn(
              "flex min-h-12 flex-col items-center justify-center gap-1 rounded-lg text-[11px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500",
              isActive(to) ? "text-orange-400" : "text-stone-300",
            )}
            aria-current={isActive(to) ? "page" : undefined}
          >
            <span className="relative inline-flex">{to === "/card" ? <PromoCardAccessMark className="!h-5 !w-5"/> : <Icon className="h-5 w-5" aria-hidden="true" />}{to === "/card" ? <span className="absolute -right-3 -top-1"><PromoCardNavCount/></span> : null}</span>
            {label}
          </PrimaryNavigationLink>
        ))}
      </nav>
    </div>
  );
}
