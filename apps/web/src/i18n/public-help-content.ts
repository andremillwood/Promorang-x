import type { Locale } from "./translations";

type GuideText = [title: string, summary: string, steps: string[], action?: string];
type FaqText = [question: string, answer: string];
type HelpText = { guides: Record<string, GuideText>; faqs: FaqText[] };

// Translations of the current Help content, not the retired reward and draw model.
export const publicHelpContent: Partial<Record<Locale, HelpText>> = {
  "es-419": {
    guides: {
      "discover-want": ["Empieza por lo que te llama la atención", "Explora lo que te rodea, sigue lo que te interesa y dinos qué buscas si aún no lo encuentras.", ["Abre Descubrir y explora.", "Abre o comparte lo que te interesa, o guárdalo en tu PromoCard.", "Si falta algo que quieres, díselo a PROMORANG.", "Si otras personas quieren algo parecido, ese interés compartido se hace más visible."], "Explorar Descubrimientos"],
      demand: ["Qué significa la demanda", "La demanda muestra lo que la gente quiere. Ayuda a negocios, anfitriones y creadores a decidir cómo responder, pero no es una reserva, compra ni promesa.", ["Dinos qué quieres o vota por una solicitud existente.", "Tu respuesta se suma al interés visible por esa pregunta.", "Una señal fuerte puede atraer la atención de quienes puedan responder.", "Algo solo está disponible cuando un negocio, creador, anfitrión o comunidad realmente lo publica."], "Ver qué quiere la gente"],
      promocard: ["Para qué sirve PromoCard", "PromoCard reúne lo que sigues, los accesos que tienes y aquello en lo que has participado.", ["Sigue un Descubrimiento, una solicitud o un Momento que te interese.", "Vuelve a tu PromoCard para retomar lo que estabas viendo.", "Los accesos recibidos y ofertas reclamadas también pueden guardarse allí.", "La actividad completada y confirmada se distingue de lo que solo estás siguiendo."], "Abrir PromoCard"],
      respond: ["Cómo responder a lo que la gente quiere", "Las marcas, negocios, anfitriones, creadores y comunidades pueden ver dónde surge el interés y decidir si vale la pena responder.", ["Consulta qué pide la gente y de dónde viene el interés.", "Decide si se ajusta a tu público, ubicación, capacidad u objetivos.", "Si es así, publica algo útil: una oferta, Momento, producto, acceso o contenido.", "Mide lo que la gente realmente hace en lugar de asumir que el interés se convertirá en ventas."], "Abrir oportunidades"],
      moment: ["Qué significa un Momento", "Un Momento es algo en lo que puedes participar: una reunión, experiencia u otra oportunidad limitada en el tiempo.", ["Abre el Momento y consulta qué es, dónde ocurre y qué necesitas para participar.", "Si debes iniciar sesión, PROMORANG te devuelve para continuar.", "Confirma tu asistencia o únete cuando estés listo.", "Si se debe comprobar la asistencia, el Momento explica cómo."], "Explorar Momentos"],
      proof: ["Por qué PROMORANG pide pruebas", "Algunas acciones importan más cuando se pueden confirmar. Una prueba distingue entre querer hacer algo y haberlo hecho.", ["Primero realiza la acción: asiste, canjea, compra, envía o completa lo solicitado.", "Presenta pruebas solo cuando la experiencia lo pida.", "Mientras se revisa la prueba, permanece pendiente.", "Una vez confirmada, la acción puede formar parte de tu historial, recompensas o reputación, cuando corresponda."]],
      truth: ["Por qué PROMORANG a veces muestra menos", "Si no hay nada disponible, lo decimos. Preferimos mostrar un estado vacío honesto antes que aparentar más actividad.", ["Un Descubrimiento solo aparece públicamente cuando está listo.", "Una solicitud solo cuenta cuando se guarda correctamente.", "Un clic en tu dispositivo no se considera por sí solo actividad completada.", "Las ofertas, recompensas y resultados aparecen cuando existen."]],
    },
    faqs: [
      ["¿Qué es un Descubrimiento?", "Algo que vale la pena conocer: un lugar, producto, persona, tendencia, idea u oportunidad. No es necesariamente una oferta o evento."],
      ["¿Qué es la demanda?", "Es el interés visible de la gente que pide, elige o vota por algo. Ayuda a decidir qué ofrecer, pero no garantiza que se cree algo."],
      ["¿Qué es una Escena?", "Una comunidad continua en torno a cultura, lugares, personas y Momentos compartidos. Unirte te mantiene cerca, pero no significa que hayas asistido a todos sus Momentos."],
      ["¿Qué es un Momento?", "Algo que está ocurriendo y en lo que realmente puedes participar, como una reunión, experiencia o activación."],
      ["¿Para qué sirve seguir algo en PromoCard?", "Te ayuda a encontrarlo de nuevo y ver cambios relevantes. Seguirlo no reserva un lugar ni otorga acceso por sí solo."],
      ["¿Iniciar sesión completa la acción que empecé?", "No. Iniciar sesión te permite continuar. Aún eliges si confirmas asistencia, reclamas, compras, guardas o presentas pruebas."],
      ["¿PROMORANG garantiza visitas o ventas?", "No. Puede mostrar dónde surge el interés y qué ocurrió después de una respuesta, pero una señal no promete clientes ni ingresos."],
      ["¿Qué debe hacer un negocio o marca con una señal fuerte?", "Evalúa tamaño, fecha, ubicación y contexto. Si encaja, publica algo que realmente puedas cumplir y observa qué hace la gente."],
      ["¿Una confirmación de asistencia equivale a asistir?", "No. Confirma la intención de participar. La asistencia se comprueba por separado cuando el Momento usa registro de entrada u otro método."],
      ["¿Reclamar una oferta equivale a usarla?", "No. Reclamarla te da acceso a la oferta. Aún debes cumplir las condiciones y canjearla con el negocio o anfitrión."],
      ["¿Qué se guarda en Vault?", "El historial y valor duraderos de PROMORANG: recuerdos, actividad confirmada, accesos o recompensas realmente obtenidos o emitidos."],
      ["¿Por qué PROMORANG muestra a veces un estado vacío?", "Porque a veces aún no hay nada. Preferimos decirlo con claridad y darte un siguiente paso en vez de inventar actividad."]
    ]
  },
  "pt-BR": {
    guides: {
      "discover-want": ["Comece pelo que chama sua atenção", "Explore o que está perto, acompanhe o que interessa e diga ao PROMORANG o que procura quando não encontra.", ["Abra Descobrir e explore.", "Abra ou compartilhe o que importa, ou guarde na PromoCard.", "Se não encontrar o que procura, conte ao PROMORANG.", "Se outras pessoas quiserem algo parecido, esse interesse compartilhado ficará mais visível."], "Explorar descobertas"],
      demand: ["O que significa demanda", "A demanda mostra o que as pessoas querem. Ajuda negócios, anfitriões e criadores a decidir como responder, mas não é reserva, compra ou promessa.", ["Conte o que quer ou vote em um pedido existente.", "Sua resposta se soma ao interesse visível pela pergunta.", "Um sinal forte pode chamar a atenção de quem pode responder.", "Algo só fica disponível quando um negócio, criador, anfitrião ou comunidade realmente o publica."], "Ver o que as pessoas querem"],
      promocard: ["Para que serve a PromoCard", "A PromoCard reúne o que você acompanha, os acessos que tem e aquilo de que participou.", ["Acompanhe uma descoberta, um pedido ou um Momento importante para você.", "Volte à PromoCard para retomar o que estava acompanhando.", "Acessos recebidos e ofertas resgatadas também podem ficar ali.", "Atividades concluídas e confirmadas ficam separadas do que você apenas acompanha."], "Abrir PromoCard"],
      respond: ["Como responder ao que as pessoas querem", "Marcas, negócios, anfitriões, criadores e comunidades podem ver onde surge interesse e decidir se vale a pena responder.", ["Veja o que as pessoas pedem e de onde vem o interesse.", "Decida se combina com seu público, localização, capacidade ou objetivos.", "Se combinar, publique algo útil: oferta, Momento, produto, acesso ou conteúdo.", "Meça o que as pessoas realmente fazem, em vez de presumir que o interesse vai virar vendas."], "Abrir oportunidades"],
      moment: ["O que significa um Momento", "Um Momento é algo de que você pode participar: encontro, experiência ou outra oportunidade com duração limitada.", ["Abra o Momento e veja o que é, onde acontece e o que precisa para participar.", "Se precisar entrar na conta, o PROMORANG leva você de volta para continuar.", "Confirme presença ou participe quando estiver pronto.", "Se for necessário comprovar presença, o Momento informa como."], "Explorar Momentos"],
      proof: ["Por que o PROMORANG usa comprovação", "Algumas ações têm mais significado quando podem ser confirmadas. A comprovação distingue a intenção da realização.", ["Realize primeiro a ação: compareça, resgate, compre, envie ou complete o que foi pedido.", "Apresente comprovação somente quando a experiência solicitar.", "A comprovação fica pendente enquanto é analisada.", "Depois de confirmada, a ação pode integrar seu histórico, recompensas ou reputação, quando aplicável."]],
      truth: ["Por que o PROMORANG às vezes mostra menos", "Se nada estiver disponível, dizemos isso. Preferimos mostrar um estado vazio honesto a fingir mais atividade.", ["Uma descoberta só aparece publicamente quando está pronta.", "Um pedido só conta quando é salvo com sucesso.", "Um clique no aparelho não conta sozinho como atividade concluída.", "Ofertas, recompensas e resultados aparecem quando realmente existem."]],
    },
    faqs: [
      ["O que é uma descoberta?", "Algo que vale a pena conhecer: lugar, produto, pessoa, tendência, ideia ou oportunidade. Não é necessariamente uma oferta ou evento."],
      ["O que é demanda?", "É o interesse visível de pessoas pedindo, escolhendo ou votando em algo. Ajuda a decidir o que oferecer, mas não garante que algo será criado."],
      ["O que é uma Cena?", "Um mundo contínuo em torno de cultura, lugares, pessoas e Momentos compartilhados. Participar mantém você por perto, mas não significa que esteve em todos os Momentos."],
      ["O que é um Momento?", "Algo acontecendo do qual você pode realmente participar, como encontro, experiência ou ativação."],
      ["Para que serve acompanhar algo na PromoCard?", "Ajuda a encontrar de novo e ver mudanças relevantes. Acompanhar não reserva lugar nem concede acesso por si só."],
      ["Entrar na conta conclui a ação que comecei?", "Não. Entrar permite continuar. Você ainda escolhe confirmar presença, resgatar, comprar, guardar ou enviar comprovação."],
      ["O PROMORANG garante visitas ou vendas?", "Não. Pode mostrar onde surge interesse e o que aconteceu após uma resposta, mas um sinal não é promessa de clientes ou receita."],
      ["O que um negócio ou marca deve fazer com um sinal forte?", "Avalie tamanho, momento, localização e contexto. Se fizer sentido, publique algo que possa cumprir e veja o que as pessoas fazem."],
      ["Confirmar presença é o mesmo que comparecer?", "Não. Confirma a intenção de participar. A presença é confirmada separadamente quando o Momento utiliza check-in ou outro método."],
      ["Resgatar uma oferta é o mesmo que usá-la?", "Não. Resgatar coloca a oferta à sua disposição. Ainda é preciso seguir as condições e utilizá-la com o negócio ou anfitrião."],
      ["O que fica no Vault?", "Histórico e valor duradouros do PROMORANG: lembranças, atividades confirmadas, acessos ou recompensas realmente conquistados ou emitidos."],
      ["Por que o PROMORANG às vezes mostra um estado vazio?", "Porque às vezes ainda não há nada. Preferimos dizer isso claramente e indicar um próximo passo em vez de inventar atividade."]
    ]
  }
};
