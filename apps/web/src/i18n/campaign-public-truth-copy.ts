import type { Locale } from './translations';
type Card = { title: string; summary: string; action: string };
type Copy = {
  archived: string; planning: string; all: string;
  sprint: Card; season: Card; studio: Card;
  roles: Record<'guest'|'merchant'|'creator'|'host'|'brand', Card>;
};
export const campaignPublicTruthCopy: Record<Locale, Copy> = {
 en: {
  archived: "Not an active campaign",
  planning: "Planning tools, not predictions",
  all: "Explore your options",
  sprint: {title:"Referral sprint",summary:"There is no verified active sprint or prize allocation on this page. Review your account for recorded referrals and any eligible benefits.",action:"Review your referrals"},
  season: {title:"Season showcase",summary:"This page does not confirm live competitions, funded budgets, selected creators or payouts. Explore current creator opportunities instead.",action:"Explore creator opportunities"},
  studio: {title:"Plan for what matters.",summary:"Choose a goal and explore the steps to take. The tools help you plan, not forecast revenue or guarantee access, earnings or results.",action:"Explore the participation guide"},
  roles:{
   guest:{title:"Find experiences",summary:"Discover Moments and offers with stated access terms.",action:"Explore Moments"},
   merchant:{title:"Invite customers",summary:"Plan a visit or purchase opportunity and define how to verify it.",action:"Plan a merchant opportunity"},
   creator:{title:"Plan your contribution",summary:"Set out your audience, format and proof of delivery.",action:"Plan a creator brief"},
   host:{title:"Shape an experience",summary:"Outline an event, audience and access terms.",action:"Plan a Moment"},
   brand:{title:"Plan a campaign",summary:"Connect a campaign goal with a measurable action.",action:"Plan a brand brief"}
  }
 },
 "es-419":{
  archived:"No es una campaña activa",planning:"Herramientas de planificación, no predicciones",all:"Explora tus opciones",
  sprint:{title:"Sprint de referidos",summary:"Esta página no confirma un sprint activo ni premios asignados. Consulta los referidos registrados y cualquier beneficio elegible en tu cuenta.",action:"Consulta tus referidos"},
  season:{title:"Muestra de temporadas",summary:"Esta página no confirma competencias activas, presupuestos financiados, creadores seleccionados ni pagos. Explora oportunidades actuales para creadores.",action:"Explora oportunidades para creadores"},
  studio:{title:"Planifica lo que importa.",summary:"Elige un objetivo y explora los pasos a seguir. Las herramientas ayudan a planificar, no a predecir ingresos ni garantizar acceso, ganancias o resultados.",action:"Explora la guía de participación"},
  roles:{
   guest:{title:"Encuentra experiencias",summary:"Descubre Moments y ofertas con condiciones de acceso claras.",action:"Explora Moments"},
   merchant:{title:"Invita a clientes",summary:"Planifica una visita o compra y define cómo verificarla.",action:"Planifica una oportunidad comercial"},
   creator:{title:"Planifica tu contribución",summary:"Define tu público, formato y prueba de entrega.",action:"Planifica un brief creativo"},
   host:{title:"Diseña una experiencia",summary:"Define un evento, su público y condiciones de acceso.",action:"Planifica un Moment"},
   brand:{title:"Planifica una campaña",summary:"Conecta un objetivo con una acción medible.",action:"Planifica un brief de marca"}
  }
 },
 "pt-BR":{
  archived:"Não é uma campanha ativa",planning:"Ferramentas de planejamento, não previsões",all:"Explore suas opções",
  sprint:{title:"Desafio de indicações",summary:"Esta página não confirma um desafio ativo nem prêmios alocados. Confira as indicações registradas e eventuais benefícios elegíveis na sua conta.",action:"Confira suas indicações"},
  season:{title:"Mostra de temporadas",summary:"Esta página não confirma competições ativas, orçamentos financiados, criadores selecionados ou pagamentos. Explore oportunidades atuais para criadores.",action:"Explore oportunidades para criadores"},
  studio:{title:"Planeje o que importa.",summary:"Escolha um objetivo e explore os próximos passos. As ferramentas ajudam a planejar, não a prever receita nem garantir acesso, ganhos ou resultados.",action:"Explore o guia de participação"},
  roles:{
   guest:{title:"Encontre experiências",summary:"Descubra Moments e ofertas com condições de acesso claras.",action:"Explore Moments"},
   merchant:{title:"Convide clientes",summary:"Planeje uma visita ou compra e defina como verificá-la.",action:"Planeje uma oportunidade comercial"},
   creator:{title:"Planeje sua contribuição",summary:"Defina seu público, formato e comprovantes de entrega.",action:"Planeje um briefing criativo"},
   host:{title:"Crie uma experiência",summary:"Defina um evento, público e condições de acesso.",action:"Planeje um Moment"},
   brand:{title:"Planeje uma campanha",summary:"Conecte um objetivo a uma ação mensurável.",action:"Planeje um briefing de marca"}
  }
 }
};
