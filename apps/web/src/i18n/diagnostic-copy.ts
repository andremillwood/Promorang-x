type Question = [string,string,string[]];
type FunnelCopy = {title:string;description:string;audience:string;questions:Question[];cta:string};
type DiagnosticCopy = {four:string;account:string;start:string;truth:string;exercise:string;previous:string;next:string;result:string;hypothesis:string;example:string;exampleNote:string;moves:string;keep:string;privacy:string;saveDisclosure:string;marketingConsent:string;save:string;saved:string;saveError:string;more:string;funnels:Record<"scene"|"moment"|"demand"|"creator"|"sponsor",FunnelCopy>};
const en: DiagnosticCopy = {
  "four": "4 questions",
  "account": "No account required",
  "start": "Start the exercise",
  "truth": "Self-assessment only, not measured demand, a prediction, or guaranteed availability.",
  "exercise": "Planning exercise",
  "previous": "Previous question",
  "next": "Next question",
  "result": "Your suggested plan",
  "hypothesis": "A visit hypothesis to test",
  "example": "Illustrative perk",
  "exampleNote": "Examples only. Set and confirm your own price, currency, capacity and eligibility before offering a pilot.",
  "moves": "Suggested next actions",
  "keep": "Keep a copy (optional)",
  "privacy": "Privacy policy",
  "saveDisclosure": "Saving sends your answers, result and contact details to PROMORANG and requests a report email (delivery is not guaranteed). You can continue without saving. Marketing consent is optional.",
  "marketingConsent": "Send me relevant PROMORANG opportunities and updates. I can unsubscribe at any time.",
  "save": "Save and request report",
  "saved": "Your report has been saved. Email delivery is not confirmed.",
  "saveError": "The report was not saved. Try again.",
  "more": "Other free planning tools",
  "funnels": {
    "scene": {
      "title": "Find your Scene.",
      "description": "Explore the rooms, people and Moments that fit your preferences.",
      "audience": "For people who want better plans",
      "questions": [
        [
          "What should a good night give you?",
          "Choose the feeling you want more of.",
          [
            "New energy and surprise",
            "Real conversation",
            "Creative inspiration",
            "A sense of belonging"
          ]
        ],
        [
          "Which room sounds easiest to say yes to?",
          "There is no aspirational answer here.",
          [
            "A lively crowd",
            "A small, curated table",
            "A workshop or studio",
            "A familiar neighbourhood spot"
          ]
        ],
        [
          "What makes showing up feel worthwhile?",
          "Your result will prioritise this.",
          [
            "Meeting the right people",
            "Access I would not find alone",
            "A memory worth keeping",
            "A useful offer or reward"
          ]
        ],
        [
          "When are you easiest to move?",
          "We will avoid plans that fight your real life.",
          [
            "After work",
            "Friday night",
            "Weekend daytime",
            "Sunday reset"
          ]
        ]
      ],
      "cta": "Explore Moments"
    },
    "moment": {
      "title": "Prepare your Moment.",
      "description": "Review your invitation, audience, timing and follow-up before spending on a launch.",
      "audience": "For hosts and community builders",
      "questions": [
        [
          "How quickly can someone understand the human payoff?",
          "Not the agenda—the change they leave with.",
          [
            "In one sentence",
            "After a little explanation",
            "It depends who asks",
            "We are still finding it"
          ]
        ],
        [
          "Who can you reliably reach today?",
          "Count trust, not followers.",
          [
            "A proven returning community",
            "A warm list or group",
            "Several partner audiences",
            "Mostly cold reach"
          ]
        ],
        [
          "How strong is the place and timing?",
          "Friction quietly kills good ideas.",
          [
            "Confirmed and audience-friendly",
            "Likely, with details pending",
            "Several options",
            "Still open"
          ]
        ],
        [
          "What happens after people attend?",
          "A Moment should make the next one easier.",
          [
            "A clear next invitation",
            "A community follow-up",
            "A recap and thank-you",
            "Nothing planned yet"
          ]
        ]
      ],
      "cta": "Propose a Moment"
    },
    "demand": {
      "title": "Plan a nearby visit pilot.",
      "description": "Choose an audience, quiet time and offer for a visit pilot.",
      "audience": "For merchants and venues",
      "questions": [
        [
          "What kind of place are you growing?",
          "We use this to shape the visit, not box you in.",
          [
            "Food or drink",
            "Retail or beauty",
            "Studio or service",
            "Venue or experience"
          ]
        ],
        [
          "Where is the most valuable unused capacity?",
          "Empty capacity is perishable inventory.",
          [
            "Weekday daytime",
            "After work",
            "Late evening",
            "Weekend off-peak"
          ]
        ],
        [
          "What would people tell a friend about?",
          "The offer should amplify a truth you already own.",
          [
            "The atmosphere",
            "A signature product",
            "The people and service",
            "The location or space"
          ]
        ],
        [
          "Which outcome matters first?",
          "One clear outcome makes a better pilot.",
          [
            "More first visits",
            "Higher basket value",
            "Repeat visits",
            "Creator content and awareness"
          ]
        ]
      ],
      "cta": "Explore merchant tools"
    },
    "creator": {
      "title": "Plan your creator impact.",
      "description": "Choose an audience action to test and what evidence you can collect.",
      "audience": "For creators with trusted taste",
      "questions": [
        [
          "What does your audience copy most often?",
          "Look for behaviour, not compliments.",
          [
            "Places I visit",
            "Products I choose",
            "Ideas or skills I teach",
            "Events and communities I join"
          ]
        ],
        [
          "What happens when you make a strong recommendation?",
          "Use the pattern you can honestly repeat.",
          [
            "People visit or buy",
            "People ask for details",
            "People save and share",
            "I have not tracked it"
          ]
        ],
        [
          "Where does your point of view land best?",
          "The best campaign should feel native to your craft.",
          [
            "Short video",
            "Stories and live updates",
            "Long-form guides",
            "In-person hosting"
          ]
        ],
        [
          "What would you most like to prove?",
          "This becomes the spine of your impact record.",
          [
            "I drive turnout",
            "I drive visits or sales",
            "I create valuable content",
            "I grow trusted communities"
          ]
        ]
      ],
      "cta": "Explore creator opportunities"
    },
    "sponsor": {
      "title": "Turn brand presence into behaviour.",
      "description": "Plan a brand activation around a human outcome and one action to measure.",
      "audience": "For brands and agencies",
      "questions": [
        [
          "What should become better for people?",
          "Begin here; mechanics come later.",
          [
            "They discover something new",
            "They feel they belong",
            "They gain useful access",
            "They create or contribute"
          ]
        ],
        [
          "Which behaviour would make this activation meaningful?",
          "Brand, product, content and spend should all point at one action.",
          [
            "Qualified attendance",
            "Visits or redemptions",
            "Creator output",
            "Repeat participation"
          ]
        ],
        [
          "How should the brand show up?",
          "Credibility often comes from restraint — product and story can lead before media does.",
          [
            "Enable the experience",
            "Put the product in the room",
            "Open access",
            "Commission the story"
          ]
        ],
        [
          "What proof is missing from current campaigns?",
          "Your brief will make this visible.",
          [
            "What people actually did",
            "Which creators moved action",
            "What commercial value returned",
            "Why people came back"
          ]
        ]
      ],
      "cta": "Continue as a brand"
    }
  }
};
const es:DiagnosticCopy={
 four:"4 preguntas",account:"No necesitas una cuenta",start:"Comenzar",truth:"Solo autoevaluación, no demanda medida, predicción ni disponibilidad garantizada.",exercise:"Ejercicio de planificación",previous:"Pregunta anterior",next:"Siguiente pregunta",result:"Tu plan sugerido",hypothesis:"Una hipótesis de visita para probar",example:"Beneficio ilustrativo",exampleNote:"Solo ejemplos. Define y confirma precio, moneda, capacidad y requisitos antes de ofrecer una prueba.",moves:"Próximas acciones sugeridas",keep:"Guardar una copia (opcional)",privacy:"Política de privacidad",saveDisclosure:"Al guardar, envías tus respuestas, resultado y datos de contacto a PROMORANG y solicitas un informe por correo (sin garantía de entrega). Puedes continuar sin guardar. El consentimiento de marketing es opcional.",marketingConsent:"Envíenme oportunidades y novedades de PROMORANG. Puedo cancelar la suscripción en cualquier momento.",save:"Guardar y solicitar informe",saved:"Se guardó tu informe. La entrega por correo no está confirmada.",saveError:"No se guardó el informe. Inténtalo de nuevo.",more:"Otras herramientas gratuitas",
 funnels:{
 scene:{title:"Encuentra tu Scene.",description:"Explora qué entornos y planes se ajustan a tus preferencias.",audience:"Para quienes buscan mejores planes",cta:"Explorar Moments",questions:[
 ["¿Qué te gustaría sentir en una buena salida?","Elige lo que más deseas.",["Energía y sorpresa","Conversación auténtica","Inspiración creativa","Sentido de pertenencia"]],
 ["¿En qué entorno te sería más fácil participar?","No hay una respuesta ideal.",["Una multitud animada","Una mesa pequeña y selecta","Un taller o estudio","Un lugar conocido del barrio"]],
 ["¿Qué hace que valga la pena asistir?","Elige lo que valoras.",["Conocer a las personas adecuadas","Acceso difícil de encontrar","Un recuerdo para conservar","Una oferta o beneficio útil"]],
 ["¿Cuándo te resulta más fácil salir?","Elige lo que encaja en tu vida.",["Después del trabajo","Viernes por la noche","Fin de semana de día","Domingo de descanso"]]]},
 moment:{title:"Prepara tu Moment.",description:"Revisa la invitación, el público, el momento y el seguimiento antes de invertir.",audience:"Para anfitriones y comunidades",cta:"Proponer un Moment",questions:[
 ["¿Qué tan fácil es entender el beneficio para las personas?","No la agenda, sino lo que obtienen.",["En una frase","Con algo de explicación","Depende de quién pregunte","Aún lo estamos definiendo"]],
 ["¿A quién puedes llegar hoy con confianza?","Cuenta la confianza, no seguidores.",["Una comunidad que vuelve","Una lista o grupo cercano","Varios públicos de socios","Principalmente público nuevo"]],
 ["¿Qué tan adecuados son el lugar y horario?","Considera los obstáculos.",["Confirmados y adecuados al público","Probables, con detalles pendientes","Varias opciones","Aún abiertos"]],
 ["¿Qué sucede después de la asistencia?","Haz que sea más fácil volver.",["Una próxima invitación","Seguimiento comunitario","Resumen y agradecimiento","Nada previsto"]]]},
 demand:{title:"Planifica una prueba de visitas.",description:"Elige un público, horario tranquilo y oferta para probar. No es demanda local medida.",audience:"Para comercios y espacios",cta:"Explorar herramientas comerciales",questions:[
 ["¿Qué tipo de negocio tienes?","Elige el tipo de visita.",["Comida o bebida","Comercio o belleza","Estudio o servicio","Espacio o experiencia"]],
 ["¿Cuándo tienes capacidad disponible?","Elige un horario.",["Días laborables de día","Después del trabajo","Noche tarde","Fin de semana fuera de hora pico"]],
 ["¿Qué recomendarían a un amigo?","Elige una fortaleza real.",["El ambiente","Un producto estrella","Las personas y el servicio","La ubicación o el espacio"]],
 ["¿Qué objetivo importa primero?","Un objetivo para una prueba.",["Más primeras visitas","Mayor valor de compra","Visitas repetidas","Contenido y visibilidad"]]]},
 creator:{title:"Planifica tu impacto creativo.",description:"Elige una acción de tu público y la evidencia que puedes recopilar.",audience:"Para creadores con criterio",cta:"Explorar oportunidades para creadores",questions:[
 ["¿Qué suele imitar tu público?","Observa conductas reales.",["Lugares que visito","Productos que elijo","Ideas o habilidades que enseño","Eventos y comunidades en que participo"]],
 ["¿Qué ocurre cuando recomiendas algo?","Usa un patrón que puedas repetir.",["Visitan o compran","Piden detalles","Guardan y comparten","No lo he medido"]],
 ["¿Qué formato te funciona mejor?","Considera tu práctica.",["Video corto","Historias y transmisiones","Guías extensas","Anfitrión presencial"]],
 ["¿Qué te gustaría demostrar?","Elige un objetivo.",["Genero asistencia","Genero visitas o ventas","Creo contenido valioso","Cultivo comunidades de confianza"]]]},
 sponsor:{title:"Convierte presencia en acción.",description:"Explora una activación que conecte marca, producto y contenido con una acción real que puedas medir.",audience:"Para marcas y agencias",cta:"Continuar como marca",questions:[
 ["¿Qué debería mejorar para las personas?","Empieza por ellas.",["Descubrir algo nuevo","Sentir pertenencia","Obtener acceso útil","Crear o contribuir"]],
 ["¿Qué conducta haría útil esta activación?","Elige una acción.",["Asistencia elegible","Visitas o canjes","Contenido de creadores","Participación repetida"]],
 ["¿Cómo debería participar la marca?","Elige un papel auténtico.",["Facilitar la experiencia","Llevar el producto al lugar","Abrir acceso","Encargar la historia"]],
 ["¿Qué evidencia falta en tus campañas?","Elige lo que necesitas medir.",["Qué hicieron las personas","Qué creadores impulsaron acciones","Qué valor comercial regresó","Por qué volvieron"]]]}
 }};
const pt:DiagnosticCopy={
 four:"4 perguntas",account:"Sem necessidade de conta",start:"Começar",truth:"Apenas autoavaliação, não demanda medida, previsão ou disponibilidade garantida.",exercise:"Exercício de planejamento",previous:"Pergunta anterior",next:"Próxima pergunta",result:"Seu plano sugerido",hypothesis:"Uma hipótese de visita para testar",example:"Benefício ilustrativo",exampleNote:"Somente exemplos. Defina e confirme preço, moeda, capacidade e regras antes de oferecer um teste.",moves:"Próximas ações sugeridas",keep:"Guardar uma cópia (opcional)",privacy:"Política de privacidade",saveDisclosure:"Salvar envia suas respostas, resultado e contato à PROMORANG e solicita um relatório por e-mail (entrega não garantida). Você pode continuar sem salvar. O consentimento de marketing é opcional.",marketingConsent:"Quero receber oportunidades e novidades da PROMORANG. Posso cancelar a inscrição a qualquer momento.",save:"Salvar e solicitar relatório",saved:"Seu relatório foi salvo. A entrega por e-mail não foi confirmada.",saveError:"Não foi possível salvar. Tente novamente.",more:"Outras ferramentas gratuitas",
 funnels:{
 scene:{title:"Encontre sua Scene.",description:"Explore ambientes e planos que combinam com suas preferências.",audience:"Para quem quer planos melhores",cta:"Explorar Moments",questions:[
 ["O que uma boa saída deve proporcionar?","Escolha o que deseja sentir.",["Energia e surpresa","Conversa de verdade","Inspiração criativa","Sentimento de pertencimento"]],
 ["Em qual ambiente seria mais fácil participar?","Não existe resposta ideal.",["Uma multidão animada","Uma pequena mesa selecionada","Um ateliê ou oficina","Um local conhecido do bairro"]],
 ["O que torna a presença valiosa?","Escolha o que valoriza.",["Conhecer as pessoas certas","Acesso difícil de encontrar","Uma memória para guardar","Uma oferta ou benefício útil"]],
 ["Quando você pode sair com mais facilidade?","Escolha o que cabe na sua rotina.",["Depois do trabalho","Sexta à noite","Fim de semana de dia","Domingo de descanso"]]]},
 moment:{title:"Prepare seu Moment.",description:"Revise convite, público, local, horário e acompanhamento antes de investir.",audience:"Para anfitriões e comunidades",cta:"Propor um Moment",questions:[
 ["Quão fácil é entender o benefício para as pessoas?","Não a agenda, mas o que elas levam.",["Em uma frase","Com alguma explicação","Depende de quem pergunta","Ainda estamos definindo"]],
 ["Quem você consegue alcançar hoje?","Conte confiança, não seguidores.",["Uma comunidade que retorna","Uma lista ou grupo próximo","Diversos públicos de parceiros","Principalmente público novo"]],
 ["Quão adequados são o local e horário?","Considere os obstáculos.",["Confirmados e adequados ao público","Prováveis, com detalhes pendentes","Várias opções","Ainda em aberto"]],
 ["O que acontece depois da participação?","Facilite o retorno.",["Um próximo convite","Acompanhamento comunitário","Resumo e agradecimento","Nada planejado"]]]},
 demand:{title:"Planeje um teste de visitas.",description:"Escolha público, horário tranquilo e oferta para testar. Não é demanda local medida.",audience:"Para comércios e espaços",cta:"Explorar ferramentas comerciais",questions:[
 ["Que tipo de negócio você tem?","Escolha o tipo de visita.",["Comida ou bebida","Varejo ou beleza","Estúdio ou serviço","Espaço ou experiência"]],
 ["Quando há capacidade disponível?","Escolha o horário.",["Dia útil de dia","Depois do trabalho","Fim da noite","Fim de semana fora do pico"]],
 ["O que indicariam a um amigo?","Escolha uma qualidade real.",["O ambiente","Um produto especial","As pessoas e o atendimento","A localização ou espaço"]],
 ["Qual objetivo é mais importante primeiro?","Um objetivo para o teste.",["Mais primeiras visitas","Maior valor de compra","Visitas recorrentes","Conteúdo e visibilidade"]]]},
 creator:{title:"Planeje seu impacto criativo.",description:"Escolha uma ação do público e as evidências que você pode coletar.",audience:"Para criadores com gosto e confiança",cta:"Explorar oportunidades para criadores",questions:[
 ["O que seu público costuma imitar?","Observe comportamentos reais.",["Lugares que visito","Produtos que escolho","Ideias ou habilidades que ensino","Eventos e comunidades de que participo"]],
 ["O que acontece quando você recomenda algo?","Use um padrão que possa repetir.",["Visitam ou compram","Pedem detalhes","Salvam e compartilham","Ainda não acompanhei"]],
 ["Qual formato funciona melhor para você?","Considere sua prática.",["Vídeo curto","Stories e transmissões","Guias longos","Anfitrião presencial"]],
 ["O que você mais gostaria de demonstrar?","Escolha um objetivo.",["Gero presença","Gero visitas ou vendas","Crio conteúdo valioso","Cultivo comunidades de confiança"]]]},
 sponsor:{title:"Transforme presença em ação.",description:"Explore uma ativação que conecta marca, produto e conteúdo a uma ação real que possa medir.",audience:"Para marcas e agências",cta:"Continuar como marca",questions:[
 ["O que deve melhorar para as pessoas?","Comece por elas.",["Descobrir algo novo","Sentir pertencimento","Obter acesso útil","Criar ou contribuir"]],
 ["Qual comportamento tornaria a ativação relevante?","Escolha uma ação.",["Presença elegível","Visitas ou resgates","Conteúdo de criadores","Participação recorrente"]],
 ["Qual deve ser o papel da marca?","Escolha um papel autêntico.",["Viabilizar a experiência","Levar o produto ao local","Abrir acesso","Encomendar a história"]],
 ["Que evidência falta nas suas campanhas?","Escolha o que medir.",["O que as pessoas fizeram","Quais criadores geraram ações","Qual valor comercial retornou","Por que as pessoas voltaram"]]]}
 }};
export const diagnosticCopy = {en,"es-419":es,"pt-BR":pt};
const planShells = (locale:string,key:DiagnosticKey) => {
 const plans={
 en:{
 scene:{moves:["Follow one Scene that matches your pace","Choose a Moment with a clear host and invitation","Invite someone or explore a guest list if available"]},
 moment:{moves:["Rewrite your invitation as one human outcome","Identify the first people you can personally reach","Plan a follow-up invitation before launch"]},
 demand:{moves:["Choose a small time window","Draft an eligible perk with terms and capacity you approve","Record confirmed visits and review results before repeating"]},
 creator:{moves:["Choose a single behaviour to measure","Design a brief around your usual format","Record verified actions instead of treating views as conversion"]},
 sponsor:{moves:["Write the human promise before choosing media","Select a clear participation action and eligibility","Agree scope, costs and verification before testing"]}},
 es:{
 scene:{moves:["Sigue una Scene acorde con tu ritmo","Elige un Moment con anfitrión e invitación claros","Invita a alguien o consulta una lista de invitados si existe"]},
 moment:{moves:["Expresa la invitación como un beneficio humano","Identifica a las primeras personas a quienes puedes llegar","Planifica la próxima invitación antes de lanzar"]},
 demand:{moves:["Elige un horario pequeño","Redacta un beneficio con condiciones y capacidad aprobadas","Registra visitas confirmadas y revisa resultados antes de repetir"]},
 creator:{moves:["Elige una conducta para medir","Diseña un encargo en tu formato habitual","Registra acciones verificadas, no vistas como conversiones"]},
 sponsor:{moves:["Define el beneficio humano antes de elegir medios","Selecciona una acción y requisitos claros","Acuerda alcance, costos y verificación antes de probar"]}},
 pt:{
 scene:{moves:["Siga uma Scene que combine com seu ritmo","Escolha um Moment com anfitrião e convite claros","Convide alguém ou consulte uma lista de convidados se disponível"]},
 moment:{moves:["Expresse o convite como um benefício humano","Identifique as primeiras pessoas que você consegue alcançar","Planeje o próximo convite antes de lançar"]},
 demand:{moves:["Escolha um intervalo curto","Redija um benefício com regras e capacidade aprovadas","Registre visitas confirmadas e revise resultados antes de repetir"]},
 creator:{moves:["Escolha um comportamento para medir","Desenhe um briefing no formato habitual","Registre ações verificadas, não visualizações como conversão"]},
 sponsor:{moves:["Defina o benefício humano antes de escolher a mídia","Selecione uma ação e regras claras","Acorde escopo, custos e verificação antes do teste"]}}
 };
 return (locale==='es-419'?plans.es:locale==='pt-BR'?plans.pt:plans.en)[key];
}

// The preview describes what the free planning tool produces, not live inventory.
type DiagnosticToolPreview = {
  preview:string;
  resultBased:string;
  tools:Record<"scene"|"moment"|"demand"|"creator"|"sponsor",{title:string;description:string}>;
};
export const diagnosticToolPreview:Record<"en"|"es-419"|"pt-BR",DiagnosticToolPreview> = {
 en:{preview:"Example plan",resultBased:"Based on your answers",tools:{
  scene:{title:"A creative Saturday",description:"Find a workshop or studio to explore."},
  moment:{title:"A workshop worth showing up for",description:"Clarify the invitation and who to invite."},
  demand:{title:"A weekday café visit",description:"Choose a quiet time, offer and visit goal."},
  creator:{title:"A local discovery video",description:"Choose the action you want viewers to take."},
  sponsor:{title:"A brand sampling experience",description:"Choose what people do and how to verify it."}
 }},
 "es-419":{preview:"Ejemplo de plan",resultBased:"Según tus respuestas",tools:{
  scene:{title:"Un sábado creativo",description:"Explora un taller o estudio."},
  moment:{title:"Un taller que vale la pena",description:"Aclara la invitación y a quién invitar."},
  demand:{title:"Una visita al café entre semana",description:"Elige un horario tranquilo, oferta y objetivo."},
  creator:{title:"Un video de descubrimiento local",description:"Elige la acción que quieres impulsar."},
  sponsor:{title:"Una experiencia de degustación",description:"Elige una acción y cómo verificarla."}
 }},
 "pt-BR":{preview:"Exemplo de plano",resultBased:"Com base nas suas respostas",tools:{
  scene:{title:"Um sábado criativo",description:"Explore um ateliê ou oficina."},
  moment:{title:"Uma oficina que vale a pena",description:"Defina o convite e quem convidar."},
  demand:{title:"Uma visita ao café em dia útil",description:"Escolha horário tranquilo, oferta e objetivo."},
  creator:{title:"Um vídeo de descoberta local",description:"Escolha a ação que quer estimular."},
  sponsor:{title:"Uma experiência de degustação",description:"Escolha uma ação e como verificá-la."}
 }}
};

// Index-based phrase banks use canonical question order, not string interpolation
// of display labels. Each phrase is grammatically authored for its own locale.
type DiagnosticKey = keyof typeof diagnosticCopy.en.funnels;
type Four = readonly [string,string,string,string];
type InsightPhrases = Record<DiagnosticKey,readonly [Four,Four,Four,Four]>;
const insightPhrases:Record<"en"|"es-419"|"pt-BR",InsightPhrases> = {
 en:{
  scene:[
   ["fresh energy and surprise","real conversation","creative inspiration","a sense of belonging"],
   ["a lively gathering","a small, curated table","a workshop or studio","a familiar local spot"],
   ["meeting new people","finding a new kind of access","making a memory worth keeping","finding a useful offer"],
   ["after work","on Friday night","during the weekend","on a relaxed Sunday"]
  ],
  moment:[
   ["Keep your promise to one clear sentence.","Simplify the invitation into one sentence.","Choose one audience and clarify the invitation.","Define what people will get before inviting them."],
   ["Start with your returning community.","Invite your warm list first.","Agree how partners will invite their audiences.","Start with a small group you can reach directly."],
   ["Confirm the venue and time in writing.","Confirm the remaining venue details.","Choose and confirm one venue.","Find a suitable venue before launch."],
   ["Include your next invitation.","Plan the community follow-up.","Schedule the recap and thank-you.","Decide how you'll invite people back."]
  ],
  demand:[
   ["a food or drink visit","a retail or beauty visit","a studio or service visit","a venue visit"],
   ["during a quiet weekday window","after work","late in the evening","during a quieter weekend window"],
   ["a memorable atmosphere","your signature product","personal service","the appeal of your space"],
   ["confirmed first visits","actual purchase value","verified return visits","creator content and its reach, with permission"]
  ],
  creator:[
   ["places you visit","products you choose","ideas or skills you teach","events or communities you join"],
   ["Record confirmed visits or purchases where possible.","Use requests for details as a signal; verify later actions separately.","Record saves and shares without counting them as sales.","Start tracking audience responses before claiming an outcome."],
   ["a short video","Stories or a live update","a longer guide","an in-person event"],
   ["encourage real attendance","encourage visits or purchases","create useful content","build a trusted community"]
  ],
  sponsor:[
   ["discover something new","feel a sense of belonging","gain useful access","create or contribute"],
   ["eligible attendance","confirmed visits or redemptions","creator output","repeat participation"],
   ["Enable the experience.","Bring the product into an appropriate setting.","Make useful access part of the plan.","Commission the story with agreed rights."],
   ["record what people actually did","verify which creator referrals led to action","measure agreed commercial outcomes","learn why participants returned"]
  ]
 },
 "es-419":{
  scene:[
   ["energía y sorpresa","conversación auténtica","inspiración creativa","sentido de pertenencia"],
   ["una reunión animada","una mesa pequeña y selecta","un taller o estudio","un lugar conocido del barrio"],
   ["conocer gente nueva","encontrar nuevas formas de acceso","crear un recuerdo","encontrar una oferta útil"],
   ["después del trabajo","el viernes por la noche","durante el fin de semana","un domingo tranquilo"]
  ],
  moment:[
   ["Mantén la propuesta en una frase clara.","Simplifica la invitación en una frase.","Elige un público y aclara la invitación.","Define qué se llevará la gente antes de invitarla."],
   ["Empieza con tu comunidad habitual.","Invita primero a tu grupo cercano.","Acuerda cómo invitarán sus públicos los socios.","Empieza con un grupo pequeño al que puedas contactar."],
   ["Confirma por escrito el lugar y la hora.","Confirma los detalles pendientes del lugar.","Elige y confirma un lugar.","Encuentra un lugar adecuado antes de lanzar."],
   ["Incluye tu próxima invitación.","Planifica el seguimiento comunitario.","Programa el resumen y agradecimiento.","Decide cómo invitarás a la gente de nuevo."]
  ],
  demand:[
   ["una visita a un negocio de comida o bebida","una visita a un comercio o salón de belleza","una visita a un estudio o servicio","una visita a un espacio de experiencias"],
   ["en un horario tranquilo entre semana","después del trabajo","tarde en la noche","en un horario tranquilo del fin de semana"],
   ["un ambiente memorable","tu producto estrella","la atención personal","el atractivo de tu espacio"],
   ["las primeras visitas confirmadas","el valor real de compra","las visitas repetidas verificadas","el contenido y alcance de creadores, con permiso"]
  ],
  creator:[
   ["los lugares que visitas","los productos que eliges","las ideas o habilidades que enseñas","los eventos o comunidades en los que participas"],
   ["Registra las visitas o compras confirmadas cuando sea posible.","Usa las consultas como señal; verifica por separado las acciones posteriores.","Registra guardados y compartidos sin contarlos como ventas.","Empieza a registrar las respuestas antes de afirmar un resultado."],
   ["un video corto","Historias o una transmisión en vivo","una guía más extensa","un evento presencial"],
   ["fomentar la asistencia real","fomentar visitas o compras","crear contenido útil","cultivar una comunidad de confianza"]
  ],
  sponsor:[
   ["descubrir algo nuevo","sentir pertenencia","obtener acceso útil","crear o contribuir"],
   ["la asistencia elegible","las visitas o canjes confirmados","el contenido de creadores","la participación repetida"],
   ["Facilita la experiencia.","Lleva el producto a un entorno adecuado.","Incluye acceso útil en el plan.","Encarga el contenido con derechos acordados."],
   ["registra lo que hicieron las personas","verifica qué recomendaciones de creadores llevaron a una acción","mide los resultados comerciales acordados","investiga por qué volvieron los participantes"]
  ]
 },
 "pt-BR":{
  scene:[
   ["energia e surpresa","conversa de verdade","inspiração criativa","sentimento de pertencimento"],
   ["um encontro animado","uma mesa pequena e selecionada","um ateliê ou oficina","um local conhecido do bairro"],
   ["conhecer gente nova","encontrar novas formas de acesso","criar uma lembrança","encontrar uma oferta útil"],
   ["depois do trabalho","na sexta à noite","durante o fim de semana","em um domingo tranquilo"]
  ],
  moment:[
   ["Mantenha a proposta em uma frase clara.","Simplifique o convite em uma frase.","Escolha um público e esclareça o convite.","Defina o que as pessoas receberão antes de convidá-las."],
   ["Comece pela sua comunidade habitual.","Convide primeiro o grupo próximo.","Combine como os parceiros convidarão seus públicos.","Comece com um grupo pequeno que você consegue alcançar."],
   ["Confirme por escrito o local e horário.","Confirme os detalhes pendentes do local.","Escolha e confirme um local.","Encontre um local adequado antes de lançar."],
   ["Inclua o próximo convite.","Planeje o acompanhamento comunitário.","Agende o resumo e agradecimento.","Decida como convidará as pessoas a voltar."]
  ],
  demand:[
   ["uma visita a um negócio de comida ou bebida","uma visita a uma loja ou salão de beleza","uma visita a um estúdio ou serviço","uma visita a um espaço de experiências"],
   ["em um horário tranquilo de dia útil","depois do trabalho","no fim da noite","em um horário tranquilo do fim de semana"],
   ["um ambiente memorável","seu produto especial","o atendimento pessoal","o atrativo do seu espaço"],
   ["as primeiras visitas confirmadas","o valor real da compra","as visitas recorrentes verificadas","o conteúdo e alcance de criadores, com autorização"]
  ],
  creator:[
   ["os lugares que você visita","os produtos que você escolhe","as ideias ou habilidades que você ensina","os eventos ou comunidades de que você participa"],
   ["Registre visitas ou compras confirmadas quando possível.","Use pedidos de detalhes como sinal; verifique ações posteriores separadamente.","Registre salvamentos e compartilhamentos sem contá-los como vendas.","Comece a acompanhar as respostas antes de afirmar um resultado."],
   ["um vídeo curto","Stories ou uma transmissão ao vivo","um guia mais longo","um evento presencial"],
   ["incentivar presença real","incentivar visitas ou compras","criar conteúdo útil","cultivar uma comunidade de confiança"]
  ],
  sponsor:[
   ["descobrir algo novo","sentir pertencimento","obter acesso útil","criar ou contribuir"],
   ["presença elegível","visitas ou resgates confirmados","conteúdo de criadores","participação recorrente"],
   ["Viabilize a experiência.","Leve o produto para um ambiente adequado.","Inclua acesso útil no plano.","Encomende o conteúdo com direitos combinados."],
   ["registre o que as pessoas fizeram","verifique quais indicações de criadores geraram ações","meça os resultados comerciais acordados","investigue por que os participantes voltaram"]
  ]
 }
};
const normalizedLocale=(locale:string) => locale==="es-419"?"es-419":locale==="pt-BR"?"pt-BR":"en";
const validIndex=(index:number|undefined) => typeof index==="number"&&Number.isInteger(index)&&index>=0&&index<4?index:0;
export function localizedPlan(locale:string,key:DiagnosticKey,indices:readonly number[]){
 const l=normalizedLocale(locale);
 const [a,b,c,d]=insightPhrases[l][key].map((phrases,i)=>phrases[validIndex(indices[i])]);
 const insight=l==="en"?({
  scene:`Try ${b} ${d} for ${a}. Prioritize ${c}.`,
  moment:`${a} ${b} ${c} ${d}`,
  demand:`Test ${a} ${b}. Lead with ${c}; track ${d}.`,
  creator:`Create ${c} about ${a} to ${d}. ${b}`,
  sponsor:`Help people ${a}. ${c} Target ${b}; ${d}.`
 }[key]):l==="es-419"?({
  scene:`Prueba ${b} ${d} para encontrar ${a}. Prioriza ${c}.`,
  moment:`${a} ${b} ${c} ${d}`,
  demand:`Prueba ${a} ${b}. Destaca ${c} y registra ${d}.`,
  creator:`Crea ${c} sobre ${a} para ${d}. ${b}`,
  sponsor:`Ayuda a las personas a ${a}. ${c} Busca ${b} y ${d}.`
 }[key]):({
  scene:`Experimente ${b} ${d} para encontrar ${a}. Priorize ${c}.`,
  moment:`${a} ${b} ${c} ${d}`,
  demand:`Teste ${a} ${b}. Destaque ${c} e registre ${d}.`,
  creator:`Crie ${c} sobre ${a} para ${d}. ${b}`,
  sponsor:`Ajude as pessoas a ${a}. ${c} Busque ${b} e ${d}.`
 }[key]);
 const shell=planShells(locale,key);
 const titleOptions:Record<DiagnosticKey,Four>=l==="en"?{
  scene:["Try a lively gathering","Try a small gathering","Explore a workshop","Revisit a local favourite"],
  moment:["Prepare your invitation","Confirm your venue details","Choose a venue","Find a venue first"],
  demand:["Test for first-time visits","Test a higher-value visit","Give people a reason to return","Test a creator-led visit"],
  creator:["Plan a short video","Plan a Story or live update","Plan a longer guide","Plan an in-person event"],
  sponsor:["Plan for eligible attendance","Plan a visit or redemption","Plan creator content","Invite people to return"]
 }:l==="es-419"?{
  scene:["Prueba una reunión animada","Prueba una reunión pequeña","Explora un taller","Vuelve a un lugar conocido"],
  moment:["Prepara tu invitación","Confirma los detalles del lugar","Elige un lugar","Encuentra un lugar primero"],
  demand:["Prueba cómo atraer primeras visitas","Prueba una visita de mayor valor","Da un motivo para volver","Prueba una visita con creadores"],
  creator:["Planifica un video corto","Planifica una historia o transmisión","Planifica una guía extensa","Planifica un evento presencial"],
  sponsor:["Planifica asistencia elegible","Planifica visitas o canjes","Planifica contenido creativo","Invita a la gente a volver"]
 }:{
  scene:["Experimente um encontro animado","Experimente um encontro pequeno","Explore uma oficina","Volte a um local conhecido"],
  moment:["Prepare seu convite","Confirme os detalhes do local","Escolha um local","Encontre um local primeiro"],
  demand:["Teste como atrair primeiras visitas","Teste uma visita de maior valor","Dê um motivo para voltar","Teste uma visita com criadores"],
  creator:["Planeje um vídeo curto","Planeje um Story ou transmissão","Planeje um guia mais longo","Planeje um evento presencial"],
  sponsor:["Planeje presença elegível","Planeje visitas ou resgates","Planeje conteúdo criativo","Convide as pessoas a voltar"]
 };
 const titleIndex={scene:1,moment:2,demand:3,creator:2,sponsor:1}[key];
 const title=titleOptions[key][validIndex(indices[titleIndex])];
 const firstAction=l==="en"?({
  scene:`Browse Discover for ${b} ${d}.`,
  moment:["Ask returning attendees to review your draft invitation.","Ask your warm list to review the invitation.","Send partners a draft invitation to review.","Ask a small group you can personally reach to review the invitation."][validIndex(indices[1])],
  demand:`Set a small pilot ${b} and draft an offer around ${c}.`,
  creator:`Draft a brief for ${c}; decide how to ${d}.`,
  sponsor:`Draft a brief targeting ${b}; agree on one way to verify it.`
 }[key]):l==="es-419"?({
  scene:`Explora Discover para encontrar ${b} ${d}.`,
  moment:["Pide a asistentes habituales que revisen tu invitación.","Pide a tu grupo cercano que revise la invitación.","Envía un borrador a tus socios para que lo revisen.","Pide a un grupo pequeño de contactos directos que revise la invitación."][validIndex(indices[1])],
  demand:`Define una prueba pequeña ${b} con una oferta que destaque ${c}.`,
  creator:`Redacta un encargo para ${c}; decide cómo ${d}.`,
  sponsor:`Redacta un plan para ${b} y acuerda cómo comprobar el resultado.`
 }[key]):({
  scene:`Explore Discover para encontrar ${b} ${d}.`,
  moment:["Peça a participantes habituais que revisem seu convite.","Peça a seu grupo próximo que revise o convite.","Envie um rascunho aos parceiros para revisão.","Peça a um grupo pequeno de contatos diretos que revise o convite."][validIndex(indices[1])],
  demand:`Defina um teste pequeno ${b} com uma oferta que destaque ${c}.`,
  creator:`Crie um briefing para ${c}; decida como ${d}.`,
  sponsor:`Redija um plano para ${b} e combine como verificar.`
 }[key]);
 return {...shell,title,insight,moves:[firstAction,...shell.moves.slice(1)]};
}

type DemandBoardCopy = {labels:Four; audience:Four; offer:Four; example:Four; exampleLabel:string};
const demandBoards:Record<"en"|"es-419"|"pt-BR",DemandBoardCopy>={
 en:{
  labels:["Time to test","Audience to invite","Offer idea","What to track"],
  audience:["Nearby people looking for somewhere to eat or drink.","Nearby shoppers or people interested in a beauty service.","People interested in a session, class or appointment.","People looking for a reason to visit your venue."],
  offer:["A small welcome experience that suits your atmosphere.","A tasting or demonstration of your signature product.","A host-led welcome or appointment with personal service.","A short tour or reserved space, if capacity allows."],
  example:["A welcome tasting under agreed offer terms.","A sample of a signature item under agreed terms.","A scheduled welcome with a member of staff.","A reserved visit at a time you can accommodate."],
  exampleLabel:"Illustrative offer"
 },
 "es-419":{
  labels:["Horario para probar","Público para invitar","Idea de oferta","Qué registrar"],
  audience:["Personas cercanas que buscan dónde comer o beber.","Compradores cercanos o personas interesadas en belleza.","Personas interesadas en una sesión, clase o cita.","Personas que buscan un motivo para visitar tu espacio."],
  offer:["Una pequeña bienvenida acorde con tu ambiente.","Una degustación o demostración de tu producto estrella.","Una bienvenida o cita con atención personal.","Un recorrido breve o espacio reservado, si hay capacidad."],
  example:["Una degustación de bienvenida con condiciones acordadas.","Una muestra de un producto estrella con condiciones acordadas.","Una bienvenida programada con un miembro del equipo.","Una visita reservada en un horario disponible."],
  exampleLabel:"Oferta ilustrativa"
 },
 "pt-BR":{
  labels:["Horário para testar","Público para convidar","Ideia de oferta","O que registrar"],
  audience:["Pessoas próximas que buscam onde comer ou beber.","Compradores próximos ou pessoas interessadas em beleza.","Pessoas interessadas em uma sessão, aula ou consulta.","Pessoas que procuram um motivo para visitar seu espaço."],
  offer:["Uma pequena recepção que combine com seu ambiente.","Uma degustação ou demonstração do seu produto especial.","Uma recepção ou atendimento com serviço personalizado.","Uma visita breve ou espaço reservado, se houver capacidade."],
  example:["Uma degustação de boas-vindas com condições combinadas.","Uma amostra de um produto especial com condições combinadas.","Uma recepção agendada com alguém da equipe.","Uma visita reservada em horário disponível."],
  exampleLabel:"Oferta ilustrativa"
 }
};
export function localizedDemandBoard(locale:string,indices:readonly number[]):readonly (readonly [string,string])[]{
 const l=normalizedLocale(locale), b=demandBoards[l], copy=diagnosticCopy[l].funnels.demand;
 const [business,gap,strength,goal]=[0,1,2,3].map(i=>validIndex(indices[i]));
 // Time and measurement are the selected labels, as standalone values.
 return [[b.labels[0],copy.questions[1][2][gap]],[b.labels[1],b.audience[business]],[b.labels[2],b.offer[strength]],[b.labels[3],copy.questions[3][2][goal]],[b.exampleLabel,b.example[strength]]];
}
