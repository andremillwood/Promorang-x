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
    "title": "Find event access or save a plan",
    "summary": "Distinguish an official ticket, RSVP, private plan and verified attendance.",
    "href": "/discover/moments",
    "action": "Find an event",
    "steps": [
      "Read the event date, location and actual access terms. If tickets are external, use the official event source.",
      "A private saved plan, a shared link or interest does not reserve a seat, confirm payment or prove attendance.",
      "Keep a real ticket or reservation receipt and follow the organizer’s instructions. Only independently verified participation establishes attendance."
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
    "title": "Share and track referrals",
    "summary": "Promote useful opportunities and distinguish an attributed outcome from a click.",
    "href": "/promopush/info",
    "action": "Explore PromoPush",
    "steps": [
      "Choose a genuine opportunity that suits your audience; review eligibility and actual campaign terms before sharing.",
      "Use the assigned campaign link or QR code. A click or scan is an observation, not a verified referral, proof of attendance or earning.",
      "Check independently verified eligible outcomes and any approved commission terms. Do not assume every share, signup or sale qualifies."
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
    "summary": "Define a real customer action and capture interest with consent.",
    "href": "/business/start",
    "action": "Start a business journey",
    "steps": [
      "Define the service, intended audience, location and availability. Choose what makes an accepted lead useful.",
      "Present a clear offer and request only the data needed for an interested customer to respond. Keep consent for marketing and follow-up separate.",
      "Review and follow up only through an authorized channel. Record accepted leads, bookings and fulfilled outcomes separately from clicks and submitted forms."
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
    "title": "Plan event promotion and QR attribution",
    "summary": "Coordinate authorized event promotion and distinguish exposure from attendance.",
    "href": "/promopush/info",
    "action": "Explore promoter tools",
    "steps": [
      "Confirm the event owner, actual date, location, access conditions and the audience you want to reach.",
      "Plan approved promoter assignments and use a campaign-specific link or QR code. Agree compensation terms separately; a QR scan is not a ticket or check-in.",
      "Reconcile genuine confirmed participation and eligible conversions before any approved settlement. Do not count every visitor as an attendee."
    ],
    "playbook": false
  },
  {
    "id": "launch-a-brand-activation",
    "role": "brands",
    "title": "Plan a brand activation",
    "summary": "Connect a genuine product, offer or event to a measurable outcome.",
    "href": "/for-brands",
    "action": "Explore brand solutions",
    "steps": [
      "Choose the real customer action, audience and source object. Use native discovery, an eligible location, or approved channels where relevant.",
      "Define genuine inventory, location, timing, consent and proof requirements. Review quote, funding and permission before any paid distribution or incentive.",
      "A saved plan is not a published activation. Measure actual verified outcomes and costs separately from exposure, projected results and unverified interest."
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
    "title": "Plan a store or product trial campaign",
    "summary": "Connect actual stock, location and scheduled promotion to a measurable product trial.",
    "href": "/for-brands",
    "action": "Explore activation solutions",
    "steps": [
      "Choose participating stores, plazas or events with authorization, confirmed stock and an actual schedule. Agree staffing and geographic coverage.",
      "Set sampling terms and eligibility; plan native discovery, labeled sponsored placement, QR or approved channel distribution without inventing availability.",
      "Measure recorded trials separately from exposures and later purchases. Only independently verified outcomes satisfy agreed campaign terms."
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
    "title": "Build useful community partnerships",
    "summary": "Create meaningful participation and consider transparent commercial partnerships separately.",
    "href": "/for-communities",
    "action": "Explore community partnerships",
    "steps": [
      "Listen to real member needs and use Scenes or community activity to identify relevant partners; belonging does not imply a paid outcome.",
      "Disclose sponsorship and agree actual participation, proof, consent and attribution terms. A private plan, share or contribution does not automatically earn cash.",
      "Review verified participation and community benefit first. Any Points, Keys, Pieces or funded reward must follow separate approved eligibility and rights; no guaranteed value."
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
    "summary": "Help members discover, contribute, share and return through a useful recurring ritual.",
    "href": "/for-communities",
    "action": "Explore community tools",
    "steps": [
      "Invite a genuine Ask or Want and review relevant Moments, Content and Places. A submitted request is not verified demand or a guaranteed order.",
      "Choose one source-backed opportunity with clear availability, ownership and terms. Make sharing and private planning useful even when tickets come from elsewhere.",
      "Review actual contributions, verified outcomes and feedback before choosing the next action. A Memory requires independently verified participation; no promised benefit from a click."
    ],
    "playbook": true
  },
  {
    "id": "report-campaign-performance",
    "role": "agencies",
    "title": "Report campaign performance",
    "summary": "Separate native discovery, QR and other exposures from verified commercial outcomes.",
    "href": "/for-agencies",
    "action": "Explore agency solutions",
    "steps": [
      "Agree the campaign, channel, audience, attribution and measurement definitions with the client. Clearly label paid placement and use approved consent and funding.",
      "Report spend, impressions, clicks, signups, independently accepted leads, fulfilled orders and verified participation independently. Do not treat historical case-study figures as current results.",
      "Reconcile confirmed outcomes and reversals against actual costs, explain source and attribution limits, and recommend the next measured experiment."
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
    "title": "Encuentra acceso a un evento o guarda un plan",
    "summary": "Distingue una entrada oficial, una reserva, un plan privado y la asistencia verificada.",
    "action": "Encontrar un evento",
    "steps": [
      "Revisa la fecha, lugar y condiciones reales de acceso. Si las entradas son externas, usa la fuente oficial del evento.",
      "Guardar un plan privado, compartir un enlace o expresar interés no reserva un lugar, confirma un pago ni demuestra asistencia.",
      "Conserva la entrada o el comprobante real de reserva y sigue las instrucciones del organizador. Solo la participación verificada independientemente demuestra asistencia."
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
    "title": "Comparte y sigue las referencias",
    "summary": "Promueve oportunidades útiles y distingue un resultado atribuido de un clic.",
    "action": "Explorar PromoPush",
    "steps": [
      "Elige una oportunidad genuina para tu público; revisa la elegibilidad y los términos reales de la campaña antes de compartir.",
      "Usa el enlace de campaña o código QR asignado. Un clic o escaneo es una observación, no una referencia verificada, prueba de asistencia ni ganancia.",
      "Comprueba los resultados elegibles verificados independientemente y cualquier comisión aprobada. No supongas que toda publicación, registro o venta califica."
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
    "title": "Genera prospectos calificados",
    "summary": "Define una acción real del cliente y capta interés con consentimiento.",
    "action": "Iniciar un recorrido comercial",
    "steps": [
      "Define el servicio, público, ubicación y disponibilidad. Decide qué hace útil a un prospecto aceptado.",
      "Presenta una oferta clara y solicita solo los datos necesarios para que el cliente interesado responda. Mantén separado el consentimiento para marketing y seguimiento.",
      "Revisa y da seguimiento solo por un canal autorizado. Registra prospectos aceptados, reservas y resultados cumplidos por separado de clics y formularios."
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
    "title": "Planifica la promoción de eventos y atribución QR",
    "summary": "Coordina promoción autorizada y distingue la exposición de la asistencia.",
    "action": "Explorar herramientas para promotores",
    "steps": [
      "Confirma el dueño del evento, fecha real, ubicación, condiciones de acceso y público al que deseas llegar.",
      "Planifica asignaciones aprobadas y usa enlaces o códigos QR específicos de la campaña. Acuerda compensación por separado; escanear un QR no es una entrada ni registro.",
      "Concilia participación genuina confirmada y conversiones elegibles antes de cualquier liquidación aprobada. No cuentes cada visitante como asistente."
    ]
  },
  "launch-a-brand-activation": {
    "title": "Planifica una activación de marca",
    "summary": "Conecta un producto, oferta o evento genuino con un resultado medible.",
    "action": "Explorar soluciones para marcas",
    "steps": [
      "Elige una acción real del cliente, público y objeto de origen. Usa descubrimiento nativo, una ubicación elegible o canales aprobados según corresponda.",
      "Define inventario genuino, ubicación, horario, consentimiento y pruebas. Revisa cotización, financiación y permiso antes de distribución o incentivos pagados.",
      "Un plan guardado no es una activación publicada. Mide resultados verificados y costos por separado de exposición, proyecciones e interés sin verificar."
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
    "title": "Planifica una campaña en tienda o prueba de producto",
    "summary": "Conecta inventario real, ubicación y promoción programada con una prueba medible.",
    "action": "Explorar soluciones de activación",
    "steps": [
      "Elige tiendas, plazas o eventos autorizados con inventario confirmado y horario real. Acuerda personal y cobertura geográfica.",
      "Define términos y elegibilidad; planifica descubrimiento nativo, posiciones patrocinadas identificadas, QR o distribución autorizada sin inventar disponibilidad.",
      "Mide las pruebas registradas por separado de exposiciones y compras posteriores. Solo resultados verificados independientemente cumplen los términos acordados."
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
    "title": "Construye alianzas comunitarias útiles",
    "summary": "Crea participación significativa y considera por separado alianzas comerciales transparentes.",
    "action": "Explorar alianzas comunitarias",
    "steps": [
      "Escucha necesidades reales y usa Escenas o actividad comunitaria para identificar socios; pertenecer no implica un resultado pagado.",
      "Divulga patrocinios y acuerda participación real, pruebas, consentimiento y atribución. Un plan privado, publicación o aporte no genera dinero automáticamente.",
      "Revisa primero participación verificada y beneficio comunitario. Los Puntos, Llaves, Piezas o recompensas financiadas requieren elegibilidad y derechos aprobados por separado; no hay valor garantizado."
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
    "title": "Ejecuta una rutina semanal de participación",
    "summary": "Ayuda a los miembros a descubrir, contribuir, compartir y volver mediante un ritual útil.",
    "action": "Explorar herramientas comunitarias",
    "steps": [
      "Invita una pregunta o necesidad genuina y revisa Momentos, Contenido y Lugares relevantes. Una solicitud no es demanda verificada ni un pedido garantizado.",
      "Elige una oportunidad respaldada por una fuente, con disponibilidad, propiedad y términos claros. Compartir y planificar en privado es útil aun con entradas externas.",
      "Revisa aportes reales, resultados verificados y comentarios antes de elegir la siguiente acción. Una Memoria requiere participación verificada independientemente; un clic no promete beneficios."
    ]
  },
  "report-campaign-performance": {
    "title": "Reporta el rendimiento de campañas",
    "summary": "Separa el descubrimiento nativo, QR y otras exposiciones de resultados comerciales verificados.",
    "action": "Explorar soluciones para agencias",
    "steps": [
      "Acuerda campaña, canal, público, atribución y definiciones de medición con el cliente. Identifica posiciones pagadas y usa consentimiento y financiación aprobados.",
      "Reporta gasto, impresiones, clics, registros, prospectos aceptados independientemente, pedidos cumplidos y participación verificada por separado. No trates cifras históricas como resultados actuales.",
      "Concilia resultados confirmados y reversiones con costos reales, explica límites de fuentes y atribución, y recomienda el siguiente experimento medido."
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
    "title": "Encontre acesso a um evento ou salve um plano",
    "summary": "Diferencie ingresso oficial, reserva, plano privado e presença verificada.",
    "action": "Encontrar um evento",
    "steps": [
      "Confira data, local e condições reais de acesso. Se os ingressos forem externos, use a fonte oficial do evento.",
      "Salvar um plano privado, compartilhar um link ou demonstrar interesse não reserva lugar, confirma pagamento nem comprova presença.",
      "Guarde o ingresso ou comprovante real de reserva e siga as orientações do organizador. Somente participação verificada de forma independente comprova presença."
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
    "title": "Compartilhe e acompanhe indicações",
    "summary": "Promova oportunidades úteis e diferencie um resultado atribuído de um clique.",
    "action": "Explorar PromoPush",
    "steps": [
      "Escolha uma oportunidade genuína adequada ao público; revise elegibilidade e termos reais da campanha antes de compartilhar.",
      "Use o link de campanha ou QR code atribuído. Um clique ou escaneamento é uma observação, não uma indicação verificada, prova de presença ou ganho.",
      "Confira resultados elegíveis verificados independentemente e qualquer comissão aprovada. Não presuma que todo compartilhamento, cadastro ou venda se qualifica."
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
    "title": "Gere contatos qualificados",
    "summary": "Defina uma ação real do cliente e capte interesse com consentimento.",
    "action": "Iniciar uma jornada comercial",
    "steps": [
      "Defina serviço, público, local e disponibilidade. Escolha o que torna útil um contato aceito.",
      "Apresente uma oferta clara e solicite apenas os dados necessários para o interessado responder. Mantenha separado o consentimento para marketing e acompanhamento.",
      "Revise e acompanhe apenas por um canal autorizado. Registre contatos aceitos, reservas e resultados cumpridos separadamente de cliques e formulários."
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
    "title": "Planeje promoção de eventos e atribuição QR",
    "summary": "Coordene promoção autorizada e diferencie exposição de presença.",
    "action": "Explorar ferramentas para promotores",
    "steps": [
      "Confirme o responsável pelo evento, data real, local, condições de acesso e público que deseja alcançar.",
      "Planeje atribuições aprovadas e use links ou QR codes específicos da campanha. Combine remuneração separadamente; escanear QR não é ingresso nem check-in.",
      "Concilie participação genuína confirmada e conversões elegíveis antes de qualquer pagamento aprovado. Não conte todo visitante como participante."
    ]
  },
  "launch-a-brand-activation": {
    "title": "Planeje uma ativação de marca",
    "summary": "Conecte um produto, oferta ou evento genuíno a um resultado mensurável.",
    "action": "Explorar soluções para marcas",
    "steps": [
      "Escolha a ação real do cliente, público e objeto de origem. Use descoberta nativa, local elegível ou canais aprovados quando relevante.",
      "Defina estoque genuíno, local, horário, consentimento e provas. Revise orçamento, financiamento e permissão antes de distribuição ou incentivos pagos.",
      "Um plano salvo não é uma ativação publicada. Meça resultados verificados e custos separadamente de exposição, projeções e interesse não verificado."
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
    "title": "Planeje uma campanha em loja ou teste de produto",
    "summary": "Conecte estoque real, local e promoção programada a um teste mensurável.",
    "action": "Explorar soluções de ativação",
    "steps": [
      "Escolha lojas, praças ou eventos autorizados com estoque confirmado e agenda real. Combine pessoal e cobertura geográfica.",
      "Defina condições e elegibilidade; planeje descoberta nativa, posições patrocinadas identificadas, QR ou distribuição autorizada sem inventar disponibilidade.",
      "Meça testes registrados separadamente de exposições e compras posteriores. Somente resultados verificados independentemente cumprem os termos acordados."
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
    "title": "Crie parcerias comunitárias úteis",
    "summary": "Crie participação significativa e considere separadamente parcerias comerciais transparentes.",
    "action": "Explorar parcerias comunitárias",
    "steps": [
      "Ouça necessidades reais e use Cenas ou atividade comunitária para identificar parceiros; pertencer não implica resultado pago.",
      "Divulgue patrocínios e combine participação real, provas, consentimento e atribuição. Um plano privado, compartilhamento ou contribuição não gera dinheiro automaticamente.",
      "Revise primeiro participação verificada e benefício comunitário. Pontos, Chaves, Peças ou recompensas financiadas exigem elegibilidade e direitos aprovados separadamente; não há valor garantido."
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
    "title": "Execute uma rotina semanal de participação",
    "summary": "Ajude membros a descobrir, contribuir, compartilhar e retornar por meio de um ritual útil.",
    "action": "Explorar ferramentas comunitárias",
    "steps": [
      "Convide uma pergunta ou necessidade genuína e revise Momentos, Conteúdo e Lugares relevantes. Um pedido não é demanda verificada nem compra garantida.",
      "Escolha uma oportunidade respaldada por fonte com disponibilidade, titularidade e termos claros. Compartilhar e planejar em privado é útil mesmo com ingressos externos.",
      "Revise contribuições reais, resultados verificados e feedback antes da próxima ação. Uma Memória exige participação verificada independentemente; um clique não promete benefício."
    ]
  },
  "report-campaign-performance": {
    "title": "Relate o desempenho de campanhas",
    "summary": "Separe descoberta nativa, QR e outras exposições de resultados comerciais verificados.",
    "action": "Explorar soluções para agências",
    "steps": [
      "Combine campanha, canal, público, atribuição e definições de medição com o cliente. Identifique posições pagas e use consentimento e financiamento aprovados.",
      "Relate gastos, impressões, cliques, cadastros, contatos aceitos independentemente, pedidos cumpridos e participação verificada separadamente. Não trate números históricos como resultados atuais.",
      "Concilie resultados confirmados e reversões com custos reais, explique limites de fontes e atribuição e recomende o próximo experimento mensurado."
    ]
  }
};

export function getKnowledgeArticles(locale: Locale) {
  const localized = locale === "es-419" ? spanish : locale === "pt-BR" ? portuguese : null;
  return english.map(article => localized ? { ...article, ...localized[article.id as keyof typeof spanish] } : article);
}
