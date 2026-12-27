const en = {
  title: "Validate a redemption", subtitle: "Scan the customer's PromoCard or enter its code.",
  camera: "Scan customer QR", close: "Close camera", cameraUnavailable: "Camera scanning isn't available here. Enter the code below.",
  cameraFailed: "Couldn't open the camera. Enter the code instead.", cameraBusy: "Opening camera…",
  manual: "Redemption code", validate: "Validate use", checking: "Checking…", offline: "You're offline. Reconnect to validate a new use.",
  invalid: "Enter a valid redemption code.", failed: "Couldn't confirm this use. Check the code and try again.",
  confirmed: "Use validated", unconfirmed: "Not confirmed", reference: "Reference", date: "Recorded at",
  purchase: "Validation does not confirm payment or fulfillment.", fulfillment: "Fulfillment",
  rewardRecorded: "Recorded ambassador reward", points: "PromoPoints", benefit: "PromoCard benefit",
  lastReceipt: "Last confirmed validation", unavailableReceipt: "No new validation was confirmed.",
  back: "Dashboard", scanner: "Redemptions",
};
const es: typeof en = {
  title:"Validar un canje", subtitle:"Escanea la PromoCard del cliente o escribe su código.",
  camera:"Escanear QR del cliente", close:"Cerrar cámara", cameraUnavailable:"El escaneo no está disponible aquí. Escribe el código abajo.",
  cameraFailed:"No se pudo abrir la cámara. Escribe el código.", cameraBusy:"Abriendo cámara…",
  manual:"Código de canje", validate:"Validar uso", checking:"Consultando…", offline:"Sin conexión. Reconéctate para validar un nuevo uso.",
  invalid:"Escribe un código de canje válido.", failed:"No se pudo confirmar el uso. Revisa el código e inténtalo de nuevo.",
  confirmed:"Uso validado", unconfirmed:"Sin confirmar", reference:"Referencia", date:"Registrado el",
  purchase:"La validación no confirma pago ni cumplimiento.", fulfillment:"Cumplimiento",
  rewardRecorded:"Recompensa de embajador registrada", points:"PromoPoints", benefit:"Beneficio PromoCard",
  lastReceipt:"Última validación confirmada", unavailableReceipt:"No se confirmó una nueva validación.",
  back:"Panel", scanner:"Canjes",
};
const pt: typeof en = {
  title:"Validar um resgate", subtitle:"Escaneie o PromoCard do cliente ou digite o código.",
  camera:"Escanear QR do cliente", close:"Fechar câmera", cameraUnavailable:"O scanner não está disponível aqui. Digite o código abaixo.",
  cameraFailed:"Não foi possível abrir a câmera. Digite o código.", cameraBusy:"Abrindo câmera…",
  manual:"Código de resgate", validate:"Validar uso", checking:"Consultando…", offline:"Sem conexão. Reconecte-se para validar um novo uso.",
  invalid:"Digite um código de resgate válido.", failed:"Não foi possível confirmar o uso. Confira o código e tente novamente.",
  confirmed:"Uso validado", unconfirmed:"Não confirmado", reference:"Referência", date:"Registrado em",
  purchase:"A validação não confirma pagamento nem atendimento.", fulfillment:"Atendimento",
  rewardRecorded:"Recompensa de embaixador registrada", points:"PromoPoints", benefit:"Benefício PromoCard",
  lastReceipt:"Última validação confirmada", unavailableReceipt:"Nenhuma nova validação foi confirmada.",
  back:"Painel", scanner:"Resgates",
};
export const merchantCounterCopy = { en, "es-419": es, "pt-BR": pt };
