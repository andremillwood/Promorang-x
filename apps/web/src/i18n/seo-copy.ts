import { localeFromPath } from "./locale-routing";
import type { Locale } from "./translations";

const en = {
  momentUnavailable: "Moment unavailable", browseCurrent: "Browse current events and experiences.",
  eventNotFound: "Event not found", venueNotFound: "Venue not found", browsePlaces: "Discover other local places.",
  pageNotFound: "Page not found", pageNotFoundDescription: "The requested page is unavailable. Explore Promorang instead.",
  listingUnavailable: "Listing unavailable", browseShop: "Browse other local products and services.",
  shopTitle: "Shop local products, services and experiences", productsTitle: "Shop local products", servicesTitle: "Book local services",
  shopDescription: "Explore products, services and experiences from local merchants on Promorang.",
  listingDescription: "Explore this listing on Promorang.",
  brandsTitle: "Brand activations, product sampling and sponsorships", merchantsTitle: "Customer acquisition, bookings and leads for merchants",
  hostingTitle: "Event ticketing, RSVPs and guest management",
  locationTitle: "Events, places & things to do in {location}",
  locationDescription: "Find events, explore local places and discover experiences and communities in {location}.",
  exploreJamaica: "Explore Jamaica", exploreKingston: "Explore Kingston", organizers: "Event Organizers", communities: "For Communities",
};
const copy: Record<Locale, typeof en> = {
  en,
  "es-419": {
    momentUnavailable: "Momento no disponible", browseCurrent: "Explora eventos y experiencias actuales.",
    eventNotFound: "Evento no encontrado", venueNotFound: "Lugar no encontrado", browsePlaces: "Descubre otros lugares locales.",
    pageNotFound: "Página no encontrada", pageNotFoundDescription: "La página solicitada no está disponible. Explora Promorang.",
    listingUnavailable: "Oferta no disponible", browseShop: "Explora otros productos y servicios locales.",
    shopTitle: "Productos, servicios y experiencias locales", productsTitle: "Compra productos locales", servicesTitle: "Reserva servicios locales",
    shopDescription: "Explora productos, servicios y experiencias de comercios locales en Promorang.",
    listingDescription: "Explora esta oferta en Promorang.",
    brandsTitle: "Activaciones de marca, pruebas de productos y patrocinios", merchantsTitle: "Captación de clientes, reservas y contactos para comercios",
    hostingTitle: "Entradas, reservas y gestión de invitados",
    locationTitle: "Eventos, lugares y actividades en {location}",
    locationDescription: "Encuentra eventos, explora lugares y descubre experiencias y comunidades en {location}.",
    exploreJamaica: "Explora Jamaica", exploreKingston: "Explora Kingston", organizers: "Organizadores de eventos", communities: "Para comunidades",
  },
  "pt-BR": {
    momentUnavailable: "Momento indisponível", browseCurrent: "Explore eventos e experiências atuais.",
    eventNotFound: "Evento não encontrado", venueNotFound: "Local não encontrado", browsePlaces: "Descubra outros locais.",
    pageNotFound: "Página não encontrada", pageNotFoundDescription: "A página solicitada está indisponível. Explore a Promorang.",
    listingUnavailable: "Oferta indisponível", browseShop: "Explore outros produtos e serviços locais.",
    shopTitle: "Produtos, serviços e experiências locais", productsTitle: "Compre produtos locais", servicesTitle: "Reserve serviços locais",
    shopDescription: "Explore produtos, serviços e experiências de negócios locais na Promorang.",
    listingDescription: "Explore esta oferta na Promorang.",
    brandsTitle: "Ativações de marca, experimentação de produtos e patrocínios", merchantsTitle: "Aquisição de clientes, reservas e contatos para negócios",
    hostingTitle: "Ingressos, reservas e gestão de convidados",
    locationTitle: "Eventos, lugares e atividades em {location}",
    locationDescription: "Encontre eventos, explore locais e descubra experiências e comunidades em {location}.",
    exploreJamaica: "Explore a Jamaica", exploreKingston: "Explore Kingston", organizers: "Organizadores de eventos", communities: "Para comunidades",
  },
};

export function seoText(key: keyof typeof en, location?: string) {
  const locale = typeof window === "undefined" ? "en" : localeFromPath(window.location.pathname) || "en";
  return copy[locale][key].replace("{location}", location || "");
}
