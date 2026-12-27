import type { Locale } from "./translations";
import type { PieceAllocationLabels } from "@/components/participation/ParticipationPresentation";
type DemoCopy = {
  demo: string; title: string; subtitle: string; notice: string; scene: string; artwork: string;
  reset: string; theme: string; language: string; back: string; light: string; dark: string;
  admission: string; choose: string; complimentary: string; complimentaryDetail: string; general: string; generalDetail: string;
  simulate: string; receipt: string; receiptNote: string; chosen: string; state: string; simulated: string; noCharge: string;
  piecesNotice: string; pieceBenefit: string; piecesAction: string; piecesDone: string; piecesStatus: string; labels: PieceAllocationLabels;
  distinction: string; noSession: string;
};
export const momentDemoCopy: Record<Locale, DemoCopy> = {
  en: {
    demo: "Test only", title: "PROMORANG Demo Moment", subtitle: "Try tickets and complimentary Pieces in one experience.",
    notice: "This is an illustration, not a real event. Nothing can be purchased, redeemed, transferred or added to your account.",
    scene: "Virtual demonstration · No physical location", artwork: "Illustrative event image", reset: "Reset demo", theme: "Appearance", language: "Language", back: "Back to Discover", light: "Light", dark: "Dark",
    admission: "Sample tickets", choose: "Choose a ticket to simulate.",
    complimentary: "Complimentary pass", complimentaryDetail: "Example of an access pass.", general: "General admission", generalDetail: "Example of standard entry.",
    simulate: "Simulate ticket", receipt: "Sample ticket receipt", receiptNote: "Not a valid ticket or proof of entry.", chosen: "Ticket type", state: "Status", simulated: "Simulated", noCharge: "No payment or booking occurred.",
    piecesNotice: "Illustrative allocation only. These are local test counts, not live inventory.", pieceBenefit: "Example benefit: a participation memory.",
    piecesAction: "Simulate a Piece claim", piecesDone: "Sample claim complete", piecesStatus: "One sample Piece selected. No real allocation or ownership changed.",
    labels: {title:"Sample complimentary Pieces", total:"Example total", remaining:"Example remaining", eligibility:"Sample status", available:"Available to try", held:"Sample selected", claimed:"Sample selected", ineligible:"Unavailable to try", unknown:"Not applicable", withheld:"Not applicable", benefits:"Illustrative benefit"},
    distinction: "A ticket represents access to an event. A Piece represents an eligible participation-linked benefit. This demo issues neither.",
    noSession: "No sign-in required. Your demo choices reset on reload.",
  },
  "es-419": {
    demo: "Solo prueba", title: "Momento de prueba PROMORANG", subtitle: "Prueba entradas y Pieces gratuitos en una sola experiencia.",
    notice: "Esta es una ilustración, no un evento real. No se puede comprar, canjear, transferir ni añadir nada a tu cuenta.",
    scene: "Demostración virtual · Sin ubicación física", artwork: "Imagen ilustrativa del evento", reset: "Reiniciar prueba", theme: "Apariencia", language: "Idioma", back: "Volver a Descubrir", light: "Claro", dark: "Oscuro",
    admission: "Entradas de muestra", choose: "Elige una entrada para simular.",
    complimentary: "Pase gratuito", complimentaryDetail: "Ejemplo de pase de acceso.", general: "Entrada general", generalDetail: "Ejemplo de acceso estándar.",
    simulate: "Simular entrada", receipt: "Recibo de entrada de muestra", receiptNote: "No es una entrada válida ni prueba de acceso.", chosen: "Tipo de entrada", state: "Estado", simulated: "Simulado", noCharge: "No hubo ningún pago ni reserva.",
    piecesNotice: "Asignación ilustrativa. Estas cantidades son de prueba, no inventario real.", pieceBenefit: "Beneficio de ejemplo: un recuerdo de participación.",
    piecesAction: "Simular un reclamo de Piece", piecesDone: "Reclamo de muestra completado", piecesStatus: "Se seleccionó un Piece de muestra. No cambió ninguna asignación ni propiedad real.",
    labels: {title:"Pieces gratuitos de muestra", total:"Total de ejemplo", remaining:"Restantes de ejemplo", eligibility:"Estado de muestra", available:"Disponible para probar", held:"Muestra seleccionada", claimed:"Muestra seleccionada", ineligible:"No disponible para probar", unknown:"No aplica", withheld:"No aplica", benefits:"Beneficio ilustrativo"},
    distinction: "Una entrada representa el acceso a un evento. Un Piece representa un beneficio elegible vinculado a la participación. Esta prueba no emite ninguno.",
    noSession: "No necesitas iniciar sesión. Tus elecciones se reinician al recargar.",
  },
  "pt-BR": {
    demo: "Só teste", title: "Momento de teste PROMORANG", subtitle: "Experimente ingressos e Pieces gratuitos em uma única experiência.",
    notice: "Esta é uma ilustração, não um evento real. Nada pode ser comprado, resgatado, transferido ou adicionado à sua conta.",
    scene: "Demonstração virtual · Sem local físico", artwork: "Imagem ilustrativa do evento", reset: "Reiniciar teste", theme: "Aparência", language: "Idioma", back: "Voltar a Descobrir", light: "Claro", dark: "Escuro",
    admission: "Ingressos de exemplo", choose: "Escolha um ingresso para simular.",
    complimentary: "Passe gratuito", complimentaryDetail: "Exemplo de passe de acesso.", general: "Ingresso comum", generalDetail: "Exemplo de entrada padrão.",
    simulate: "Simular ingresso", receipt: "Recibo de ingresso de exemplo", receiptNote: "Não é um ingresso válido nem prova de entrada.", chosen: "Tipo de ingresso", state: "Status", simulated: "Simulado", noCharge: "Nenhum pagamento ou reserva ocorreu.",
    piecesNotice: "Alocação ilustrativa. Estas contagens são de teste, não estoque real.", pieceBenefit: "Benefício de exemplo: uma memória de participação.",
    piecesAction: "Simular resgate de Piece", piecesDone: "Resgate de exemplo concluído", piecesStatus: "Um Piece de exemplo foi selecionado. Nenhuma alocação ou propriedade real mudou.",
    labels: {title:"Pieces gratuitos de exemplo", total:"Total de exemplo", remaining:"Restantes de exemplo", eligibility:"Status de exemplo", available:"Disponível para testar", held:"Exemplo selecionado", claimed:"Exemplo selecionado", ineligible:"Indisponível para testar", unknown:"Não se aplica", withheld:"Não se aplica", benefits:"Benefício ilustrativo"},
    distinction: "Um ingresso representa o acesso a um evento. Um Piece representa um benefício elegível ligado à participação. Este teste não emite nenhum deles.",
    noSession: "Não é necessário entrar. Suas escolhas de teste são reiniciadas ao recarregar.",
  },
};

export const momentDemoLocaleLabels: Record<Locale,string> = {en:"EN","es-419":"ES","pt-BR":"PT"};
