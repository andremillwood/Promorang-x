import type { Locale } from "./translations";

export const serviceCopy: Record<Locale, {
  helpTitle: string; helpDescription: string; category: string; people: string; businesses: string;
  proof: string; trust: string; guides: string; faq: string; noMatches: string;
  journey: string; support: string; details: string;
  assignment: string; pay: string; role: string; marketingRole: string; required: string;
  formTitle: string; requirements: string; failure: string; received: string;
  promoter: string; creator: string; marketing: string; promoterPay: string; creatorPay: string; marketingPay: string;
}> = {
  en: {
    helpTitle: "How can we help?", helpDescription: "Find answers, follow a guide or get support.", category: "Filter help by topic",
    people: "People", businesses: "Businesses & hosts", proof: "Attendance & proof", trust: "Trust", guides: "Step-by-step guides",
    faq: "Common questions", noMatches: "No answers match this search.", journey: "How it works", support: "Contact support", details: "Read steps",
    assignment: "Applications are reviewed for eligible assignments. Submitting does not accept a campaign or guarantee work or income.",
    pay: "How assignments are paid", role: "Explore other roles", marketingRole: "Marketing", required: "Name, location and phone are required.",
    formTitle: "Apply for this role", requirements: "Tell us where and when you can work.", failure: "Your application could not be confirmed. Check the details and try again.",
    received: "Application received for review. This is not an offer of work.",
    promoter: "Help people discover Moments locally through QR flyers and campaign links.",
    creator: "Share campaign links and clips around Moments.",
    marketing: "Help with flyer design, QR layouts, creative and campaign setup.",
    promoterPay: "Campaign terms set any eligible payments for verified actions. A scan or signup alone is not a promise of payment.",
    creatorPay: "Eligible verified actions may earn payment under approved, funded campaign terms.",
    marketingPay: "Project or performance-based assignments depend on the agreed campaign scope."
  },
  "es-419": {
    helpTitle: "¿Cómo podemos ayudarte?", helpDescription: "Encuentra respuestas, sigue una guía o solicita ayuda.", category: "Filtrar ayuda por tema",
    people: "Personas", businesses: "Negocios y anfitriones", proof: "Asistencia y pruebas", trust: "Confianza", guides: "Guías paso a paso",
    faq: "Preguntas frecuentes", noMatches: "No hay respuestas para esta búsqueda.", journey: "Cómo funciona", support: "Contactar con soporte", details: "Ver pasos",
    assignment: "Las solicitudes se revisan para asignaciones elegibles. Enviar una solicitud no acepta una campaña ni garantiza trabajo o ingresos.",
    pay: "Cómo se pagan las asignaciones", role: "Explorar otros roles", marketingRole: "Marketing", required: "El nombre, la ubicación y el teléfono son obligatorios.",
    formTitle: "Solicita este puesto", requirements: "Cuéntanos dónde y cuándo puedes trabajar.", failure: "No pudimos confirmar tu solicitud. Revisa los datos e inténtalo de nuevo.",
    received: "Solicitud recibida para revisión. No es una oferta de trabajo.",
    promoter: "Ayuda a las personas a descubrir Momentos locales con volantes QR y enlaces de campañas.",
    creator: "Comparte enlaces de campañas y clips sobre Momentos.",
    marketing: "Apoya el diseño de volantes, los códigos QR, la creatividad y la preparación de campañas.",
    promoterPay: "Las condiciones de cada campaña determinan los pagos elegibles por acciones verificadas. Un escaneo o registro no garantiza un pago.",
    creatorPay: "Las acciones verificadas elegibles pueden generar pagos de acuerdo con las condiciones aprobadas y financiadas de la campaña.",
    marketingPay: "Las asignaciones por proyecto o rendimiento dependen del alcance acordado de la campaña."
  },
  "pt-BR": {
    helpTitle: "Como podemos ajudar?", helpDescription: "Encontre respostas, siga um guia ou peça ajuda.", category: "Filtrar ajuda por assunto",
    people: "Pessoas", businesses: "Negócios e anfitriões", proof: "Presença e comprovação", trust: "Confiança", guides: "Guias passo a passo",
    faq: "Perguntas frequentes", noMatches: "Nenhuma resposta corresponde à busca.", journey: "Como funciona", support: "Contatar o suporte", details: "Ver etapas",
    assignment: "As candidaturas são analisadas para atribuições elegíveis. Enviar uma candidatura não aceita uma campanha nem garante trabalho ou renda.",
    pay: "Como as atribuições são remuneradas", role: "Explorar outras funções", marketingRole: "Marketing", required: "Nome, localização e telefone são obrigatórios.",
    formTitle: "Candidate-se a esta função", requirements: "Conte onde e quando você pode trabalhar.", failure: "Não foi possível confirmar sua candidatura. Confira os dados e tente novamente.",
    received: "Candidatura recebida para análise. Não é uma oferta de trabalho.",
    promoter: "Ajude as pessoas a descobrir Momentos locais com panfletos QR e links de campanha.",
    creator: "Compartilhe links de campanha e clipes sobre Momentos.",
    marketing: "Ajude na criação de panfletos, layouts QR, peças criativas e preparação de campanhas.",
    promoterPay: "Os termos da campanha definem pagamentos elegíveis por ações verificadas. Uma leitura de QR ou cadastro não garante pagamento.",
    creatorPay: "Ações verificadas elegíveis podem gerar pagamento conforme os termos aprovados e financiados da campanha.",
    marketingPay: "Atribuições por projeto ou desempenho dependem do escopo acordado da campanha."
  },
};
