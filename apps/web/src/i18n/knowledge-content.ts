import type { Locale } from "./translations";

// Stable IDs and destinations are shared across locales.
const english = [
  {
    "id": "find-and-redeem-an-offer",
    "role": "consumers",
    "title": "Find and redeem an offer",
    "summary": "Discover a benefit you can actually use.",
    "href": "/discover/rewards",
    "action": "Browse available rewards",
    "steps": [
      "Check the location, expiry and eligibility.",
      "Claim only if you intend to use the offer.",
      "Follow the merchant's redemption instructions and retain confirmation."
    ],
    "playbook": false
  },
  {
    "id": "buy-tickets-or-rsvp",
    "role": "consumers",
    "title": "Buy tickets or RSVP",
    "summary": "Understand the difference between access and attendance.",
    "href": "/discover/moments",
    "action": "Find an event",
    "steps": [
      "Open the event and review its access options.",
      "Check whether payment or RSVP is required.",
      "Keep your confirmation and follow entry instructions."
    ],
    "playbook": false
  },
  {
    "id": "find-creator-opportunities",
    "role": "creators",
    "title": "Find creator opportunities",
    "summary": "Choose opportunities that match your audience.",
    "href": "/for-creators",
    "action": "Explore creator solutions",
    "steps": [
      "Define your audience and content strengths.",
      "Review campaign requirements and compensation.",
      "Submit the requested work and retain evidence."
    ],
    "playbook": false
  },
  {
    "id": "earn-through-referrals",
    "role": "promoters",
    "title": "Earn through referrals",
    "summary": "Promote relevant opportunities with attributable links.",
    "href": "/promopush/info",
    "action": "Explore PromoPush",
    "steps": [
      "Review the campaign and commission conditions.",
      "Use the assigned referral link when sharing.",
      "Check confirmed outcomes rather than counting clicks as earnings."
    ],
    "playbook": false
  },
  {
    "id": "launch-a-customer-offer",
    "role": "merchants",
    "title": "Launch a customer offer",
    "summary": "Turn an incentive into measurable customer activity.",
    "href": "/offers",
    "action": "Open offer studio",
    "steps": [
      "Choose an offer you can honor profitably.",
      "Set eligibility, capacity and redemption terms.",
      "Share the offer and verify actual redemptions."
    ],
    "playbook": true
  },
  {
    "id": "generate-qualified-leads",
    "role": "merchants",
    "title": "Generate qualified leads",
    "summary": "Define the customer you want to acquire.",
    "href": "/business/start",
    "action": "Start a business journey",
    "steps": [
      "Define the service and target customer.",
      "Specify what qualifies as an accepted lead.",
      "Review and follow up on leads promptly."
    ],
    "playbook": false
  },
  {
    "id": "increase-repeat-purchases",
    "role": "merchants",
    "title": "Increase repeat purchases",
    "summary": "Use offers to encourage customers to return.",
    "href": "/for-merchants",
    "action": "Explore merchant solutions",
    "steps": [
      "Identify a product with repeat demand.",
      "Create an incentive with a clear expiry.",
      "Compare repeat purchases against incentive costs."
    ],
    "playbook": true
  },
  {
    "id": "create-an-event",
    "role": "organizers",
    "title": "Create an event",
    "summary": "Publish an opportunity people can join.",
    "href": "/organizer",
    "action": "Explore organizer tools",
    "steps": [
      "Prepare date, venue, capacity and access details.",
      "Create the event and review its public listing.",
      "Share the listing and reconcile confirmed attendance."
    ],
    "playbook": false
  },
  {
    "id": "manage-complimentary-access",
    "role": "organizers",
    "title": "Manage complimentary access",
    "summary": "Separate guest access from paid ticket sales.",
    "href": "/organizer/tickets",
    "action": "Open ticket workspace",
    "steps": [
      "Define the guest allocation and eligibility.",
      "Review any applicable issuance charges before confirming.",
      "Validate passes at entry and reconcile attendance."
    ],
    "playbook": false
  },
  {
    "id": "recruit-event-promoters",
    "role": "organizers",
    "title": "Recruit event promoters",
    "summary": "Connect promotion to measurable outcomes.",
    "href": "/promopush/info",
    "action": "Explore promoter tools",
    "steps": [
      "Define the audience and promotion objective.",
      "Agree commission and attribution conditions.",
      "Review confirmed sales before settling commissions."
    ],
    "playbook": false
  },
  {
    "id": "launch-a-brand-activation",
    "role": "brands",
    "title": "Launch a brand activation",
    "summary": "Translate a marketing objective into a measurable action.",
    "href": "/for-brands",
    "action": "Explore brand solutions",
    "steps": [
      "Choose awareness, trial, lead or sales objectives.",
      "Define audience, budget and acceptable proof.",
      "Review confirmed participation and campaign costs."
    ],
    "playbook": true
  },
  {
    "id": "find-sponsorship-opportunities",
    "role": "brands",
    "title": "Find sponsorship opportunities",
    "summary": "Evaluate audience fit before committing funds.",
    "href": "/for-brands",
    "action": "Explore brand partnerships",
    "steps": [
      "Define your target audience and sponsorship goals.",
      "Review proposed deliverables and measurement.",
      "Agree funding and reporting terms before activation."
    ],
    "playbook": false
  },
  {
    "id": "run-a-product-sampling-campaign",
    "role": "fmcg",
    "title": "Run a product sampling campaign",
    "summary": "Measure product trial rather than distribution alone.",
    "href": "/for-brands",
    "action": "Explore activation solutions",
    "steps": [
      "Choose locations and eligible participants.",
      "Define stock, sampling instructions and evidence.",
      "Measure confirmed trials and subsequent purchase where available."
    ],
    "playbook": false
  },
  {
    "id": "drive-retail-conversion",
    "role": "fmcg",
    "title": "Drive retail conversion",
    "summary": "Connect a promotion to verified retail activity.",
    "href": "/for-brands",
    "action": "Explore retail campaigns",
    "steps": [
      "Select participating retailers and products.",
      "Define offer terms and redemption evidence.",
      "Compare verified outcomes with campaign spend."
    ],
    "playbook": false
  },
  {
    "id": "start-a-community",
    "role": "communities",
    "title": "Start a community",
    "summary": "Build participation around a shared interest.",
    "href": "/for-communities",
    "action": "Explore community solutions",
    "steps": [
      "Define who the community serves.",
      "Invite relevant members and establish rules.",
      "Share a useful opportunity and measure participation."
    ],
    "playbook": false
  },
  {
    "id": "monetize-community-activity",
    "role": "communities",
    "title": "Monetize community activity",
    "summary": "Create value through transparent partnerships.",
    "href": "/for-communities",
    "action": "Explore community partnerships",
    "steps": [
      "Identify member needs and relevant partners.",
      "Disclose incentives and agree attribution terms.",
      "Track confirmed outcomes and distribute agreed rewards."
    ],
    "playbook": false
  },
  {
    "id": "plan-a-client-campaign",
    "role": "agencies",
    "title": "Plan a client campaign",
    "summary": "Connect client objectives to measurable participation.",
    "href": "/for-agencies",
    "action": "Explore agency solutions",
    "steps": [
      "Document client goals and budget.",
      "Choose campaign mechanics and proof requirements.",
      "Report confirmed outcomes and limitations."
    ],
    "playbook": true
  },
  {
    "id": "attract-more-patrons",
    "role": "venues",
    "title": "Attract more patrons",
    "summary": "Connect venue inventory to relevant audiences.",
    "href": "/hosts",
    "action": "Explore hosts",
    "steps": [
      "Define capacity, location and available dates.",
      "Publish a relevant event or offer.",
      "Track confirmed bookings or attendance."
    ],
    "playbook": false
  },
  {
    "id": "understand-pricing-and-fees",
    "role": "trust",
    "title": "Understand pricing and fees",
    "summary": "Review charges before committing to a transaction.",
    "href": "/pricing",
    "action": "View pricing",
    "steps": [
      "Identify the relevant product or campaign.",
      "Check the displayed currency, fees and terms.",
      "Confirm the total before authorizing payment."
    ],
    "playbook": false
  },
  {
    "id": "resolve-a-payment-or-redemption-issue",
    "role": "trust",
    "title": "Resolve a payment or redemption issue",
    "summary": "Keep evidence and request assistance.",
    "href": "/contact",
    "action": "Contact PROMORANG",
    "steps": [
      "Retain the transaction reference and confirmation.",
      "Describe the issue without sharing passwords or card details.",
      "Contact support and avoid duplicate payment while investigating."
    ],
    "playbook": false
  },
  {
    "id": "calculate-campaign-cost-per-outcome",
    "role": "brands",
    "title": "Calculate campaign cost per outcome",
    "summary": "Measure verified results against total spend.",
    "href": "/for-brands",
    "action": "Explore brand campaigns",
    "steps": [
      "Set a target for verified actions before launch.",
      "Add incentives, platform charges, creative and media costs.",
      "Divide total spend by verified outcomes; report zero outcomes separately."
    ],
    "playbook": true
  },
  {
    "id": "design-a-retail-sell-through-playbook",
    "role": "fmcg",
    "title": "Design a retail sell-through playbook",
    "summary": "Coordinate retailer stock and consumer incentives.",
    "href": "/for-brands",
    "action": "Explore FMCG solutions",
    "steps": [
      "Establish baseline sales and participating stores.",
      "Agree stock, offer terms and reporting with retailers.",
      "Compare campaign sales with baseline while accounting for seasonality."
    ],
    "playbook": true
  },
  {
    "id": "calculate-customer-acquisition-cost",
    "role": "merchants",
    "title": "Calculate customer acquisition cost",
    "summary": "Understand whether a campaign is commercially sustainable.",
    "href": "/for-merchants",
    "action": "Explore merchant solutions",
    "steps": [
      "Calculate contribution margin per order.",
      "Divide campaign cost by new confirmed customers.",
      "Compare acquisition cost with expected contribution, not gross revenue."
    ],
    "playbook": true
  },
  {
    "id": "plan-ticket-revenue-and-settlement",
    "role": "organizers",
    "title": "Plan ticket revenue and settlement",
    "summary": "Separate gross sales from actual proceeds.",
    "href": "/pricing",
    "action": "Review pricing",
    "steps": [
      "Estimate paid tickets by tier and price.",
      "Subtract applicable fees, refunds, commissions and taxes.",
      "Reconcile confirmed payments and settlement records before spending proceeds."
    ],
    "playbook": true
  },
  {
    "id": "evaluate-sponsorship-proposals",
    "role": "brands",
    "title": "Evaluate sponsorship proposals",
    "summary": "Buy measurable deliverables rather than vague exposure.",
    "href": "/for-brands",
    "action": "Explore sponsorship solutions",
    "steps": [
      "Specify audience, placements and deliverables.",
      "Agree evidence, reporting dates and cancellation terms.",
      "Compare delivered outcomes against the contracted scope."
    ],
    "playbook": true
  },
  {
    "id": "calculate-referral-earnings",
    "role": "promoters",
    "title": "Calculate referral earnings",
    "summary": "Distinguish estimated commission from payable earnings.",
    "href": "/promopush/info",
    "action": "Explore PromoPush",
    "steps": [
      "Read the campaign's commission basis and eligibility.",
      "Multiply eligible confirmed sales by the agreed rate.",
      "Account for refunds and approval before treating earnings as payable."
    ],
    "playbook": true
  },
  {
    "id": "understand-accepted-lead-and-booking-charges",
    "role": "trust",
    "title": "Understand accepted lead and booking charges",
    "summary": "Distinguish a submitted lead from a billable outcome.",
    "href": "/pricing",
    "action": "Review current pricing",
    "steps": [
      "Review the campaign definition of an accepted lead or fulfilled booking.",
      "Check evidence and dispute terms before accepting a charge.",
      "Use the displayed contractual price and currency; do not assume every submission is billable."
    ],
    "playbook": false
  },
  {
    "id": "build-a-creator-campaign-portfolio",
    "role": "creators",
    "title": "Build a creator campaign portfolio",
    "summary": "Show evidence of completed work and audience fit.",
    "href": "/for-creators",
    "action": "Explore creator solutions",
    "steps": [
      "Collect examples you have permission to share.",
      "Document verified outcomes and audience relevance.",
      "Use the portfolio when applying for suitable campaigns."
    ],
    "playbook": false
  },
  {
    "id": "run-a-weekly-participation-playbook",
    "role": "communities",
    "title": "Run a weekly participation playbook",
    "summary": "Create a repeatable community activation cadence.",
    "href": "/for-communities",
    "action": "Explore community tools",
    "steps": [
      "Ask members what they need.",
      "Source one relevant opportunity and communicate its terms.",
      "Measure participation and use feedback to choose the next opportunity."
    ],
    "playbook": true
  },
  {
    "id": "report-campaign-performance",
    "role": "agencies",
    "title": "Report campaign performance",
    "summary": "Separate reach from verified commercial outcomes.",
    "href": "/for-agencies",
    "action": "Explore agency solutions",
    "steps": [
      "Agree measurement definitions with the client.",
      "Report spend, reach and confirmed actions separately.",
      "Explain attribution limitations and recommend the next experiment."
    ],
    "playbook": true
  }
];
const spanish = {
  "find-and-redeem-an-offer": {
    "title": "Encuentra y canjea una oferta",
    "summary": "Descubre un beneficio que realmente puedas usar.",
    "action": "Explorar recompensas disponibles",
    "steps": [
      "Revisa la ubicación, el vencimiento y los requisitos.",
      "Reclama la oferta solo si piensas usarla.",
      "Sigue las instrucciones de canje del comercio y guarda la confirmación."
    ]
  },
  "buy-tickets-or-rsvp": {
    "title": "Compra entradas o confirma asistencia",
    "summary": "Entiende la diferencia entre acceso y asistencia.",
    "action": "Encontrar un evento",
    "steps": [
      "Abre el evento y revisa sus opciones de acceso.",
      "Verifica si se requiere pago o confirmación de asistencia.",
      "Guarda tu confirmación y sigue las instrucciones de entrada."
    ]
  },
  "find-creator-opportunities": {
    "title": "Encuentra oportunidades para creadores",
    "summary": "Elige oportunidades que coincidan con tu audiencia.",
    "action": "Explorar soluciones para creadores",
    "steps": [
      "Define tu audiencia y las fortalezas de tu contenido.",
      "Revisa los requisitos y la compensación de la campaña.",
      "Envía el trabajo solicitado y conserva las pruebas."
    ]
  },
  "earn-through-referrals": {
    "title": "Gana con referidos",
    "summary": "Promueve oportunidades relevantes mediante enlaces con atribución.",
    "action": "Explorar PromoPush",
    "steps": [
      "Revisa las condiciones de la campaña y de la comisión.",
      "Usa el enlace de referido asignado al compartir.",
      "Revisa los resultados confirmados en vez de contar clics como ganancias."
    ]
  },
  "launch-a-customer-offer": {
    "title": "Lanza una oferta para clientes",
    "summary": "Convierte un incentivo en actividad medible de clientes.",
    "action": "Abrir el editor de ofertas",
    "steps": [
      "Elige una oferta que puedas cumplir de forma rentable.",
      "Define elegibilidad, capacidad y condiciones de canje.",
      "Comparte la oferta y verifica los canjes reales."
    ]
  },
  "generate-qualified-leads": {
    "title": "Genera clientes potenciales calificados",
    "summary": "Define el cliente que quieres captar.",
    "action": "Iniciar un recorrido comercial",
    "steps": [
      "Define el servicio y el cliente objetivo.",
      "Especifica qué cuenta como cliente potencial aceptado.",
      "Revisa y da seguimiento a los contactos rápidamente."
    ]
  },
  "increase-repeat-purchases": {
    "title": "Aumenta las compras recurrentes",
    "summary": "Usa ofertas para animar a los clientes a volver.",
    "action": "Explorar soluciones para comercios",
    "steps": [
      "Identifica un producto con demanda recurrente.",
      "Crea un incentivo con una fecha de vencimiento clara.",
      "Compara las compras recurrentes con el costo del incentivo."
    ]
  },
  "create-an-event": {
    "title": "Crea un evento",
    "summary": "Publica una oportunidad a la que las personas puedan unirse.",
    "action": "Explorar herramientas para organizadores",
    "steps": [
      "Prepara la fecha, el lugar, la capacidad y los detalles de acceso.",
      "Crea el evento y revisa su publicación pública.",
      "Comparte la publicación y concilia la asistencia confirmada."
    ]
  },
  "manage-complimentary-access": {
    "title": "Gestiona el acceso de cortesía",
    "summary": "Separa el acceso de invitados de las ventas de entradas.",
    "action": "Abrir el espacio de entradas",
    "steps": [
      "Define la asignación de invitados y los requisitos.",
      "Revisa cualquier cargo de emisión aplicable antes de confirmar.",
      "Valida los pases al entrar y concilia la asistencia."
    ]
  },
  "recruit-event-promoters": {
    "title": "Recluta promotores de eventos",
    "summary": "Vincula la promoción a resultados medibles.",
    "action": "Explorar herramientas para promotores",
    "steps": [
      "Define la audiencia y el objetivo de promoción.",
      "Acuerda las condiciones de comisión y atribución.",
      "Revisa las ventas confirmadas antes de liquidar las comisiones."
    ]
  },
  "launch-a-brand-activation": {
    "title": "Lanza una activación de marca",
    "summary": "Convierte un objetivo de marketing en una acción medible.",
    "action": "Explorar soluciones para marcas",
    "steps": [
      "Elige objetivos de reconocimiento, prueba, contactos o ventas.",
      "Define audiencia, presupuesto y pruebas aceptables.",
      "Revisa la participación confirmada y los costos de campaña."
    ]
  },
  "find-sponsorship-opportunities": {
    "title": "Encuentra oportunidades de patrocinio",
    "summary": "Evalúa la afinidad de la audiencia antes de comprometer fondos.",
    "action": "Explorar alianzas de marca",
    "steps": [
      "Define tu audiencia objetivo y objetivos de patrocinio.",
      "Revisa las entregas propuestas y su medición.",
      "Acuerda las condiciones de financiación e informes antes de la activación."
    ]
  },
  "run-a-product-sampling-campaign": {
    "title": "Realiza una campaña de muestras de producto",
    "summary": "Mide la prueba del producto en vez de solo su distribución.",
    "action": "Explorar soluciones de activación",
    "steps": [
      "Elige ubicaciones y participantes elegibles.",
      "Define inventario, instrucciones de muestreo y pruebas.",
      "Mide las pruebas confirmadas y las compras posteriores cuando sea posible."
    ]
  },
  "drive-retail-conversion": {
    "title": "Impulsa la conversión minorista",
    "summary": "Vincula una promoción a actividad comercial verificada.",
    "action": "Explorar campañas minoristas",
    "steps": [
      "Selecciona comercios y productos participantes.",
      "Define las condiciones de oferta y las pruebas de canje.",
      "Compara los resultados verificados con el gasto de campaña."
    ]
  },
  "start-a-community": {
    "title": "Inicia una comunidad",
    "summary": "Genera participación en torno a un interés compartido.",
    "action": "Explorar soluciones para comunidades",
    "steps": [
      "Define a quién sirve la comunidad.",
      "Invita a miembros relevantes y establece reglas.",
      "Comparte una oportunidad útil y mide la participación."
    ]
  },
  "monetize-community-activity": {
    "title": "Monetiza la actividad comunitaria",
    "summary": "Crea valor mediante alianzas transparentes.",
    "action": "Explorar alianzas comunitarias",
    "steps": [
      "Identifica las necesidades de los miembros y socios relevantes.",
      "Informa los incentivos y acuerda condiciones de atribución.",
      "Registra resultados confirmados y distribuye las recompensas acordadas."
    ]
  },
  "plan-a-client-campaign": {
    "title": "Planifica una campaña para un cliente",
    "summary": "Vincula los objetivos del cliente a participación medible.",
    "action": "Explorar soluciones para agencias",
    "steps": [
      "Documenta los objetivos y el presupuesto del cliente.",
      "Elige la mecánica de campaña y los requisitos de prueba.",
      "Informa los resultados confirmados y las limitaciones."
    ]
  },
  "attract-more-patrons": {
    "title": "Atrae a más visitantes",
    "summary": "Vincula la disponibilidad del lugar a audiencias relevantes.",
    "action": "Explorar anfitriones",
    "steps": [
      "Define capacidad, ubicación y fechas disponibles.",
      "Publica un evento u oferta relevante.",
      "Registra reservas o asistencia confirmadas."
    ]
  },
  "understand-pricing-and-fees": {
    "title": "Entiende los precios y las tarifas",
    "summary": "Revisa los cargos antes de comprometerte con una transacción.",
    "action": "Ver precios",
    "steps": [
      "Identifica el producto o campaña relevante.",
      "Revisa la moneda, las tarifas y las condiciones mostradas.",
      "Confirma el total antes de autorizar el pago."
    ]
  },
  "resolve-a-payment-or-redemption-issue": {
    "title": "Resuelve un problema de pago o canje",
    "summary": "Conserva pruebas y solicita ayuda.",
    "action": "Contactar a PROMORANG",
    "steps": [
      "Guarda la referencia y confirmación de la transacción.",
      "Describe el problema sin compartir contraseñas ni datos de tarjeta.",
      "Contacta con soporte y evita pagos duplicados durante la investigación."
    ]
  },
  "calculate-campaign-cost-per-outcome": {
    "title": "Calcula el costo de campaña por resultado",
    "summary": "Mide los resultados verificados frente al gasto total.",
    "action": "Explorar campañas de marca",
    "steps": [
      "Fija un objetivo de acciones verificadas antes del lanzamiento.",
      "Suma incentivos, cargos de plataforma, creatividad y medios.",
      "Divide el gasto total entre los resultados verificados; informa por separado si no hubo resultados."
    ]
  },
  "design-a-retail-sell-through-playbook": {
    "title": "Diseña un plan de venta al consumidor en tiendas",
    "summary": "Coordina el inventario minorista y los incentivos al consumidor.",
    "action": "Explorar soluciones de bienes de consumo",
    "steps": [
      "Establece ventas de referencia y tiendas participantes.",
      "Acuerda inventario, condiciones de oferta e informes con los comercios.",
      "Compara las ventas de campaña con la referencia considerando la estacionalidad."
    ]
  },
  "calculate-customer-acquisition-cost": {
    "title": "Calcula el costo de adquisición de clientes",
    "summary": "Entiende si una campaña es comercialmente sostenible.",
    "action": "Explorar soluciones para comercios",
    "steps": [
      "Calcula el margen de contribución por pedido.",
      "Divide el costo de campaña entre los nuevos clientes confirmados.",
      "Compara el costo de adquisición con la contribución esperada, no los ingresos brutos."
    ]
  },
  "plan-ticket-revenue-and-settlement": {
    "title": "Planifica los ingresos y la liquidación de entradas",
    "summary": "Separa las ventas brutas de los importes netos recibidos.",
    "action": "Revisar precios",
    "steps": [
      "Estima las entradas pagadas por nivel y precio.",
      "Resta las tarifas, reembolsos, comisiones e impuestos aplicables.",
      "Concilia pagos confirmados y registros de liquidación antes de gastar los ingresos."
    ]
  },
  "evaluate-sponsorship-proposals": {
    "title": "Evalúa propuestas de patrocinio",
    "summary": "Compra entregas medibles en lugar de exposición imprecisa.",
    "action": "Explorar soluciones de patrocinio",
    "steps": [
      "Especifica audiencia, ubicaciones y entregas.",
      "Acuerda pruebas, fechas de informes y condiciones de cancelación.",
      "Compara los resultados entregados con el alcance contratado."
    ]
  },
  "calculate-referral-earnings": {
    "title": "Calcula tus ganancias por referidos",
    "summary": "Distingue la comisión estimada de las ganancias pagaderas.",
    "action": "Explorar PromoPush",
    "steps": [
      "Lee la base de comisión y la elegibilidad de la campaña.",
      "Multiplica las ventas confirmadas elegibles por la tasa acordada.",
      "Considera los reembolsos y la aprobación antes de dar las ganancias por pagaderas."
    ]
  },
  "understand-accepted-lead-and-booking-charges": {
    "title": "Entiende los cargos por contactos aceptados y reservas",
    "summary": "Distingue un contacto enviado de un resultado facturable.",
    "action": "Revisar precios actuales",
    "steps": [
      "Revisa la definición de contacto aceptado o reserva cumplida en la campaña.",
      "Revisa las pruebas y condiciones de disputa antes de aceptar un cargo.",
      "Usa el precio y moneda contractuales mostrados; no supongas que todo envío es facturable."
    ]
  },
  "build-a-creator-campaign-portfolio": {
    "title": "Crea un portafolio de campañas para creadores",
    "summary": "Muestra pruebas de trabajos finalizados y afinidad de audiencia.",
    "action": "Explorar soluciones para creadores",
    "steps": [
      "Recopila ejemplos que tengas permiso para compartir.",
      "Documenta resultados verificados y relevancia de la audiencia.",
      "Usa el portafolio al postularte a campañas adecuadas."
    ]
  },
  "run-a-weekly-participation-playbook": {
    "title": "Ejecuta un plan semanal de participación",
    "summary": "Crea un ritmo repetible de activación comunitaria.",
    "action": "Explorar herramientas comunitarias",
    "steps": [
      "Pregunta a los miembros qué necesitan.",
      "Busca una oportunidad relevante y comunica sus condiciones.",
      "Mide la participación y usa los comentarios para elegir la próxima oportunidad."
    ]
  },
  "report-campaign-performance": {
    "title": "Informa el rendimiento de la campaña",
    "summary": "Separa el alcance de los resultados comerciales verificados.",
    "action": "Explorar soluciones para agencias",
    "steps": [
      "Acuerda con el cliente las definiciones de medición.",
      "Informa por separado el gasto, el alcance y las acciones confirmadas.",
      "Explica las limitaciones de atribución y recomienda el próximo experimento."
    ]
  }
};
const portuguese = {
  "find-and-redeem-an-offer": {
    "title": "Encontre e resgate uma oferta",
    "summary": "Descubra um benefício que você realmente possa usar.",
    "action": "Ver recompensas disponíveis",
    "steps": [
      "Confira o local, a validade e os requisitos.",
      "Resgate a oferta apenas se pretende usá-la.",
      "Siga as instruções de resgate do comércio e guarde a confirmação."
    ]
  },
  "buy-tickets-or-rsvp": {
    "title": "Compre ingressos ou confirme presença",
    "summary": "Entenda a diferença entre acesso e presença.",
    "action": "Encontrar um evento",
    "steps": [
      "Abra o evento e confira as opções de acesso.",
      "Verifique se é necessário pagar ou confirmar presença.",
      "Guarde sua confirmação e siga as instruções de entrada."
    ]
  },
  "find-creator-opportunities": {
    "title": "Encontre oportunidades para criadores",
    "summary": "Escolha oportunidades compatíveis com seu público.",
    "action": "Explorar soluções para criadores",
    "steps": [
      "Defina seu público e os pontos fortes do seu conteúdo.",
      "Confira os requisitos e a remuneração da campanha.",
      "Envie o trabalho solicitado e guarde as evidências."
    ]
  },
  "earn-through-referrals": {
    "title": "Ganhe com indicações",
    "summary": "Promova oportunidades relevantes com links rastreáveis.",
    "action": "Explorar PromoPush",
    "steps": [
      "Confira as condições da campanha e da comissão.",
      "Use o link de indicação atribuído ao compartilhar.",
      "Confira os resultados confirmados, sem contar cliques como ganhos."
    ]
  },
  "launch-a-customer-offer": {
    "title": "Lance uma oferta para clientes",
    "summary": "Transforme um incentivo em atividade mensurável de clientes.",
    "action": "Abrir o estúdio de ofertas",
    "steps": [
      "Escolha uma oferta que possa cumprir com lucro.",
      "Defina elegibilidade, capacidade e condições de resgate.",
      "Compartilhe a oferta e verifique os resgates reais."
    ]
  },
  "generate-qualified-leads": {
    "title": "Gere leads qualificados",
    "summary": "Defina o cliente que deseja conquistar.",
    "action": "Iniciar jornada comercial",
    "steps": [
      "Defina o serviço e o cliente-alvo.",
      "Especifique o que conta como lead aceito.",
      "Revise e acompanhe os contatos rapidamente."
    ]
  },
  "increase-repeat-purchases": {
    "title": "Aumente as compras recorrentes",
    "summary": "Use ofertas para incentivar os clientes a voltar.",
    "action": "Explorar soluções para comerciantes",
    "steps": [
      "Identifique um produto com demanda recorrente.",
      "Crie um incentivo com prazo de validade claro.",
      "Compare as compras recorrentes com os custos do incentivo."
    ]
  },
  "create-an-event": {
    "title": "Crie um evento",
    "summary": "Publique uma oportunidade da qual as pessoas possam participar.",
    "action": "Explorar ferramentas para organizadores",
    "steps": [
      "Prepare data, local, capacidade e detalhes de acesso.",
      "Crie o evento e confira sua publicação pública.",
      "Compartilhe a publicação e concilie a presença confirmada."
    ]
  },
  "manage-complimentary-access": {
    "title": "Gerencie o acesso de cortesia",
    "summary": "Separe o acesso de convidados das vendas de ingressos.",
    "action": "Abrir a área de ingressos",
    "steps": [
      "Defina a cota de convidados e a elegibilidade.",
      "Confira as taxas de emissão aplicáveis antes de confirmar.",
      "Valide os passes na entrada e concilie a presença."
    ]
  },
  "recruit-event-promoters": {
    "title": "Recrute promotores de eventos",
    "summary": "Vincule a promoção a resultados mensuráveis.",
    "action": "Explorar ferramentas para promotores",
    "steps": [
      "Defina o público e o objetivo da promoção.",
      "Acorde as condições de comissão e atribuição.",
      "Confira as vendas confirmadas antes de liquidar as comissões."
    ]
  },
  "launch-a-brand-activation": {
    "title": "Lance uma ativação de marca",
    "summary": "Transforme um objetivo de marketing em uma ação mensurável.",
    "action": "Explorar soluções para marcas",
    "steps": [
      "Escolha objetivos de reconhecimento, experimentação, leads ou vendas.",
      "Defina público, orçamento e evidências aceitáveis.",
      "Confira a participação confirmada e os custos da campanha."
    ]
  },
  "find-sponsorship-opportunities": {
    "title": "Encontre oportunidades de patrocínio",
    "summary": "Avalie a adequação do público antes de comprometer recursos.",
    "action": "Explorar parcerias de marca",
    "steps": [
      "Defina seu público-alvo e objetivos de patrocínio.",
      "Confira as entregas propostas e a medição.",
      "Acorde as condições de financiamento e relatórios antes da ativação."
    ]
  },
  "run-a-product-sampling-campaign": {
    "title": "Realize uma campanha de amostras de produto",
    "summary": "Meça a experimentação do produto, não apenas a distribuição.",
    "action": "Explorar soluções de ativação",
    "steps": [
      "Escolha locais e participantes elegíveis.",
      "Defina estoque, instruções de amostragem e evidências.",
      "Meça as experimentações confirmadas e compras posteriores quando possível."
    ]
  },
  "drive-retail-conversion": {
    "title": "Impulsione a conversão no varejo",
    "summary": "Vincule uma promoção à atividade verificada no varejo.",
    "action": "Explorar campanhas de varejo",
    "steps": [
      "Selecione varejistas e produtos participantes.",
      "Defina as condições da oferta e evidências de resgate.",
      "Compare os resultados verificados com os gastos da campanha."
    ]
  },
  "start-a-community": {
    "title": "Crie uma comunidade",
    "summary": "Crie participação em torno de um interesse comum.",
    "action": "Explorar soluções para comunidades",
    "steps": [
      "Defina quem a comunidade atende.",
      "Convide membros relevantes e estabeleça regras.",
      "Compartilhe uma oportunidade útil e meça a participação."
    ]
  },
  "monetize-community-activity": {
    "title": "Monetize a atividade da comunidade",
    "summary": "Crie valor por meio de parcerias transparentes.",
    "action": "Explorar parcerias comunitárias",
    "steps": [
      "Identifique necessidades dos membros e parceiros relevantes.",
      "Informe os incentivos e acorde condições de atribuição.",
      "Registre resultados confirmados e distribua as recompensas acordadas."
    ]
  },
  "plan-a-client-campaign": {
    "title": "Planeje uma campanha para um cliente",
    "summary": "Vincule os objetivos do cliente à participação mensurável.",
    "action": "Explorar soluções para agências",
    "steps": [
      "Documente os objetivos e o orçamento do cliente.",
      "Escolha a mecânica da campanha e os requisitos de evidência.",
      "Relate os resultados confirmados e as limitações."
    ]
  },
  "attract-more-patrons": {
    "title": "Atraia mais frequentadores",
    "summary": "Conecte a disponibilidade do local a públicos relevantes.",
    "action": "Explorar anfitriões",
    "steps": [
      "Defina capacidade, localização e datas disponíveis.",
      "Publique um evento ou oferta relevante.",
      "Registre reservas ou presença confirmadas."
    ]
  },
  "understand-pricing-and-fees": {
    "title": "Entenda preços e taxas",
    "summary": "Confira as cobranças antes de se comprometer com uma transação.",
    "action": "Ver preços",
    "steps": [
      "Identifique o produto ou campanha relevante.",
      "Confira a moeda, as taxas e as condições exibidas.",
      "Confirme o total antes de autorizar o pagamento."
    ]
  },
  "resolve-a-payment-or-redemption-issue": {
    "title": "Resolva um problema de pagamento ou resgate",
    "summary": "Guarde evidências e solicite ajuda.",
    "action": "Contatar a PROMORANG",
    "steps": [
      "Guarde a referência e a confirmação da transação.",
      "Descreva o problema sem compartilhar senhas nem dados de cartão.",
      "Contate o suporte e evite pagamentos duplicados durante a investigação."
    ]
  },
  "calculate-campaign-cost-per-outcome": {
    "title": "Calcule o custo da campanha por resultado",
    "summary": "Meça os resultados verificados em relação ao gasto total.",
    "action": "Explorar campanhas de marca",
    "steps": [
      "Defina uma meta de ações verificadas antes do lançamento.",
      "Some incentivos, taxas da plataforma, criação e mídia.",
      "Divida os gastos totais pelos resultados verificados; informe separadamente se não houve resultados."
    ]
  },
  "design-a-retail-sell-through-playbook": {
    "title": "Crie um plano de vendas ao consumidor no varejo",
    "summary": "Coordene o estoque do varejista e os incentivos ao consumidor.",
    "action": "Explorar soluções de bens de consumo",
    "steps": [
      "Estabeleça vendas de referência e lojas participantes.",
      "Acorde estoque, condições da oferta e relatórios com os varejistas.",
      "Compare as vendas da campanha com a referência considerando a sazonalidade."
    ]
  },
  "calculate-customer-acquisition-cost": {
    "title": "Calcule o custo de aquisição de clientes",
    "summary": "Entenda se uma campanha é comercialmente sustentável.",
    "action": "Explorar soluções para comerciantes",
    "steps": [
      "Calcule a margem de contribuição por pedido.",
      "Divida o custo da campanha pelos novos clientes confirmados.",
      "Compare o custo de aquisição com a contribuição esperada, não a receita bruta."
    ]
  },
  "plan-ticket-revenue-and-settlement": {
    "title": "Planeje a receita e a liquidação de ingressos",
    "summary": "Separe as vendas brutas dos valores líquidos recebidos.",
    "action": "Revisar preços",
    "steps": [
      "Estime ingressos pagos por categoria e preço.",
      "Subtraia taxas, reembolsos, comissões e impostos aplicáveis.",
      "Concilie pagamentos confirmados e registros de liquidação antes de gastar a receita."
    ]
  },
  "evaluate-sponsorship-proposals": {
    "title": "Avalie propostas de patrocínio",
    "summary": "Compre entregas mensuráveis em vez de exposição vaga.",
    "action": "Explorar soluções de patrocínio",
    "steps": [
      "Especifique público, posicionamentos e entregas.",
      "Acorde evidências, datas de relatórios e condições de cancelamento.",
      "Compare os resultados entregues com o escopo contratado."
    ]
  },
  "calculate-referral-earnings": {
    "title": "Calcule seus ganhos por indicações",
    "summary": "Diferencie a comissão estimada dos ganhos a receber.",
    "action": "Explorar PromoPush",
    "steps": [
      "Leia a base de comissão e a elegibilidade da campanha.",
      "Multiplique as vendas confirmadas elegíveis pela taxa acordada.",
      "Considere reembolsos e aprovação antes de tratar ganhos como pagáveis."
    ]
  },
  "understand-accepted-lead-and-booking-charges": {
    "title": "Entenda cobranças por leads aceitos e reservas",
    "summary": "Diferencie um lead enviado de um resultado faturável.",
    "action": "Revisar preços atuais",
    "steps": [
      "Confira a definição de lead aceito ou reserva realizada na campanha.",
      "Confira as evidências e condições de contestação antes de aceitar uma cobrança.",
      "Use o preço e a moeda contratuais exibidos; não presuma que todo envio é faturável."
    ]
  },
  "build-a-creator-campaign-portfolio": {
    "title": "Monte um portfólio de campanhas para criadores",
    "summary": "Mostre evidências de trabalhos concluídos e adequação do público.",
    "action": "Explorar soluções para criadores",
    "steps": [
      "Reúna exemplos que tenha permissão para compartilhar.",
      "Documente resultados verificados e relevância do público.",
      "Use o portfólio ao se candidatar a campanhas adequadas."
    ]
  },
  "run-a-weekly-participation-playbook": {
    "title": "Execute um plano semanal de participação",
    "summary": "Crie um ritmo repetível de ativação comunitária.",
    "action": "Explorar ferramentas comunitárias",
    "steps": [
      "Pergunte aos membros o que precisam.",
      "Busque uma oportunidade relevante e comunique suas condições.",
      "Meça a participação e use o retorno para escolher a próxima oportunidade."
    ]
  },
  "report-campaign-performance": {
    "title": "Relate o desempenho da campanha",
    "summary": "Separe o alcance dos resultados comerciais verificados.",
    "action": "Explorar soluções para agências",
    "steps": [
      "Acorde com o cliente as definições de medição.",
      "Relate separadamente gastos, alcance e ações confirmadas.",
      "Explique as limitações de atribuição e recomende o próximo experimento."
    ]
  }
};

export function getKnowledgeArticles(locale: Locale) {
  const localized = locale === "es-419" ? spanish : locale === "pt-BR" ? portuguese : null;
  return english.map(article => localized ? { ...article, ...localized[article.id as keyof typeof spanish] } : article);
}
