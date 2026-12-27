import type { Locale, TranslationKey } from "./translations";
const en = { brandHeading: "Make more of life.", marketCopy: "Find events, places and offers in {market}.", menu: "{section} menu", opportunities: "Offers and opportunities" };
export const desktopHomeCopy: Record<Locale, typeof en> = {
    en,
    "es-419": { brandHeading: "Disfruta más de la vida.", marketCopy: "Encuentra eventos, lugares y ofertas en {market}.", menu: "Menú de {section}", opportunities: "Ofertas y oportunidades" },
    "pt-BR": { brandHeading: "Aproveite mais a vida.", marketCopy: "Encontre eventos, lugares e ofertas em {market}.", menu: "Menu de {section}", opportunities: "Ofertas e oportunidades" },
};

export const desktopNavGroups: {label: TranslationKey; href: string; items?: [TranslationKey,string][]}[] = [
    {label:"publicNav.discover",href:"/discover",items:[["publicNav.discover","/discover"],["publicNav.moments","/live"],["publicHome.filterScenes","/scenes"],["hosts.catCreators","/creators"],["nav.howItWorks","/how-it-works"]]},
    {label:"publicNav.shop",href:"/shop",items:[["shopEntry.browse","/shop"],["shopEntry.products","/shop/category/products"],["shopEntry.services","/shop/category/services"]]},
    {label:"publicNav.moments",href:"/discover?tab=moments"},
    {label:"publicNav.perks",href:"/discover?tab=perks",items:[["publicNav.perks","/discover?tab=perks"],["economy.navPromoShare","/promoshare"],["homeValue.open","/card"]]},
    {label:"publicNav.business",href:"/solutions",items:[["publicNav.business","/solutions"],["nav.hostMoment","/hosting"],["nav.forMerchants","/for-merchants"],["nav.forCreators","/for-creators"],["nav.forBrands","/for-brands"],["homeIntro.communities","/for-communities"],["homeIntro.agencies","/for-agencies"],["nav.pricingPlans","/pricing"]]},
  ];
