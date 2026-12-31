import type { Locale } from "./translations";

type Item = { title: string; copy: string; action: string };
type Copy = {
  headline: string; promise: string; definition: string; returnLine: string; loopOut: string; loopBack: string; loopNote: string; businessAction: string; cardAction: string; cardTitle: string; cardCopy: string; cardCaption: string; market: string; explore: string; join: string;
  illustration: string; benefitsTitle: string; benefits: [Item, Item, Item];
  localTitle: string; localCopy: string; howTitle: string; howCopy: string; steps: [Item, Item, Item];
  howAction: string; previewAction: string; partnerTitle: string; partnerCopy: string;
  partners: [Item, Item, Item, Item, Item, Item]; closeTitle: string; closeCopy: string;
};
const en: Copy = {
  headline: "Make more of life.",
  promise: "Find things worth doing. Find your people. Unlock more from the moments you make.",
  definition: "PROMORANG connects people, local experiences and businesses so you can get more from taking part.",
  returnLine: "Put more into life. Get more out of it.", loopOut: "Put something in", loopBack: "Get something meaningful back", loopNote: "Promotion + boomerang. Share, show up or create; come back to the connections, memories or eligible benefits you actually made. Participation does not automatically earn a reward.", businessAction: "Explore business solutions",
  cardAction: "Get your PromoCard", cardTitle: "Your access to more.", cardCopy: "Your digital PromoCard brings eligible offers, reserved access and claimed benefits into one place. See what’s available and use it with participating businesses, on the terms of each offer.", cardCaption: "Founding-member card design preview. Get your digital card; physical card availability is not implied.",
  market: "Discover what’s happening in {market}.",
  explore: "Explore what’s happening",
  join: "Join PROMORANG",
  illustration: "Illustrative brand imagery",
  benefitsTitle: "Life is better when you take part.",
  benefits: [
    { title: "Discover more", copy: "Find events, places and experiences that speak to you, from everyday discoveries to nights worth remembering.", action: "Explore experiences" },
    { title: "Find your people", copy: "Follow shared interests, find your Scene and make plans with your Crew.", action: "Explore Scenes" },
    { title: "Get more access", copy: "Find eligible offers and access, and keep what you claim in your digital PromoCard.", action: "Discover PromoCard" },
  ],
  localTitle: "Your city. Your next moment.",
  localCopy: "Start here in {market}. Explore current listings, discover places, or tell us what you’d like to do next.",
  howTitle: "From discovery to something more.",
  howCopy: "Make everyday plans part of something bigger.",
  steps: [
    { title: "Discover", copy: "Find a Moment, place, Scene or offer that fits your interests.", action: "Find something to do" },
    { title: "Participate", copy: "Make a plan, share an invitation through The Link, or claim access where available.", action: "Explore opportunities" },
    { title: "Keep what matters", copy: "Use eligible access through PromoCard and return to the things you’ve collected or kept.", action: "Meet PromoCard" },
  ],
  howAction: "See how PROMORANG works",
  previewAction: "See the interactive product preview",
  partnerTitle: "Good things happen when people show up.",
  partnerCopy: "PROMORANG gives the people behind local culture and commerce a way to reach, involve and learn from their communities.",
  partners: [
    { title: "Host an experience", copy: "Create a Moment, invite people, and learn from verified participation.", action: "For hosts" },
    { title: "Welcome new customers", copy: "Create eligible offers, reach people and learn from verified redemptions.", action: "For merchants" },
    { title: "Turn influence into action", copy: "Share experiences, build audiences and track attributable actions.", action: "For creators" },
    { title: "Activate your brand", copy: "Give the right people a reason to take part in your campaign.", action: "For brands" },
    { title: "Bring communities together", copy: "Connect people through shared interests, Crews and Moments.", action: "For communities" },
    { title: "Deliver more for clients", copy: "Plan, distribute and review campaigns with role-specific tools.", action: "For agencies" },
  ],
  closeTitle: "More life starts here.",
  closeCopy: "Find something worth doing today. Come back for the people, places and experiences you care about.",
};

const es: Copy = {
  headline: "Disfruta más de la vida.",
  promise: "Encuentra planes que valgan la pena. Encuentra a tu gente. Disfruta más de cada momento.",
  definition: "PROMORANG conecta personas, experiencias locales y negocios para que disfrutes más al participar.",
  returnLine: "Aporta más a la vida. Recibe más de ella.", loopOut: "Aporta algo", loopBack: "Recibe algo significativo", loopNote: "Promoción + búmeran. Comparte, participa o crea; vuelve a las conexiones, recuerdos o beneficios elegibles que realmente obtuviste. Participar no garantiza una recompensa.", businessAction: "Explorar soluciones para negocios",
  cardAction: "Obtén tu PromoCard", cardTitle: "Tu acceso a más.", cardCopy: "Tu PromoCard digital reúne ofertas elegibles, accesos reservados y beneficios reclamados en un solo lugar. Consulta lo disponible y úsalo con los negocios participantes según las condiciones de cada oferta.", cardCaption: "Vista previa del diseño de tarjeta de miembro fundador. Obtén la tarjeta digital; no implica disponibilidad física.",
  market: "Descubre qué está pasando en {market}.",
  explore: "Explora lo que está pasando",
  join: "Únete a PROMORANG",
  illustration: "Imagen ilustrativa de marca",
  benefitsTitle: "La vida es mejor cuando participas.",
  benefits: [
    { title: "Descubre más", copy: "Encuentra eventos, lugares y experiencias que te inspiren, desde planes cotidianos hasta noches memorables.", action: "Explorar experiencias" },
    { title: "Encuentra a tu gente", copy: "Sigue intereses compartidos, descubre tu Scene y haz planes con tu Crew.", action: "Explorar Scenes" },
    { title: "Accede a más", copy: "Encuentra ofertas y accesos elegibles y guarda lo que reclames en tu PromoCard digital.", action: "Descubrir PromoCard" },
  ],
  localTitle: "Tu ciudad. Tu próximo momento.",
  localCopy: "Comienza en {market}. Explora las publicaciones actuales, descubre lugares o cuéntanos qué te gustaría hacer.",
  howTitle: "Del descubrimiento a algo más.",
  howCopy: "Haz que tus planes sean parte de algo más grande.",
  steps: [
    { title: "Descubre", copy: "Encuentra un Moment, lugar, Scene u oferta que se ajuste a tus intereses.", action: "Encuentra un plan" },
    { title: "Participa", copy: "Haz un plan, comparte una invitación con The Link o solicita acceso cuando esté disponible.", action: "Explorar oportunidades" },
    { title: "Conserva lo importante", copy: "Usa el acceso elegible con PromoCard y vuelve a lo que hayas coleccionado o guardado.", action: "Conoce PromoCard" },
  ],
  howAction: "Cómo funciona PROMORANG",
  previewAction: "Ver la vista previa interactiva",
  partnerTitle: "Lo bueno ocurre cuando la gente participa.",
  partnerCopy: "PROMORANG permite a quienes impulsan la cultura y el comercio local llegar a sus comunidades, involucrarlas y aprender de ellas.",
  partners: [
    { title: "Organiza una experiencia", copy: "Crea un Moment, invita personas y gestiona la participación real.", action: "Para anfitriones" },
    { title: "Recibe nuevos clientes", copy: "Crea ofertas elegibles, llega a las personas y registra canjes verificados.", action: "Para comercios" },
    { title: "Convierte influencia en acción", copy: "Comparte experiencias, crea audiencias y mide acciones atribuibles.", action: "Para creadores" },
    { title: "Activa tu marca", copy: "Dale a las personas adecuadas una razón para participar en tu campaña.", action: "Para marcas" },
    { title: "Reúne comunidades", copy: "Conecta a personas mediante intereses compartidos, Crews y Moments.", action: "Para comunidades" },
    { title: "Ofrece más a tus clientes", copy: "Planifica, distribuye y revisa campañas con herramientas para cada rol.", action: "Para agencias" },
  ],
  closeTitle: "Aquí empieza una vida más plena.",
  closeCopy: "Encuentra un plan que valga la pena hoy. Vuelve por las personas, lugares y experiencias que te importan.",
};

const pt: Copy = {
  headline: "Aproveite mais a vida.",
  promise: "Encontre o que vale a pena fazer. Encontre sua turma. Aproveite mais cada momento.",
  definition: "O PROMORANG conecta pessoas, experiências locais e negócios para você aproveitar mais ao participar.",
  returnLine: "Coloque mais na vida. Receba mais dela.", loopOut: "Contribua com algo", loopBack: "Receba algo significativo", loopNote: "Promoção + bumerangue. Compartilhe, participe ou crie; volte às conexões, memórias ou benefícios elegíveis que você realmente obteve. Participar não garante uma recompensa.", businessAction: "Explorar soluções para negócios",
  cardAction: "Obtenha seu PromoCard", cardTitle: "Seu acesso a mais.", cardCopy: "Seu PromoCard digital reúne ofertas elegíveis, acessos reservados e benefícios resgatados em um só lugar. Veja o que está disponível e use nos negócios participantes conforme os termos de cada oferta.", cardCaption: "Prévia do design do cartão de membro fundador. Obtenha o cartão digital; não implica disponibilidade física.",
  market: "Descubra o que está acontecendo em {market}.",
  explore: "Explore o que está acontecendo",
  join: "Participe do PROMORANG",
  illustration: "Imagem ilustrativa da marca",
  benefitsTitle: "A vida é melhor quando você participa.",
  benefits: [
    { title: "Descubra mais", copy: "Encontre eventos, lugares e experiências que combinam com você, de descobertas do dia a dia a noites memoráveis.", action: "Explorar experiências" },
    { title: "Encontre sua turma", copy: "Acompanhe interesses em comum, descubra sua Scene e faça planos com sua Crew.", action: "Explorar Scenes" },
    { title: "Tenha mais acesso", copy: "Encontre ofertas e acessos elegíveis e guarde o que resgatar no seu PromoCard digital.", action: "Descobrir PromoCard" },
  ],
  localTitle: "Sua cidade. Seu próximo momento.",
  localCopy: "Comece em {market}. Explore as publicações atuais, descubra lugares ou conte o que gostaria de fazer.",
  howTitle: "Da descoberta a algo mais.",
  howCopy: "Faça dos seus planos parte de algo maior.",
  steps: [
    { title: "Descubra", copy: "Encontre um Moment, lugar, Scene ou oferta que combine com seus interesses.", action: "Encontre algo para fazer" },
    { title: "Participe", copy: "Faça um plano, compartilhe um convite pelo The Link ou solicite acesso quando disponível.", action: "Explorar oportunidades" },
    { title: "Guarde o que importa", copy: "Use o acesso elegível pelo PromoCard e volte ao que você colecionou ou guardou.", action: "Conheça PromoCard" },
  ],
  howAction: "Veja como o PROMORANG funciona",
  previewAction: "Veja a demonstração interativa",
  partnerTitle: "Coisas boas acontecem quando as pessoas participam.",
  partnerCopy: "O PROMORANG permite que quem movimenta a cultura e o comércio local alcance, envolva e aprenda com suas comunidades.",
  partners: [
    { title: "Realize uma experiência", copy: "Crie um Moment, convide pessoas e gerencie a participação real.", action: "Para anfitriões" },
    { title: "Receba novos clientes", copy: "Crie ofertas elegíveis, alcance pessoas e registre resgates verificados.", action: "Para comerciantes" },
    { title: "Transforme influência em ação", copy: "Compartilhe experiências, desenvolva seu público e acompanhe ações atribuíveis.", action: "Para criadores" },
    { title: "Ative sua marca", copy: "Dê às pessoas certas um motivo para participar da sua campanha.", action: "Para marcas" },
    { title: "Reúna comunidades", copy: "Conecte pessoas por interesses em comum, Crews e Moments.", action: "Para comunidades" },
    { title: "Entregue mais aos clientes", copy: "Planeje, distribua e revise campanhas com ferramentas para cada função.", action: "Para agências" },
  ],
  closeTitle: "Uma vida mais plena começa aqui.",
  closeCopy: "Encontre algo que vale a pena fazer hoje. Volte pelas pessoas, lugares e experiências que importam para você.",
};
export const publicAcquisitionCopy: Record<Locale, Copy> = { en, "es-419": es, "pt-BR": pt };
export const publicAcquisitionJoinHref = "/auth?mode=signup&role=participant&next=/card";
