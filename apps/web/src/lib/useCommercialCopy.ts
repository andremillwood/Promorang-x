import { useI18n } from "@/i18n/I18nContext";
const messages: Record<string, [string, string]> = {
  "You need owner or manager access to an active organization to publish.": [
    "Para publicar necesitas ser propietario o gerente de una organización activa.",
    "Para publicar, você precisa ser proprietário ou gerente de uma organização ativa.",
  ],
  "Request access": ["Solicitar acceso", "Solicitar acesso"],
  "Include your organization name and the email you use to sign in.": [
    "Incluye la organización y tu correo de inicio de sesión.",
    "Informe a organização e o e-mail usado para entrar.",
  ],
  "Published. Share the link below and track responses by source.": [
    "Publicado. Comparte el enlace y revisa las respuestas por origen.",
    "Publicado. Compartilhe o link e acompanhe as respostas por origem.",
  ],
  "Start with up to 100 complimentary passes. After publishing, add blocks of 100 for J$1,000 each.":
    [
      "Empieza con hasta 100 pases gratuitos. Después de publicar, agrega bloques de 100 por J$1,000 cada uno.",
      "Comece com até 100 cortesias. Após publicar, adicione lotes de 100 por J$1.000 cada.",
    ],
  "Connect organizer payouts before sharing card checkout. Promorang takes 3% of card sales. An approved promoter link allocates another 5% on eligible sales. Direct payments are verified separately.":
    [
      "Configura los cobros antes de compartir el pago con tarjeta. Promorang recibe el 3% de las ventas con tarjeta. Los enlaces aprobados asignan otro 5% al promotor en ventas elegibles. Los pagos directos se verifican aparte.",
      "Configure os repasses antes de compartilhar o pagamento por cartão. A Promorang recebe 3% das vendas no cartão. Links aprovados destinam mais 5% ao promotor nas vendas elegíveis. Pagamentos diretos são verificados separadamente.",
    ],
  "Skip the brief and go directly to business tools": [
    "Ir directamente a las herramientas comerciales",
    "Ir direto às ferramentas comerciais",
  ],
  "Campaigns & sponsorships": [
    "Campañas y patrocinios",
    "Campanhas e patrocínios",
  ],
  "Bookings, leads & products": [
    "Reservas, clientes potenciales y productos",
    "Reservas, leads e produtos",
  ],
  "Open ticket inbox": ["Abrir bandeja de entradas", "Abrir caixa de ingressos"],
  "Validate a PromoCard benefit": ["Validar un beneficio de PromoCard", "Validar benefício do PromoCard"],
  "View recorded proof": ["Ver comprobantes registrados", "Ver comprovantes registrados"],
  "Choose an event for guest passes. For ticket offers, open the ticket inbox.": [
    "Elige un evento para gestionar pases de invitados. Para las ofertas de entradas, abre la bandeja de entradas.",
    "Escolha um evento para gerenciar passes de convidados. Para ofertas de ingressos, abra a caixa de ingressos.",
  ],
  "Guest list and check-in": ["Lista de invitados y registro", "Lista de convidados e check-in"],
  "Guest list unavailable": ["Lista de invitados no disponible", "Lista de convidados indisponível"],
  "Sign in again to manage guests.": ["Vuelve a iniciar sesión para gestionar los invitados.", "Entre novamente para gerenciar os convidados."],
  "Guest summary": ["Resumen de invitados", "Resumo de convidados"],
  "Host workspace": ["Panel del anfitrión", "Painel do anfitrião"],
  "Places held": ["Plazas reservadas", "Vagas reservadas"],
  "Checked in": ["Registrados", "Presentes"],
  "Active passes": ["Pases activos", "Passes ativos"],
  "Cancelled": ["Cancelados", "Cancelados"],
  "Message issues": ["Problemas de envío", "Problemas de envio"],
  "RSVP intent / capacity": ["Reservas y aforo", "Reservas e capacidade"],
  "Recorded arrivals": ["Llegadas registradas", "Chegadas registradas"],
  "Valid reservations": ["Reservas válidas", "Reservas válidas"],
  "No longer expected": ["Ya no se esperan", "Não são mais esperados"],
  "Needs host attention": ["Requiere atención", "Requer atenção"],
  "Guest pass": ["Pase de invitado", "Passe de convidado"],
  "Pass code": ["Código del pase", "Código do passe"],
  "Confirm arrival": ["Confirmar llegada", "Confirmar chegada"],
  "Manage your events, tickets and guest access.": ["Gestiona tus eventos, entradas y accesos.", "Gerencie eventos, ingressos e acesso."],
  "Moment Studio": ["Estudio de Momentos", "Estúdio de Momentos"],
  "Your events could not be loaded.": ["No se pudieron cargar tus eventos.", "Não foi possível carregar seus eventos."],
  "Participation records do not confirm attendance.": ["Los registros de participación no confirman asistencia.", "Os registros de participação não confirmam presença."],
  "Live and upcoming events": ["Eventos en vivo y próximos", "Eventos ao vivo e próximos"],
  "No live or upcoming events in your feed.": ["No hay eventos activos ni próximos en tu lista.", "Não há eventos ativos ou próximos na sua lista."],
  "Quick actions": ["Acciones rápidas", "Ações rápidas"],
  "A reservation or benefit redemption does not verify arrival.": ["Una reserva o un canje no confirma la llegada.", "Uma reserva ou um resgate não confirma a chegada."],
  "Sell tickets": ["Vender entradas", "Vender ingressos"],
  "Issue complimentary passes": ["Emitir cortesías", "Emitir cortesias"],
  "Manage tickets & payments": [
    "Gestionar entradas y pagos",
    "Gerenciar ingressos e pagamentos",
  ],
  "Ticket fees & business tools": [
    "Tarifas de entradas y herramientas comerciales",
    "Taxas de ingressos e ferramentas comerciais",
  ],
  "Start selling or collecting leads": [
    "Vender o captar clientes",
    "Vender ou captar clientes",
  ],
  "Card collections": ["Cobros con tarjeta", "Vendas no cartão"],
  "· Platform fees": ["· Tarifas de la plataforma", "· Taxas da plataforma"],
  "Organizer transfers recorded": [
    "Transferencias registradas al organizador",
    "Transferências registradas ao organizador",
  ],
  "· Awaiting transfer completion": [
    "· Pendiente de liquidación",
    "· Aguardando liquidação",
  ],
  "Transfers are to connected Stripe accounts. Bank deposits are confirmed separately.":
    [
      "Las transferencias van a cuentas conectadas de Stripe. Los depósitos bancarios se confirman aparte.",
      "Os repasses vão para contas conectadas da Stripe. Depósitos bancários são confirmados separadamente.",
    ],
  "Checking payments…": ["Verificando pagos…", "Verificando pagamentos…"],
  "Paid pass blocks ·": [
    "Bloques de pases pagados ·",
    "Lotes de cortesias pagos ·",
  ],
  "payments under review excluded from totals.": [
    "pagos en revisión excluidos del total.",
    "pagamentos em análise excluídos dos totais.",
  ],
  Ticketing: ["Entradas", "Ingressos"],
  "Bookings & leads": ["Reservas y clientes potenciales", "Reservas e leads"],
  "Products & retail": ["Productos y comercio", "Produtos e varejo"],
  "Brands & sponsors": ["Marcas y patrocinadores", "Marcas e patrocinadores"],
  "Creators & promoters": ["Creadores y promotores", "Criadores e promotores"],
  "Business tools": ["Herramientas comerciales", "Ferramentas comerciais"],
  "What do you want to do?": ["¿Qué quieres hacer?", "O que você quer fazer?"],
  "· Promoter commissions": [
    "· Comisiones de promotores",
    "· Comissões de promotores",
  ],
  "View offer payments": ["Ver pagos de ofertas", "Ver pagamentos de ofertas"],
  "3% of card sales goes to Promorang. An optional 5% goes to the approved promoter on eligible sales. The first 100 complimentary passes per offer are free. Extra blocks of 100 cost J$1,000 each.":
    [
      "Promorang recibe el 3% de las ventas con tarjeta. El promotor aprobado puede recibir otro 5% en ventas elegibles. Las primeras 100 cortesías por oferta son gratuitas. Cada bloque adicional de 100 cuesta J$1,000.",
      "A Promorang recebe 3% das vendas no cartão. O promotor aprovado pode receber mais 5% nas vendas elegíveis. As primeiras 100 cortesias por oferta são gratuitas. Cada lote extra de 100 custa J$1.000.",
    ],
  "Issue free passes": ["Emitir pases gratis", "Emitir cortesias"],
  "Take RSVPs": ["Recibir confirmaciones", "Receber confirmações"],
  "Pay at the gate": ["Pago en puerta", "Pagamento na entrada"],
  "Manage offers & payments": [
    "Gestionar ofertas y pagos",
    "Gerenciar ofertas e pagamentos",
  ],
  "Choose what customers can request. Review each enquiry and record the outcome. Requests require confirmation.":
    [
      "Elige qué pueden solicitar los clientes. Revisa cada consulta y registra el resultado. Las solicitudes requieren confirmación.",
      "Escolha o que os clientes podem solicitar. Revise cada pedido e registre o resultado. Os pedidos precisam de confirmação.",
    ],
  Tables: ["Mesas", "Mesas"],
  "Hotel stays": ["Estancias", "Hospedagens"],
  Appointments: ["Citas", "Agendamentos"],
  "Quote requests": ["Solicitudes de cotización", "Pedidos de orçamento"],
  Callbacks: ["Solicitudes de llamada", "Retornos por telefone"],
  "Get lead pricing": [
    "Consultar tarifas por cliente potencial",
    "Consultar preços por lead",
  ],
  "Add inventory or give shoppers a link to redeem an offer, claim a sample or submit proof of purchase.":
    [
      "Agrega productos o comparte un enlace para canjear ofertas, pedir muestras o enviar comprobantes de compra.",
      "Adicione produtos ou compartilhe um link para resgatar ofertas, solicitar amostras ou enviar comprovantes de compra.",
    ],
  "Add product": ["Agregar producto", "Adicionar produto"],
  Samples: ["Muestras", "Amostras"],
  Coupons: ["Cupones", "Cupons"],
  "Purchase verification": ["Verificar compras", "Verificar compras"],
  "Draft your own campaign or request a quote for distribution and verification. Agree on service fees separately from rewards and media spend.":
    [
      "Crea un borrador o solicita una cotización de distribución y verificación. Acuerda las tarifas por separado de los premios y la publicidad.",
      "Crie um rascunho ou solicite um orçamento de distribuição e verificação. Defina as taxas separadamente das recompensas e da mídia.",
    ],
  "Draft campaign": ["Crear borrador", "Criar rascunho"],
  "Request campaign quote": ["Cotizar campaña", "Solicitar orçamento"],
  "Sponsor an activation": ["Patrocinar una activación", "Patrocinar uma ação"],
  "Get advertising rates": [
    "Consultar tarifas publicitarias",
    "Consultar preços de publicidade",
  ],
  "Discuss a plan": ["Consultar planes", "Consultar planos"],
  "Set up payouts and give your promoter ID to an organizer. Only an approved commission link earns the optional 5% on eligible ticket sales.":
    [
      "Configura los cobros y comparte tu ID con el organizador. Solo los enlaces aprobados generan la comisión opcional del 5% en ventas de entradas elegibles.",
      "Configure os repasses e compartilhe seu ID com o organizador. Somente links aprovados geram a comissão opcional de 5% em vendas elegíveis de ingressos.",
    ],
  "Set up promoter payouts": [
    "Configurar cobros del promotor",
    "Configurar repasses do promotor",
  ],
  "Promoter portal": ["Portal de promotores", "Portal do promotor"],
  "J$500 / accepted lead · J$200 / fulfilled booking": [
    "J$500 por cliente aceptado · J$200 por reserva cumplida",
    "J$500 por lead aceito · J$200 por reserva realizada",
  ],
  "Sponsor an activation · 15%": [
    "Patrocinar una activación · 15%",
    "Patrocinar uma ação · 15%",
  ],
  "Organization reports · J$5,000 monthly": [
    "Informes de organización · J$5,000 al mes",
    "Relatórios da organização · J$5.000 por mês",
  ],
  "Manage fees, sponsor listings and reports": [
    "Gestionar tarifas, patrocinios e informes",
    "Gerenciar taxas, patrocínios e relatórios",
  ],
  "This country is absent from the platform transfer list. Contact support before offering card checkout.":
    [
      "El país no figura entre los destinos. Contacta con soporte antes de ofrecer pagos con tarjeta.",
      "O país não está na lista de transferências. Fale com o suporte antes de aceitar cartões.",
    ],
  "Contact support": ["Contactar con soporte", "Falar com o suporte"],
  "Creator workspace": ["Panel de creadores", "Área do criador"],
};
export function useCommercialCopy() {
  const { locale } = useI18n();
  return (en: string) =>
    locale === "es-419"
      ? (messages[en]?.[0] ?? en)
      : locale === "pt-BR"
        ? (messages[en]?.[1] ?? en)
        : en;
}
