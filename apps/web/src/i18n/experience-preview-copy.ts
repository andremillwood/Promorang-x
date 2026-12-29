export type ExperienceRole = "participant" | "host" | "creator" | "merchant" | "brand";
export type Step = { title: string; summary: string; screen: string; item: string; detail: string };
export type Journey = { role: string; outcome: string; action: string; steps: Step[] };
type Copy = { heading: string; sample: string; image: string; roleLabel: string; prev: string; next: string; stage: string; journeys: Record<ExperienceRole, Journey> };
type RawStep = [string,string,string,string,string];
const step = ([title,summary,screen,item,detail]: RawStep): Step => ({title,summary,screen,item,detail});
const journey = (role:string,outcome:string,action:string,steps:RawStep[]):Journey => ({role,outcome,action,steps:steps.map(step)});
const en:Copy = {
  heading: "See PROMORANG in action.", sample: "Interactive preview · Example only. Nothing is booked, sent or issued.", image: "Illustrative image", roleLabel: "Choose your experience", prev: "Previous step", next: "Next step", stage: "Step {current} of {total}",
  journeys: {
    participant: journey("Explore", "Find your next good thing.", "Explore real Moments", [
      ["Discover","Find something worth doing.","Discover","Coffee & conversation","An example Moment"],
      ["Invite","Give a friend a reason to join you.","The Link","Coffee & conversation","Invitation preview"],
      ["Access","See a benefit and its terms before you claim.","PromoCard","Coffee benefit","Example benefit · eligibility required"],
      ["Attend","Keep entry and attendance separate.","Moment","Coffee & conversation","Entry confirmed by host where supported"],
      ["Connect","Get to know people who choose to connect.","People","Coffee lovers","Example shared interest"],
      ["Keep","See what you have actually earned or collected.","Vault","Moment memory","Example record · no item issued"],
    ]),
    host: journey("Host","Bring people together.","Explore hosting",[
      ["Create","Set the place, time and experience.","Moments","Coffee & conversation","Draft Moment"],
      ["Invite","Share the plan with people who would enjoy it.","The Link","Event invitation","Invitation preview"],
      ["Manage","Track sign-ups and verified entry separately.","Moment Studio","Guest list","Example event management"],
      ["Review","See documented participation and outcomes.","Moment Studio","Event recap","Example report · no results claimed"],
    ]),
    creator: journey("Create","Turn influence into opportunities.","Explore creator tools",[
      ["Find","Choose a relevant, available opportunity.","Discover","Coffee & conversation","Example Moment"],
      ["Share","Make something worth sharing.","Content","Moment story","Example post draft"],
      ["Review","See verified outcomes, not assumed earnings.","Activity","Attributed participation","Example report · no earnings claimed"],
    ]),
    merchant: journey("Merchant","Give people a reason to visit.","Explore merchant tools",[
      ["Offer","Set a benefit and the conditions to use it.","Offers","Coffee benefit","Example offer draft"],
      ["Welcome","Validate eligible benefits in store.","Merchant station","PromoCard","Example validation · no redemption"],
      ["Review","See the activity that was actually recorded.","Activity","Benefit activity","Example report · no sale claimed"],
    ]),
    brand: journey("Brand","Put your product in people's hands.","Explore brand tools",[
      ["Choose","Find an audience or experience worth supporting.","Campaigns","Coffee & conversation","Example audience"],
      ["Plan","Define the offer or activation and confirm terms.","Campaigns","Product sampling","Example proposal · no commitment"],
      ["Review","See recorded delivery and participation evidence.","Campaign report","Activation recap","Example report · no results claimed"],
    ]),
  },
};
const es:Copy = {
  heading:"PROMORANG en acción.",sample:"Vista interactiva · Solo un ejemplo. No se reserva, envía ni emite nada.",image:"Imagen ilustrativa",roleLabel:"Elige tu experiencia",prev:"Paso anterior",next:"Siguiente paso",stage:"Paso {current} de {total}",
  journeys:{
    participant:journey("Explorar","Encuentra tu próximo buen plan.","Explorar Moments reales",[
      ["Descubre","Encuentra algo que valga la pena hacer.","Descubrir","Café y conversación","Un Moment de ejemplo"],["Invita","Dale a un amigo una razón para acompañarte.","The Link","Café y conversación","Vista de invitación"],["Accede","Consulta un beneficio y sus condiciones antes de solicitarlo.","PromoCard","Beneficio de café","Ejemplo · requiere elegibilidad"],["Asiste","Distingue el acceso de la asistencia.","Moment","Café y conversación","Acceso confirmado por el anfitrión si está disponible"],["Conecta","Conoce a quienes elijan conectar.","Personas","Amantes del café","Interés compartido de ejemplo"],["Conserva","Consulta lo que realmente has ganado o coleccionado.","Vault","Recuerdo de Moment","Registro de ejemplo · nada emitido"]
    ]),
    host:journey("Organizar","Reúne a las personas.","Explorar organización",[
      ["Crea","Define el lugar, la hora y la experiencia.","Moments","Café y conversación","Borrador de Moment"],["Invita","Comparte el plan con quienes lo disfrutarían.","The Link","Invitación al evento","Vista de invitación"],["Gestiona","Consulta inscripciones y accesos verificados por separado.","Moment Studio","Lista de invitados","Gestión de ejemplo"],["Revisa","Consulta participación y resultados documentados.","Moment Studio","Resumen del evento","Informe de ejemplo · sin resultados reales"]
    ]),
    creator:journey("Crear","Convierte tu influencia en oportunidades.","Explorar herramientas de creación",[
      ["Encuentra","Elige una oportunidad pertinente y disponible.","Descubrir","Café y conversación","Moment de ejemplo"],["Comparte","Crea algo que valga la pena compartir.","Contenido","Historia de Moment","Borrador de ejemplo"],["Revisa","Consulta resultados verificados, no ingresos supuestos.","Actividad","Participación atribuida","Informe de ejemplo · sin ingresos reales"]
    ]),
    merchant:journey("Comercio","Da a las personas una razón para visitarte.","Explorar herramientas de comercio",[
      ["Ofrece","Define un beneficio y sus condiciones.","Ofertas","Beneficio de café","Borrador de oferta"],["Recibe","Valida beneficios elegibles en tu negocio.","Estación comercial","PromoCard","Ejemplo de validación · sin canje"],["Revisa","Consulta la actividad registrada.","Actividad","Actividad del beneficio","Informe de ejemplo · sin venta real"]
    ]),
    brand:journey("Marca","Pon tu producto en manos de las personas.","Explorar herramientas de marca",[
      ["Elige","Encuentra un público o experiencia que valga la pena apoyar.","Campañas","Café y conversación","Público de ejemplo"],["Planifica","Define la activación y confirma las condiciones.","Campañas","Muestras de producto","Propuesta de ejemplo · sin compromiso"],["Revisa","Consulta evidencia de entrega y participación.","Informe de campaña","Resumen de activación","Informe de ejemplo · sin resultados reales"]
    ]),
  }
};
const pt:Copy = {
  heading:"PROMORANG em ação.",sample:"Prévia interativa · Apenas exemplo. Nada é reservado, enviado ou emitido.",image:"Imagem ilustrativa",roleLabel:"Escolha sua experiência",prev:"Etapa anterior",next:"Próxima etapa",stage:"Etapa {current} de {total}",
  journeys:{
    participant:journey("Explorar","Encontre seu próximo bom programa.","Explorar Moments reais",[
      ["Descubra","Encontre algo que vale a pena fazer.","Descobrir","Café e conversa","Moment de exemplo"],["Convide","Dê a um amigo um motivo para participar.","The Link","Café e conversa","Prévia de convite"],["Acesse","Veja um benefício e suas condições antes de solicitar.","PromoCard","Benefício de café","Exemplo · exige elegibilidade"],["Participe","Diferencie entrada de presença.","Moment","Café e conversa","Entrada confirmada pelo anfitrião quando disponível"],["Conecte","Conheça quem escolher se conectar.","Pessoas","Amantes de café","Interesse compartilhado de exemplo"],["Guarde","Veja o que realmente ganhou ou colecionou.","Vault","Memória de Moment","Registro de exemplo · nada emitido"]
    ]),
    host:journey("Organizar","Reúna as pessoas.","Explorar organização",[
      ["Crie","Defina local, horário e experiência.","Moments","Café e conversa","Rascunho de Moment"],["Convide","Compartilhe o plano com quem vai gostar.","The Link","Convite do evento","Prévia de convite"],["Gerencie","Veja inscrições e entradas verificadas separadamente.","Moment Studio","Lista de convidados","Gestão de exemplo"],["Revise","Veja participação e resultados documentados.","Moment Studio","Resumo do evento","Relatório de exemplo · sem resultados reais"]
    ]),
    creator:journey("Criar","Transforme influência em oportunidades.","Explorar ferramentas de criação",[
      ["Encontre","Escolha uma oportunidade relevante e disponível.","Descobrir","Café e conversa","Moment de exemplo"],["Compartilhe","Crie algo que vale compartilhar.","Conteúdo","História de Moment","Rascunho de exemplo"],["Revise","Veja resultados verificados, não ganhos presumidos.","Atividade","Participação atribuída","Relatório de exemplo · sem ganhos reais"]
    ]),
    merchant:journey("Comércio","Dê às pessoas um motivo para visitar.","Explorar ferramentas comerciais",[
      ["Ofereça","Defina um benefício e suas condições.","Ofertas","Benefício de café","Rascunho de oferta"],["Receba","Valide benefícios elegíveis na loja.","Estação comercial","PromoCard","Exemplo de validação · sem resgate"],["Revise","Veja a atividade realmente registrada.","Atividade","Atividade do benefício","Relatório de exemplo · sem venda real"]
    ]),
    brand:journey("Marca","Coloque seu produto nas mãos das pessoas.","Explorar ferramentas de marca",[
      ["Escolha","Encontre um público ou experiência para apoiar.","Campanhas","Café e conversa","Público de exemplo"],["Planeje","Defina a ativação e confirme as condições.","Campanhas","Amostras de produto","Proposta de exemplo · sem compromisso"],["Revise","Veja evidências de entrega e participação.","Relatório de campanha","Resumo da ativação","Relatório de exemplo · sem resultados reais"]
    ]),
  }
};
export const experiencePreviewCopy = (locale:string):Copy => locale === "es-419" ? es : locale === "pt-BR" ? pt : en;

// Illustrative read-only field labels, not real records, prices or metrics.
type FieldSet = [string,string][];
const enFields: Record<ExperienceRole, FieldSet[]> = {
 participant: [[["Category","Social"],["Place","Example café"]],[["Reason","Come for coffee?"],["Recipient","Not selected"]],[["Terms","See eligibility"],["Status","Not claimed"]],[["Admission","Host confirmation"],["Attendance","Separate record"]],[["Interest","Coffee lovers"],["Connection","Opt-in"]],[["Collection","Moment memories"],["Ownership","Example only"]]],
 host: [[["Venue","To be selected"],["Schedule","To be confirmed"]],[["Audience","Shared interests"],["Invitation","Not sent"]],[["Sign-ups","Example only"],["Entry","Requires validation"]],[["Attendance","Verified record"],["Recap","Not published"]]],
 creator: [[["Interest","Food & drink"],["Availability","Check listing"]],[["Draft","Moment story"],["Publication","Not published"]],[["Attribution","Verified activity"],["Earnings","Not recorded"]]],
 merchant: [[["Benefit","Example offer"],["Terms","To be confirmed"]],[["Credential","Valid code needed"],["Redemption","Not recorded"]],[["Activity","Verified use"],["Sales","Not recorded"]]],
 brand: [[["Audience","Coffee lovers"],["Host","To be confirmed"]],[["Quantity","To be agreed"],["Delivery","Not confirmed"]],[["Delivery","Evidence required"],["Participation","Not recorded"]]]
};
const esFields: Record<ExperienceRole, FieldSet[]> = {
 participant: [[["Categoría","Social"],["Lugar","Cafetería de ejemplo"]],[["Motivo","¿Vamos por un café?"],["Destinatario","Sin seleccionar"]],[["Condiciones","Ver elegibilidad"],["Estado","Sin solicitar"]],[["Acceso","Confirmación del anfitrión"],["Asistencia","Registro separado"]],[["Interés","Amantes del café"],["Conexión","Voluntaria"]],[["Colección","Recuerdos de Moment"],["Propiedad","Nada emitido"]]],
 host: [[["Lugar","Por seleccionar"],["Horario","Por confirmar"]],[["Público","Intereses compartidos"],["Invitación","No enviada"]],[["Inscripciones","Solo ejemplo"],["Entrada","Requiere validación"]],[["Asistencia","Registro verificado"],["Resumen","No publicado"]]],
 creator: [[["Interés","Comida y bebida"],["Disponibilidad","Ver publicación"]],[["Borrador","Historia de Moment"],["Publicación","No publicada"]],[["Atribución","Actividad verificada"],["Ingresos","Sin registrar"]]],
 merchant: [[["Beneficio","Oferta de ejemplo"],["Condiciones","Por confirmar"]],[["Credencial","Requiere código válido"],["Canje","Sin registrar"]],[["Actividad","Uso verificado"],["Ventas","Sin registrar"]]],
 brand: [[["Público","Amantes del café"],["Anfitrión","Por confirmar"]],[["Cantidad","Por acordar"],["Entrega","Sin confirmar"]],[["Entrega","Requiere evidencia"],["Participación","Sin registrar"]]]
};
const ptFields: Record<ExperienceRole, FieldSet[]> = {
 participant: [[["Categoria","Social"],["Local","Café de exemplo"]],[["Motivo","Vamos tomar café?"],["Destinatário","Não selecionado"]],[["Condições","Ver elegibilidade"],["Estado","Não solicitado"]],[["Entrada","Confirmação do anfitrião"],["Presença","Registro separado"]],[["Interesse","Amantes de café"],["Conexão","Voluntária"]],[["Coleção","Memórias de Moment"],["Propriedade","Nada emitido"]]],
 host: [[["Local","A selecionar"],["Horário","A confirmar"]],[["Público","Interesses compartilhados"],["Convite","Não enviado"]],[["Inscrições","Apenas exemplo"],["Entrada","Exige validação"]],[["Presença","Registro verificado"],["Resumo","Não publicado"]]],
 creator: [[["Interesse","Comida e bebida"],["Disponibilidade","Ver publicação"]],[["Rascunho","História de Moment"],["Publicação","Não publicada"]],[["Atribuição","Atividade verificada"],["Ganhos","Não registrados"]]],
 merchant: [[["Benefício","Oferta de exemplo"],["Condições","A confirmar"]],[["Credencial","Exige código válido"],["Resgate","Não registrado"]],[["Atividade","Uso verificado"],["Vendas","Não registradas"]]],
 brand: [[["Público","Amantes de café"],["Anfitrião","A confirmar"]],[["Quantidade","A combinar"],["Entrega","Não confirmada"]],[["Entrega","Exige evidência"],["Participação","Não registrada"]]]
};
export const previewFields = (locale:string,role:ExperienceRole,index:number) =>
  (locale==="es-419"?esFields:locale==="pt-BR"?ptFields:enFields)[role][index] ?? [];
