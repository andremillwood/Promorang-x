// Shared by the static snapshot generator and hydrated React SEO.
// Translation eligibility is evidence-based, not implied by a route prefix.
const localizedMetadata = {
  es: {
    "/discover": ["Descubre qué sucede a tu alrededor", "Explora Momentos, Escenas, lugares y relatos de creadores locales en Promorang."],
    "/discover/moments": ["Descubre Momentos locales", "Encuentra próximos eventos y experiencias reales en Promorang."],
    "/discover/venues": ["Descubre lugares locales", "Explora lugares y los Momentos que suceden en ellos."],
    "/discover/content": ["Descubre historias locales", "Explora historias de creadores conectadas con Momentos y lugares reales."],
    "/scenes": ["Escenas de Promorang — Encuentra tu gente", "Encuentra las personas, lugares y rituales que se sienten como tu mundo."],
  },
  pt: {
    "/discover": ["Descubra o que acontece ao seu redor", "Explore Momentos, Cenas, lugares e histórias de criadores locais na Promorang."],
    "/discover/moments": ["Descubra Momentos locais", "Encontre próximos eventos e experiências reais na Promorang."],
    "/discover/venues": ["Descubra locais próximos", "Explore locais e os Momentos que acontecem neles."],
    "/discover/content": ["Descubra histórias locais", "Explore histórias de criadores conectadas a Momentos e lugares reais."],
    "/scenes": ["Cenas da Promorang — Encontre sua comunidade", "Encontre pessoas, lugares e rituais que combinam com o seu mundo."],
  },
};
Object.assign(localizedMetadata.es, {
  "/locations": ["Todos los destinos", "Consulta Moments, lugares y comunidades por país o ciudad."],
  "/": ["Eventos, comercios locales y ofertas", "Descubre eventos, lugares, productos, experiencias y ofertas en Promorang."],
  "/for-merchants": ["Captación de clientes, reservas y prospectos", "Crea ofertas, gestiona reservas y promociona productos a clientes locales."],
  "/for-brands": ["Activaciones de marca, muestras y patrocinio", "Planifica campañas basadas en acciones y participación de clientes."],
  "/hosting": ["Entradas, reservas y gestión de invitados", "Crea eventos, establece condiciones de acceso y gestiona reservas."],
  "/shop": ["Productos, servicios y experiencias locales", "Explora productos y servicios de comercios locales."],
  "/brands": ["Directorio de Marcas", "Descubre marcas asociadas con momentos públicos, activaciones y campañas de creadores en Promorang."],
  "/contact": ["Ponte en contacto", "¿Tienes preguntas sobre Momentos o alianzas? Nos encantará saber de ti."],
  "/shop/category/products": ["Compra productos locales", "Explora productos, servicios y experiencias de comercios locales en Promorang."],
  "/shop/category/services": ["Reserva servicios locales", "Explora productos, servicios y experiencias de comercios locales en Promorang."],
});
Object.assign(localizedMetadata.pt, {
  "/locations": ["Todos os destinos", "Veja Moments, lugares e comunidades por país ou cidade."],
  "/": ["Eventos, negócios locais e ofertas", "Descubra eventos, lugares, produtos, experiências e ofertas na Promorang."],
  "/for-merchants": ["Aquisição de clientes, reservas e contatos", "Crie ofertas, gerencie reservas e promova produtos para clientes locais."],
  "/for-brands": ["Ativações de marca, experimentação e patrocínio", "Planeje campanhas baseadas em ações e participação de clientes."],
  "/hosting": ["Ingressos, reservas e gestão de convidados", "Crie eventos, defina condições de acesso e gerencie reservas."],
  "/shop": ["Produtos, serviços e experiências locais", "Explore produtos e serviços de negócios locais."],
  "/brands": ["Diretório de Marcas", "Descubra marcas associadas a momentos públicos, ativações e campanhas de criadores no Promorang."],
  "/contact": ["Entre em contato", "Tem dúvidas sobre Momentos ou parcerias? Queremos ouvir você."],
  "/shop/category/products": ["Compre produtos locais", "Explore produtos, serviços e experiências de negócios locais na Promorang."],
  "/shop/category/services": ["Reserve serviços locais", "Explore produtos, serviços e experiências de negócios locais na Promorang."],
});

const aliases = {
  "/explore": "/discover",
  "/explore/moments": "/discover/moments",
  "/explore/venues": "/discover/venues",
  "/explore/content": "/discover/content",
  "/explore/rewards": "/discover/rewards",
  "/venues/ac-marriot-hotel-ff1b2ea5": "/venues/ac-marriott-hotel-3e96489d",
  "/campaigns/aftrhrs": "/aftrhrs",
};
export function seoCanonicalPath(path) {
  const base = (path || "/").replace(/^\/(?:es(?:-419)?|pt(?:-br)?)(?=\/|$)/i, "") || "/";
  const trimmed = base.replace(/\/+$/, "") || "/";
  return aliases[trimmed] || trimmed;
}
export function seoTranslatedMetadata(path, locale) {
  const key = locale === "es-419" || locale === "es" ? "es" : locale === "pt-BR" || locale === "pt" ? "pt" : null;
  return key ? localizedMetadata[key][seoCanonicalPath(path)] : undefined;
}
export function seoEquivalentLocales(path) {
  return ["en", "es-419", "pt-BR"].filter(locale =>
    locale === "en" || Boolean(seoTranslatedMetadata(path, locale))
  );
}
export function isSourceOnlySeo(path) {
  const p = seoCanonicalPath(path);
  // Source-authored detail descriptions, English city-market narrative,
  // and explicitly English static product guides are not translated snapshots.
  return /^\/(?:moments|venues|scenes|discoveries)\/[^/]+$/.test(p)
    || /^\/guides(?:\/[^/]+)?$/.test(p)
    || /^\/locations\/[^/]+(?:\/[^/]+)?$/.test(p)
    || /^\/shop\/(?!category\/|cart$)[^/]+$/.test(p)
    || ["/help", "/creators", "/pricing", "/what-is-promorang", "/how-it-works", "/aftrhrs", "/academy", "/playbooks", "/business/start", "/promopush/info"].includes(p);
}
export function seoDocumentLocale(path, requested) {
  if (isSourceOnlySeo(path)) return "en";
  return requested;
}
