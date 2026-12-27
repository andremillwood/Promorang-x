import type { Locale } from "./translations";
const en = { heading: "Discover", copy: "Events, places and local offers.", opportunities: "Offers and opportunities" };
export const desktopHomeCopy: Record<Locale, typeof en> = {
    en,
    "es-419": { heading: "Explora", copy: "Eventos, lugares y ofertas locales.", opportunities: "Ofertas y oportunidades" },
    "pt-BR": { heading: "Explore", copy: "Eventos, lugares e ofertas locais.", opportunities: "Ofertas e oportunidades" },
};
