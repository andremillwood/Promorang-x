import type { Locale } from "./translations";
import type { PieceAllocationLabels } from "@/components/participation/ParticipationPresentation";
type Copy = { labels: PieceAllocationLabels; moment: string; content: string; unavailable: string; withheld: string; cardUnknown: string };
export const pieceAllocationCopy: Record<Locale, Copy> = {
  en: {
    labels: { title: "Complimentary Pieces", total: "Total allocation", remaining: "Remaining capacity", eligibility: "Your status", available: "Available", held: "Held", claimed: "Claimed", ineligible: "Not eligible", unknown: "Not verified", withheld: "Not disclosed", benefits: "Benefits" },
    moment: "No complimentary allocation is verified for this Moment.",
    content: "No complimentary allocation is verified for this Content.",
    unavailable: "Complimentary availability could not be checked.",
    withheld: "Complimentary availability is not disclosed.",
    cardUnknown: "Complimentary Pieces not verified",
  },
  "es-419": {
    labels: { title: "Pieces gratuitos", total: "Asignación total", remaining: "Capacidad restante", eligibility: "Tu estado", available: "Disponible", held: "Reservado", claimed: "Reclamado", ineligible: "No elegible", unknown: "Sin verificar", withheld: "No divulgado", benefits: "Beneficios" },
    moment: "No se ha verificado una asignación gratuita para este Momento.",
    content: "No se ha verificado una asignación gratuita para este Contenido.",
    unavailable: "No se pudo consultar la disponibilidad gratuita.",
    withheld: "No se divulga la disponibilidad gratuita.",
    cardUnknown: "Pieces gratuitos sin verificar",
  },
  "pt-BR": {
    labels: { title: "Pieces gratuitos", total: "Alocação total", remaining: "Capacidade restante", eligibility: "Seu status", available: "Disponível", held: "Reservado", claimed: "Resgatado", ineligible: "Não elegível", unknown: "Não verificado", withheld: "Não divulgado", benefits: "Benefícios" },
    moment: "Nenhuma alocação gratuita foi verificada para este Momento.",
    content: "Nenhuma alocação gratuita foi verificada para este Conteúdo.",
    unavailable: "Não foi possível consultar a disponibilidade gratuita.",
    withheld: "A disponibilidade gratuita não foi divulgada.",
    cardUnknown: "Pieces gratuitos não verificados",
  },
};
