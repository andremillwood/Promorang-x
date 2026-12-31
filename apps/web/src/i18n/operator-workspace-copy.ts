import type { StakeholderNavRole } from "@promorang/shared";
type Action = {primary:string;tools:string[]};
type RoleCopy = {purpose:string;first:string;detail:string;action:string;tools:string[]};
type Copy = {next:string;tools:string;loading:string;unavailable:string;help:string;roles:Record<StakeholderNavRole,RoleCopy>};
export const operatorWorkspaceActions: Record<StakeholderNavRole,Action> = {
 participant:{primary:"/discover",tools:["/card","/demand"]},
 creator:{primary:"/earn",tools:["/content-drops","/activity","/dashboard?view=studio","/promopush/creator"]},
 host:{primary:"/create/moment",tools:["/organizer/check-ins","/happened","/dashboard?view=studio"]},
 merchant:{primary:"/stock",tools:["/dashboard?view=studio&tab=storefront","/staff/scanner","/happened"]},
 brand:{primary:"/create/campaign",tools:["/dashboard?view=studio","/demand","/happened"]},
 agency:{primary:"/dashboard?view=studio&tab=clients",tools:["/create/campaign","/happened","/demand"]},
 promoter:{primary:"/earn",tools:["/give","/happened","/growth/referrals","/promopush/promoter"]},
 marketing:{primary:"/create/campaign",tools:["/demand","/happened","/stock","/promopush?tab=track"]},
 admin:{primary:"/admin?tab=command",tools:["/admin?tab=users","/admin?tab=moments","/admin?tab=overview"]},
};
const en:Copy = {
 next:"Start here",tools:"Your tools",loading:"Checking workspace activity…",unavailable:"Workspace activity is unavailable. You can still open the tools.",help:"Help and guides",roles:{
 participant:{purpose:"Find experiences and access.",first:"Explore nearby",detail:"Browse Moments and places.",action:"Discover",tools:["PromoCard","Ask or post"]},
 creator:{purpose:"Find opportunities to collaborate, share content and track recorded outcomes.",first:"Find a creator opportunity",detail:"Review available opportunities and their eligibility terms before joining.",action:"Browse opportunities",tools:["Content Drops","Recorded activity","Creator studio","Creator links"]},
 host:{purpose:"Plan Moments, manage access and review recorded attendance.",first:"Create a Moment",detail:"Prepare the experience and its entry requirements.",action:"Create Moment",tools:["Door and check-ins","Recorded activity","Host studio"]},
 merchant:{purpose:"Manage your products, benefits and customer interactions.",first:"Set up a benefit",detail:"Review benefit inventory, availability and terms.",action:"Open inventory",tools:["Storefront","Redemption scanner","Recorded activity"]},
 brand:{purpose:"Plan campaigns and review attributable outcomes.",first:"Plan a campaign",detail:"Review campaign objectives, inventory and funding requirements before any commitment.",action:"Open campaign planner",tools:["Campaign workspace","Market requests","Recorded results"]},
 agency:{purpose:"Organize client work and review campaign outcomes.",first:"Review client workspaces",detail:"Open the client workspace before preparing or sharing campaigns.",action:"Open client workspace",tools:["Campaign planner","Recorded results","Market requests"]},
 promoter:{purpose:"Find eligible promotions and review recorded attribution.",first:"Find a promotion",detail:"Check the opportunity and terms before sharing. Earnings are not guaranteed.",action:"Browse opportunities",tools:["Share access","Recorded activity","Referrals","Street assignments"]},
 marketing:{purpose:"Plan distribution and review recorded response.",first:"Plan a campaign",detail:"Consider the audience, available inventory and measurement.",action:"Open campaign planner",tools:["Market requests","Recorded results","Inventory tools","PromoPush campaigns"]},
 admin:{purpose:"Review platform operations, access and reliability.",first:"Open operations",detail:"Review authorized administration tools.",action:"Open admin",tools:["Users","Moments","Overview"]},
 }};
const es:Copy = {next:"Empieza aquí",tools:"Tus herramientas",loading:"Consultando la actividad…",unavailable:"La actividad no está disponible. Las herramientas siguen accesibles.",help:"Ayuda y guías",roles:{
 participant:{purpose:"Encuentra experiencias y accesos.",first:"Explora cerca",detail:"Explora Momentos y lugares.",action:"Descubrir",tools:["PromoCard","Pregunta o publica"]},
 creator:{purpose:"Encuentra colaboraciones, comparte contenido y revisa resultados registrados.",first:"Encuentra una oportunidad",detail:"Revisa las oportunidades disponibles y sus condiciones antes de participar.",action:"Ver oportunidades",tools:["Content Drops","Actividad registrada","Estudio de creador","Enlaces de creador"]},
 host:{purpose:"Planifica Momentos, gestiona accesos y revisa asistencias registradas.",first:"Crea un Momento",detail:"Prepara la experiencia y sus requisitos de entrada.",action:"Crear Momento",tools:["Entrada y asistencia","Actividad registrada","Estudio de anfitrión"]},
 merchant:{purpose:"Gestiona productos, beneficios e interacciones con clientes.",first:"Configura un beneficio",detail:"Revisa el inventario de beneficios, disponibilidad y condiciones.",action:"Abrir inventario",tools:["Tienda","Escáner de canje","Actividad registrada"]},
 brand:{purpose:"Planifica campañas y revisa resultados atribuibles.",first:"Planifica una campaña",detail:"Revisa objetivos, inventario y financiación antes de comprometerte.",action:"Abrir planificador",tools:["Campañas","Solicitudes del mercado","Resultados registrados"]},
 agency:{purpose:"Organiza el trabajo de clientes y revisa resultados de campañas.",first:"Revisa los espacios de clientes",detail:"Abre el espacio del cliente antes de preparar campañas.",action:"Abrir espacio de clientes",tools:["Planificador","Resultados registrados","Solicitudes del mercado"]},
 promoter:{purpose:"Encuentra promociones elegibles y revisa atribución registrada.",first:"Encuentra una promoción",detail:"Revisa la oportunidad y sus condiciones. Los ingresos no están garantizados.",action:"Ver oportunidades",tools:["Compartir acceso","Actividad registrada","Referidos","Asignaciones en la calle"]},
 marketing:{purpose:"Planifica distribución y revisa respuestas registradas.",first:"Planifica una campaña",detail:"Considera el público, inventario y medición.",action:"Abrir planificador",tools:["Solicitudes del mercado","Resultados registrados","Inventario","Campañas PromoPush"]},
 admin:{purpose:"Revisa operaciones, acceso y fiabilidad.",first:"Abre operaciones",detail:"Revisa las herramientas administrativas autorizadas.",action:"Abrir administración",tools:["Usuarios","Momentos","Vista general"]},
 }};
const pt:Copy = {next:"Comece aqui",tools:"Suas ferramentas",loading:"Consultando a atividade…",unavailable:"A atividade não está disponível. As ferramentas continuam acessíveis.",help:"Ajuda e guias",roles:{
 participant:{purpose:"Encontre experiências e acessos.",first:"Explore por perto",detail:"Explore Momentos e lugares.",action:"Descobrir",tools:["PromoCard","Pergunte ou publique"]},
 creator:{purpose:"Encontre colaborações, compartilhe conteúdo e revise resultados registrados.",first:"Encontre uma oportunidade",detail:"Revise oportunidades disponíveis e condições antes de participar.",action:"Ver oportunidades",tools:["Content Drops","Atividade registrada","Estúdio de criador","Links de criador"]},
 host:{purpose:"Planeje Momentos, gerencie acessos e revise presenças registradas.",first:"Crie um Momento",detail:"Prepare a experiência e seus requisitos de entrada.",action:"Criar Momento",tools:["Entrada e check-ins","Atividade registrada","Estúdio de anfitrião"]},
 merchant:{purpose:"Gerencie produtos, benefícios e interações com clientes.",first:"Configure um benefício",detail:"Revise o estoque de benefícios, disponibilidade e condições.",action:"Abrir estoque",tools:["Loja","Scanner de resgate","Atividade registrada"]},
 brand:{purpose:"Planeje campanhas e revise resultados atribuíveis.",first:"Planeje uma campanha",detail:"Revise objetivos, estoque e financiamento antes de assumir compromissos.",action:"Abrir planejador",tools:["Campanhas","Solicitações do mercado","Resultados registrados"]},
 agency:{purpose:"Organize o trabalho de clientes e revise resultados de campanhas.",first:"Revise os espaços de clientes",detail:"Abra o espaço do cliente antes de preparar campanhas.",action:"Abrir espaço de clientes",tools:["Planejador","Resultados registrados","Solicitações do mercado"]},
 promoter:{purpose:"Encontre promoções elegíveis e revise atribuição registrada.",first:"Encontre uma promoção",detail:"Revise a oportunidade e suas condições. Ganhos não são garantidos.",action:"Ver oportunidades",tools:["Compartilhar acesso","Atividade registrada","Indicações","Atribuições de rua"]},
 marketing:{purpose:"Planeje distribuição e revise respostas registradas.",first:"Planeje uma campanha",detail:"Considere público, estoque e medição.",action:"Abrir planejador",tools:["Solicitações do mercado","Resultados registrados","Estoque","Campanhas PromoPush"]},
 admin:{purpose:"Revise operações, acesso e confiabilidade.",first:"Abra operações",detail:"Revise as ferramentas administrativas autorizadas.",action:"Abrir administração",tools:["Usuários","Momentos","Visão geral"]},
 }};
export const operatorWorkspaceCopy = {en,"es-419":es,"pt-BR":pt};
