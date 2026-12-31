import type { Locale } from "./translations";

type Role = "host" | "creator" | "community" | "agency" | "enterprise" | "cause" | "merchant" | "brand";
type Copy = { roles:Record<Role,readonly [string,string]>; sequence:Record<Exclude<Role,"merchant"|"brand">,readonly [string,string,string]>; learn:string; more:string; card:string; requests:string; };
const en: Copy = {
  roles:{
    host:["Bring people together.","Create events, manage RSVPs and confirm attendance."],
    creator:["Turn attention into action.","Publish content, invite people and track attributed responses."],
    community:["Give your people a home.","Plan shared experiences and see who takes part."],
    agency:["Make campaigns count.","Coordinate client campaigns and track confirmed outcomes."],
    enterprise:["Connect teams to results.","Coordinate local campaigns with shared approvals and reporting."],
    cause:["Move people to action.","Organize participation around real community needs."],
    merchant:["Give them a reason to return.","Create targeted offers, bookings and coupons."],
    brand:["Let people experience your brand.","Plan product trials and track confirmed participation."],
  },
  sequence:{host:["Listen","Host","Confirm"],creator:["Listen","Publish","Track"],community:["Connect","Plan","Review"],agency:["Listen","Campaign","Measure"],enterprise:["Compare","Coordinate","Review"],cause:["Listen","Organize","Verify"]},
  learn:"See the steps",
  more:"More resources and terms",
  card:"Eligible access, offers and benefits in one place.",
  requests:"Public requests",
};
const es:Copy = {
  roles:{
    host:["Reúne a las personas.","Crea eventos, gestiona reservas y confirma la asistencia."],
    creator:["Convierte atención en acción.","Publica contenido, invita y sigue respuestas atribuidas."],
    community:["Dale un hogar a tu comunidad.","Organiza experiencias y consulta quién participa."],
    agency:["Haz que tus campañas cuenten.","Coordina campañas y sigue resultados confirmados."],
    enterprise:["Conecta equipos con resultados.","Coordina campañas locales con aprobaciones e informes compartidos."],
    cause:["Moviliza a las personas.","Organiza la participación en torno a necesidades reales."],
    merchant:["Dales motivos para volver.","Crea ofertas, reservas y cupones específicos."],
    brand:["Haz que vivan tu marca.","Planea pruebas de producto y mide participación confirmada."],
  },
  sequence:{host:["Escucha","Organiza","Confirma"],creator:["Escucha","Publica","Mide"],community:["Conecta","Planea","Revisa"],agency:["Escucha","Campaña","Mide"],enterprise:["Compara","Coordina","Revisa"],cause:["Escucha","Organiza","Verifica"]},learn:"Ver los pasos",more:"Más recursos y condiciones",card:"Accesos, ofertas y beneficios elegibles en un solo lugar.",requests:"Solicitudes públicas",
};
const pt:Copy = {
  roles:{
    host:["Reúna as pessoas.","Crie eventos, gerencie reservas e confirme a presença."],
    creator:["Transforme atenção em ação.","Publique conteúdo, convide e acompanhe respostas atribuídas."],
    community:["Dê um lar à sua comunidade.","Planeje experiências e veja quem participa."],
    agency:["Faça suas campanhas valerem.","Coordene campanhas e acompanhe resultados confirmados."],
    enterprise:["Conecte equipes a resultados.","Coordene campanhas locais com aprovações e relatórios compartilhados."],
    cause:["Mobilize as pessoas.","Organize a participação em torno de necessidades reais."],
    merchant:["Dê motivos para voltar.","Crie ofertas, reservas e cupons específicos."],
    brand:["Deixe as pessoas viverem sua marca.","Planeje testes de produto e acompanhe participação confirmada."],
  },
  sequence:{host:["Ouça","Organize","Confirme"],creator:["Ouça","Publique","Meça"],community:["Conecte","Planeje","Revise"],agency:["Ouça","Campanha","Meça"],enterprise:["Compare","Coordene","Revise"],cause:["Ouça","Organize","Verifique"]},learn:"Veja as etapas",more:"Mais recursos e termos",card:"Acessos, ofertas e benefícios elegíveis em um só lugar.",requests:"Pedidos públicos",
};
export function stakeholderEditorialCopy(locale:Locale){return locale==="es-419"?es:locale==="pt-BR"?pt:en}
export function stakeholderEditorialHeadline(locale:Locale, role:Role){return stakeholderEditorialCopy(locale).roles[role][0]}
