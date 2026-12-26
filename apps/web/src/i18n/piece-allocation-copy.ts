import type { Locale } from "./translations";
import type { PieceAllocationLabels } from "@/components/participation/ParticipationPresentation";

type Copy = { labels: PieceAllocationLabels; moment: string; content: string; unavailable: string; withheld: string };
export const pieceAllocationCopy: Record<Locale, Copy> = {
  en: {
    labels: { title: "Pieces · complimentary allocation", total: "Total allocation", remaining: "Remaining capacity", eligibility: "Your status", available: "Available", held: "Held", claimed: "Claimed", ineligible: "Not eligible", unknown: "Not verified", withheld: "Not disclosed", benefits: "Benefits" },
    moment: "No complimentary allocation, remaining capacity or eligibility has been verified for this Moment. No entitlement is confirmed.",
    content: "No complimentary allocation, remaining capacity or eligibility has been verified for this Content. No entitlement is confirmed.",
    unavailable: "The allocation source could not be checked. No entitlement is confirmed.",
    withheld: "The allocation details are not disclosed. No entitlement is confirmed.",
  },
  "es-419": {
    labels: { title: "Pieces · asignación gratuita", total: "Asignación total", remaining: "Capacidad restante", eligibility: "Tu estado", available: "Disponible", held: "Reservado", claimed: "Reclamado", ineligible: "No elegible", unknown: "Sin verificar", withheld: "No divulgado", benefits: "Beneficios" },
    moment: "No se ha verificado una asignación gratuita, la capacidad restante ni la elegibilidad para este Momento. No hay un derecho confirmado.",
    content: "No se ha verificado una asignación gratuita, la capacidad restante ni la elegibilidad para este Contenido. No hay un derecho confirmado.",
    unavailable: "No se pudo consultar la fuente de asignación. No hay un derecho confirmado.",
    withheld: "Los detalles de asignación no se divulgan. No hay un derecho confirmado.",
  },
  "pt-BR": {
    labels: { title: "Pieces · alocação gratuita", total: "Alocação total", remaining: "Capacidade restante", eligibility: "Seu status", available: "Disponível", held: "Reservado", claimed: "Resgatado", ineligible: "Não elegível", unknown: "Não verificado", withheld: "Não divulgado", benefits: "Benefícios" },
    moment: "Nenhuma alocação gratuita, capacidade restante ou elegibilidade foi verificada para este Momento. Nenhum direito foi confirmado.",
    content: "Nenhuma alocação gratuita, capacidade restante ou elegibilidade foi verificada para este Conteúdo. Nenhum direito foi confirmado.",
    unavailable: "Não foi possível consultar a fonte da alocação. Nenhum direito foi confirmado.",
    withheld: "Os detalhes da alocação não são divulgados. Nenhum direito foi confirmado.",
  },
};
