// Presentation only; no change to entry, eligibility or settlement rules.
const en = {
  title:"PromoShare", kicker:"Participation record", intro:"Your verified activity, cycle entries and recorded results.",
  distinction:"PromoShare entries are not event admission tickets, Points, Gems or cash. No reward is guaranteed.",
  entries:"Entries", cycles:"Cycles", history:"Results", overview:"Overview",
  cycleEntries:"Recorded cycle entries", entryCount:"Recorded entries", cycleWeight:"Recorded cycle weight",
  noStanding:"No standing recorded", unavailable:"Not available", notQualified:"Not qualified", inProgress:"In progress", qualified:"Qualified",
  recorded:"Recorded", weight:"Recorded weight", multiplier:"Recorded multiplier",
  entryHistory:"Entry activity", entryHistoryCopy:"The activity, associated cycle and recorded entry count. These records do not establish payout or settlement.",
  noActivity:"No entries recorded", noActivityCopy:"There are no entries in the returned activity history.",
  missingActivity:"Entry history unavailable", missingActivityCopy:"The response did not include entry history. This is not a confirmed zero.",
  resultHistory:"Recorded results", resultHistoryCopy:"Recorded selections and claim status. A claim does not establish settlement.",
  noResults:"No results recorded", missingResults:"Result history unavailable", claimRecorded:"Claim recorded", claimPending:"Selected · claim pending", claimUnknown:"Claim status unavailable",
  noCycles:"No cycles recorded", missingCycles:"Cycle information unavailable", cycleInfo:"View recorded cycle information",
  recordedPool:"Recorded pool", poolNotReported:"Pool not reported", poolUnitsUnverified:"Amount recorded; reward unit not confirmed here.",
  informationOnly:"This view displays records only. It does not spend entries, select winners or issue rewards.",
  signIn:"Sign in to view your record", signInCopy:"Your entries and recorded results are private to your account.",
  unavailableTitle:"PromoShare could not load", unavailableCopy:"We couldn't retrieve your participation record. Try again.",
  retry:"Try again", loading:"Loading your participation record", unknown:"Not reported", goCard:"PromoCard",
  historyLink:"View entries", share:"Share Discover", shareText:"Explore what's happening near you on PROMORANG: ",
  rules:"How entries work", recent:"Recent entries", cycleStatus:"Cycle status", qualification:"Recorded qualification requirements",
  statusUnknown:"Status not reported", winner:"Selected", disqualified:"Disqualified", boosted:"Boost recorded", ended:"Ended" ,
  recordedResults:"Recorded results", activitySource:"Activity", cycle:"Cycle", date:"Date",
  cycleDetail:"Recorded cycle standing", noEligibility:"Eligibility not reported", poolItems:"Recorded pool items",
  sponsorUnknown:"Pool information unavailable", registered:"Recorded", noPrizeUnits:"Reward unit not confirmed"
} as const;
type Copy = { [K in keyof typeof en]: string };
const es: Copy = {
 title:"PromoShare",kicker:"Registro de participación",intro:"Tu actividad verificada, entradas de ciclos y resultados registrados.",
 distinction:"Las entradas de PromoShare no son tickets de admisión, Puntos, Gemas ni efectivo. No garantizan recompensa.",
 entries:"Entradas",cycles:"Ciclos",history:"Resultados",overview:"Resumen",cycleEntries:"Entradas registradas por ciclo",entryCount:"Entradas registradas",cycleWeight:"Peso registrado por ciclo",
 noStanding:"Sin estado registrado",unavailable:"No disponible",notQualified:"No calificado",inProgress:"En curso",qualified:"Calificado",recorded:"Registrado",weight:"Peso registrado",multiplier:"Multiplicador registrado",
 entryHistory:"Actividad de entradas",entryHistoryCopy:"Actividad, ciclo asociado y cantidad registrada de entradas. Estos registros no demuestran pago ni liquidación.",
 noActivity:"No hay entradas registradas",noActivityCopy:"El historial recibido no contiene entradas.",missingActivity:"Historial de entradas no disponible",missingActivityCopy:"La respuesta no incluyó el historial de entradas. No es un cero confirmado.",
 resultHistory:"Resultados registrados",resultHistoryCopy:"Selecciones y estado de reclamo registrados. Un reclamo no demuestra liquidación.",noResults:"No hay resultados registrados",missingResults:"Historial de resultados no disponible",claimRecorded:"Reclamo registrado",claimPending:"Seleccionado · reclamo pendiente",claimUnknown:"Estado de reclamo no disponible",
 noCycles:"No hay ciclos registrados",missingCycles:"Información de ciclos no disponible",cycleInfo:"Ver información registrada del ciclo",recordedPool:"Fondo registrado",poolNotReported:"Fondo no informado",poolUnitsUnverified:"Monto registrado; unidad de recompensa no confirmada aquí.",informationOnly:"Esta vista solo muestra registros. No gasta entradas, selecciona ganadores ni emite recompensas.",
 signIn:"Inicia sesión para ver tu registro",signInCopy:"Tus entradas y resultados son privados de tu cuenta.",unavailableTitle:"No se pudo cargar PromoShare",unavailableCopy:"No pudimos recuperar tu registro de participación. Inténtalo de nuevo.",retry:"Reintentar",loading:"Cargando tu registro de participación",unknown:"No informado",goCard:"PromoCard",historyLink:"Ver entradas",share:"Compartir Descubrir",shareText:"Descubre qué pasa cerca de ti en PROMORANG: ",
 rules:"Cómo funcionan las entradas",recent:"Entradas recientes",cycleStatus:"Estado del ciclo",qualification:"Requisitos de calificación registrados",statusUnknown:"Estado no informado",winner:"Seleccionado",disqualified:"Descalificado",boosted:"Aumento registrado",ended:"Finalizado",recordedResults:"Resultados registrados",activitySource:"Actividad",cycle:"Ciclo",date:"Fecha",cycleDetail:"Estado del ciclo registrado",noEligibility:"Calificación no informada",poolItems:"Elementos registrados del fondo",sponsorUnknown:"Información del fondo no disponible",registered:"Registrado",noPrizeUnits:"Unidad de recompensa no confirmada"
};
const pt: Copy = {
 title:"PromoShare",kicker:"Registro de participação",intro:"Sua atividade verificada, entradas dos ciclos e resultados registrados.",
 distinction:"Entradas do PromoShare não são ingressos de eventos, Pontos, Gemas nem dinheiro. Não garantem recompensa.",
 entries:"Entradas",cycles:"Ciclos",history:"Resultados",overview:"Resumo",cycleEntries:"Entradas registradas por ciclo",entryCount:"Entradas registradas",cycleWeight:"Peso registrado por ciclo",
 noStanding:"Sem status registrado",unavailable:"Indisponível",notQualified:"Não qualificado",inProgress:"Em andamento",qualified:"Qualificado",recorded:"Registrado",weight:"Peso registrado",multiplier:"Multiplicador registrado",
 entryHistory:"Atividade de entradas",entryHistoryCopy:"Atividade, ciclo associado e quantidade registrada. Esses registros não comprovam pagamento nem liquidação.",
 noActivity:"Nenhuma entrada registrada",noActivityCopy:"O histórico recebido não contém entradas.",missingActivity:"Histórico de entradas indisponível",missingActivityCopy:"A resposta não incluiu o histórico. Não é um zero confirmado.",
 resultHistory:"Resultados registrados",resultHistoryCopy:"Seleções e situação de resgate registradas. Um resgate não comprova liquidação.",noResults:"Nenhum resultado registrado",missingResults:"Histórico de resultados indisponível",claimRecorded:"Resgate registrado",claimPending:"Selecionado · resgate pendente",claimUnknown:"Situação de resgate indisponível",
 noCycles:"Nenhum ciclo registrado",missingCycles:"Informações de ciclo indisponíveis",cycleInfo:"Ver informações registradas do ciclo",recordedPool:"Fundo registrado",poolNotReported:"Fundo não informado",poolUnitsUnverified:"Valor registrado; unidade da recompensa não confirmada aqui.",informationOnly:"Esta tela apenas exibe registros. Não gasta entradas, seleciona vencedores nem emite recompensas.",
 signIn:"Entre para ver seu registro",signInCopy:"Suas entradas e resultados são privados da sua conta.",unavailableTitle:"Não foi possível carregar o PromoShare",unavailableCopy:"Não conseguimos recuperar seu registro de participação. Tente novamente.",retry:"Tentar novamente",loading:"Carregando seu registro de participação",unknown:"Não informado",goCard:"PromoCard",historyLink:"Ver entradas",share:"Compartilhar Descobrir",shareText:"Veja o que está acontecendo perto de você no PROMORANG: ",
 rules:"Como funcionam as entradas",recent:"Entradas recentes",cycleStatus:"Status do ciclo",qualification:"Requisitos de qualificação registrados",statusUnknown:"Status não informado",winner:"Selecionado",disqualified:"Desqualificado",boosted:"Aumento registrado",ended:"Encerrado",recordedResults:"Resultados registrados",activitySource:"Atividade",cycle:"Ciclo",date:"Data",cycleDetail:"Status do ciclo registrado",noEligibility:"Qualificação não informada",poolItems:"Itens registrados do fundo",sponsorUnknown:"Informações do fundo indisponíveis",registered:"Registrado",noPrizeUnits:"Unidade da recompensa não confirmada"
};
export const promoshareCopy = {en, "es-419":es, "pt-BR":pt};
