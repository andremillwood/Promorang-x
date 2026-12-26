import type { Locale } from "./translations";
const en = {
  plan: "Save to my plans", saved: "Saved to my plans", seePlans: "View my saved plans",
  saveSignIn: "Sign in to save to my plans", planNotice: "A private saved plan, not a ticket, reservation, attendance confirmation or reward.",
  sourceStatus: "PROMORANG has not confirmed your ticket or attendance.",
  sourceOnly: "Use the event source for entry information. PROMORANG has not confirmed your ticket or attendance.",
  checkInUnavailable: "PROMORANG check-in is not available", returnToPlan: "Return to event plans",
  copyLink: "Copy event link", copied: "Event link copied", copyFallback: "Copy this event link manually.",
};
export const externalEventPlanCopy: Record<Locale, typeof en> = {
  en,
  "es-419": {
    plan: "Guardar en mis planes", saved: "Guardado en mis planes", seePlans: "Ver mis planes guardados",
    saveSignIn: "Inicia sesión para guardar en mis planes", planNotice: "Un plan privado guardado, no una entrada, reserva, confirmación de asistencia ni recompensa.",
    sourceStatus: "PROMORANG no ha confirmado tu entrada ni asistencia.",
    sourceOnly: "Consulta la fuente del evento para conocer los requisitos de acceso. PROMORANG no ha confirmado tu entrada ni asistencia.",
    checkInUnavailable: "El registro de entrada de PROMORANG no está disponible", returnToPlan: "Volver a los planes del evento",
    copyLink: "Copiar enlace del evento", copied: "Enlace del evento copiado", copyFallback: "Copia este enlace del evento manualmente.",
  },
  "pt-BR": {
    plan: "Salvar nos meus planos", saved: "Salvo nos meus planos", seePlans: "Ver meus planos salvos",
    saveSignIn: "Entre para salvar nos meus planos", planNotice: "Um plano privado salvo, não um ingresso, reserva, confirmação de presença ou recompensa.",
    sourceStatus: "A PROMORANG não confirmou seu ingresso nem sua presença.",
    sourceOnly: "Consulte a fonte do evento para informações de entrada. A PROMORANG não confirmou seu ingresso nem sua presença.",
    checkInUnavailable: "O check-in da PROMORANG não está disponível", returnToPlan: "Voltar aos planos do evento",
    copyLink: "Copiar link do evento", copied: "Link do evento copiado", copyFallback: "Copie este link do evento manualmente.",
  },
};
