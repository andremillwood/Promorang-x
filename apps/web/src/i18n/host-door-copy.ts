const en = {
  checkIn:"Check in",guests:"Guests",messages:"Messages",tabLabel:"Door Board views",
  sync:"Live sync",offline:"Offline · writes paused",syncUnknown:"Sync time unavailable",lastSync:"Last sync",
  summary:"Guest summary",moreTotals:"More guest totals",held:"Places held",arrivals:"Checked in",passes:"Active passes",cancelled:"Cancelled passes",failed:"Failed messages",
  heldDetail:"Reserved places not yet checked in",arrivalsDetail:"Recorded guest arrivals, including party size",passesDetail:"Confirmed reservations",cancelledDetail:"Cancelled or refunded passes",
  failureDetail:"Failed message records in the returned delivery history; not all are necessarily actionable.",latestCount:"Latest failed messages",statusConflict:"The guest status and arrival timestamp disagree. Refresh before taking action.",
  offlineTitle:"Door Board is offline.",offlineDetail:"The last confirmed roster remains visible. Check-in and message retries are paused until you reconnect.",
  guestPass:"Guest pass",passCode:"Pass code",confirm:"Confirm arrival",passHint:"Enter the code printed on the guest pass.",attendance:"Check-in records attendance for this Moment. It does not settle rewards or create a purchase.",
  guide:"How to check in with a guest pass",guideText:"Use the mobile host scanner for QR codes, or enter the code beneath the guest pass here.",
  noArrival:"No arrival action recorded in this session yet.",lastConfirmed:"Last confirmed arrival",checking:"Checking pass…",retrying:"Retrying message…",arrivalStatus:"Arrival status",messageStatus:"Message retry status",
  already:"{{name}} was already checked in.",confirmed:"{{name}} is checked in.",passError:"Pass not accepted",retryError:"Message retry failed",
  accepted:"The message was accepted for delivery.",notConfirmed:"Retry returned without confirmed delivery. Review message status.",
  guestList:"Door list",searchPlaceholder:"Name, group or code",noGuests:"No guests are recorded.",noMatches:"No guests match your search.",
  individual:"Individual",noMeeting:"No meeting point",recordedArrival:"Recorded arrival",messageFailed:"Message failed",reviewMessage:"Review message issues",
  latestFailed:"Latest failed messages",latestDetail:"Only the latest failed delivery for a listed guest can be retried here.",noLatest:"No latest failed messages to retry.",olderFailures:"Earlier failed records may remain in the returned history.",
  retryMessage:"Retry message",messageIssue:"Message delivery failed",viewGuests:"Open guest list",
  statusConfirmed:"Confirmed",statusCheckedIn:"Checked in",statusCancelled:"Cancelled",statusRefunded:"Refunded",statusUnknown:"Status unavailable"
};
type Copy = typeof en;
const es:Copy = {
 checkIn:"Registrar",guests:"Invitados",messages:"Mensajes",tabLabel:"Vistas de acceso",
 sync:"Sincronización activa",offline:"Sin conexión · cambios pausados",syncUnknown:"Hora de sincronización no disponible",lastSync:"Última sincronización",
 summary:"Resumen de invitados",moreTotals:"Más totales de invitados",held:"Plazas reservadas",arrivals:"Registrados",passes:"Pases activos",cancelled:"Pases cancelados",failed:"Mensajes fallidos",
 heldDetail:"Plazas reservadas sin registrar",arrivalsDetail:"Llegadas registradas, incluido el tamaño del grupo",passesDetail:"Reservas confirmadas",cancelledDetail:"Pases cancelados o reembolsados",
 failureDetail:"Registros fallidos en el historial recibido; no todos permiten una acción.",latestCount:"Últimos mensajes fallidos",statusConflict:"El estado y la hora de llegada no coinciden. Actualiza antes de actuar.",
 offlineTitle:"El panel no tiene conexión.",offlineDetail:"La última lista confirmada sigue visible. El registro y los reintentos están pausados hasta volver a conectarte.",
 guestPass:"Pase de invitado",passCode:"Código del pase",confirm:"Confirmar llegada",passHint:"Introduce el código impreso en el pase.",attendance:"El registro confirma la asistencia a este Momento. No liquida recompensas ni crea una compra.",
 guide:"Cómo registrar un pase de invitado",guideText:"Usa el escáner móvil de anfitrión para códigos QR o introduce aquí el código del pase.",
 noArrival:"Todavía no se ha registrado una llegada en esta sesión.",lastConfirmed:"Última llegada confirmada",checking:"Comprobando pase…",retrying:"Reintentando mensaje…",arrivalStatus:"Estado de llegada",messageStatus:"Estado del reintento",
 already:"{{name}} ya había sido registrado.",confirmed:"{{name}} ha sido registrado.",passError:"Pase no aceptado",retryError:"No se pudo reenviar el mensaje",
 accepted:"El mensaje fue aceptado para su entrega.",notConfirmed:"El reintento no confirmó la entrega. Revisa el estado del mensaje.",
 guestList:"Lista de entrada",searchPlaceholder:"Nombre, grupo o código",noGuests:"No hay invitados registrados.",noMatches:"Ningún invitado coincide con la búsqueda.",
 individual:"Individual",noMeeting:"Sin punto de encuentro",recordedArrival:"Llegada registrada",messageFailed:"Mensaje fallido",reviewMessage:"Revisar problemas de mensajes",
 latestFailed:"Últimos mensajes fallidos",latestDetail:"Solo se puede reintentar el último envío fallido de un invitado de la lista.",noLatest:"No hay últimos mensajes fallidos para reenviar.",olderFailures:"Los fallos anteriores pueden seguir en el historial recibido.",
 retryMessage:"Reintentar mensaje",messageIssue:"Error de entrega",viewGuests:"Abrir lista de invitados",
 statusConfirmed:"Confirmado",statusCheckedIn:"Registrado",statusCancelled:"Cancelado",statusRefunded:"Reembolsado",statusUnknown:"Estado no disponible"
};
const pt:Copy = {
 checkIn:"Check-in",guests:"Convidados",messages:"Mensagens",tabLabel:"Visualizações da entrada",
 sync:"Sincronização ativa",offline:"Offline · alterações pausadas",syncUnknown:"Hora de sincronização indisponível",lastSync:"Última sincronização",
 summary:"Resumo de convidados",moreTotals:"Mais totais de convidados",held:"Vagas reservadas",arrivals:"Presentes",passes:"Passes ativos",cancelled:"Passes cancelados",failed:"Mensagens com falha",
 heldDetail:"Vagas reservadas ainda sem check-in",arrivalsDetail:"Chegadas registradas, incluindo o tamanho do grupo",passesDetail:"Reservas confirmadas",cancelledDetail:"Passes cancelados ou reembolsados",
 failureDetail:"Registros de falha no histórico retornado; nem todos permitem ações.",latestCount:"Últimas mensagens com falha",statusConflict:"O status e o horário da chegada não correspondem. Atualize antes de agir.",
 offlineTitle:"O painel está offline.",offlineDetail:"A última lista confirmada continua visível. Check-in e reenvios ficam pausados até reconectar.",
 guestPass:"Passe de convidado",passCode:"Código do passe",confirm:"Confirmar chegada",passHint:"Digite o código impresso no passe.",attendance:"O check-in registra presença neste Momento. Não liquida recompensas nem cria uma compra.",
 guide:"Como registrar um passe de convidado",guideText:"Use o scanner móvel do anfitrião para códigos QR ou digite aqui o código do passe.",
 noArrival:"Nenhuma chegada registrada nesta sessão.",lastConfirmed:"Última chegada confirmada",checking:"Verificando passe…",retrying:"Reenviando mensagem…",arrivalStatus:"Status da chegada",messageStatus:"Status do reenvio",
 already:"{{name}} já fez check-in.",confirmed:"{{name}} fez check-in.",passError:"Passe não aceito",retryError:"Falha ao reenviar mensagem",
 accepted:"A mensagem foi aceita para entrega.",notConfirmed:"A nova tentativa não confirmou a entrega. Verifique o status.",
 guestList:"Lista de entrada",searchPlaceholder:"Nome, grupo ou código",noGuests:"Nenhum convidado registrado.",noMatches:"Nenhum convidado corresponde à busca.",
 individual:"Individual",noMeeting:"Sem ponto de encontro",recordedArrival:"Chegada registrada",messageFailed:"Falha na mensagem",reviewMessage:"Ver falhas de mensagem",
 latestFailed:"Últimas mensagens com falha",latestDetail:"Apenas a última entrega com falha de um convidado listado pode ser reenviada aqui.",noLatest:"Nenhuma última falha para reenviar.",olderFailures:"Falhas anteriores ainda podem aparecer no histórico retornado.",
 retryMessage:"Reenviar mensagem",messageIssue:"Falha na entrega",viewGuests:"Abrir lista de convidados",
 statusConfirmed:"Confirmado",statusCheckedIn:"Presente",statusCancelled:"Cancelado",statusRefunded:"Reembolsado",statusUnknown:"Status indisponível"
};
export const hostDoorCopy={en,"es-419":es,"pt-BR":pt};
