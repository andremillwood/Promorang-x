import { translate } from "@/i18n/I18nContext";
import { localizeLens, type Translate } from "@/i18n/localize";
import {
  Activity,
  Briefcase,
  Compass,
  CreditCard,
  Gift,
  Home,
  MapPin,
  Package,
  Plus,
  Share2,
  Radio,
  Settings,
  Sparkles,
  Store,
  Users,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import {
  getStakeholderLens,
  type StakeholderNavRole,
  type StakeholderObjectId,
} from "@promorang/shared";

export type StakeholderNavItem = {
  icon: LucideIcon;
  label: string;
  href: string;
  experimental?: boolean;
  group?: "primary" | "growth" | "manage" | "utility";
  accent?: boolean;
};

const OBJECT_ICONS: Record<StakeholderObjectId, LucideIcon> = {
  today: Home,
  world: Compass,
  activity: Activity,
  putIn: Plus,
  promoCard: CreditCard,
};

const PUT_IN_ICONS: Partial<Record<StakeholderNavRole, LucideIcon>> = {
  participant: Sparkles,
  creator: Briefcase,
  host: Plus,
  merchant: Package,
  brand: Package,
  agency: Briefcase,
  promoter: Share2,
  marketing: Package,
};

const EXTRA_ICONS: Record<string, LucideIcon> = {
  "/people": Users,
  "/demand": Compass,
  "/wallet": WalletCards,
  "/dashboard/settings": Settings,
  "/dashboard?view=studio": Store,
  "/dashboard?view=studio&tab=storefront": Store,
  "/dashboard?view=studio&tab=redemptions": Gift,
  "/dashboard?view=studio&tab=clients": Briefcase,
  "/staff/scanner": Gift,
  "/organizer/check-ins": Activity,
  "/stock": Gift,
  "/dashboard/venues/add": MapPin,
  "/create/campaign": Briefcase,
  "/content-drops": Radio,
};

export function stakeholderNavItems(role: StakeholderNavRole, t: Translate = translate): StakeholderNavItem[] {
  const lens = localizeLens(getStakeholderLens(role), t);
  const operator = role !== "participant" && role !== "admin";
  const taskLabel = role === "creator" ? t("people.opportunities") :
    role === "host" ? t("dashboard.create") :
    role === "agency" ? t("web.campaigns") :
    role === "promoter" ? t("common.share") : t("people.inventory");
  const primary = lens.destinations.map((item) => ({
    icon: item.id === "putIn" ? PUT_IN_ICONS[lens.role] || Plus : OBJECT_ICONS[item.id],
    label: operator && item.id === "world" ? t("publicNav.discover") :
      operator && item.id === "activity" ? t("people.activity") :
      operator && item.id === "putIn" ? taskLabel : item.label,
    href: item.href,
    group: "primary" as const,
    accent: item.accent,
  }));
  const extras = lens.extras.map((item) => ({
    icon: EXTRA_ICONS[item.href] || Settings,
    label: item.label,
    href: item.href,
    group: item.group,
  }));
  return [...primary, ...extras];
}

export function stakeholderMobileNav(role: StakeholderNavRole, t: Translate = translate): StakeholderNavItem[] {
  return stakeholderNavItems(role, t).filter((item) => item.group === "primary")
    .map(item=>role==="creator"&&item.href==="/earn"?{...item,label:t("people.work")}:item);
}
