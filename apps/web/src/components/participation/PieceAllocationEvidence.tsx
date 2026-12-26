import { useI18n } from "@/i18n/I18nContext";
import { pieceAllocationCopy } from "@/i18n/piece-allocation-copy";
import { PieceAllocationSummary } from "./ParticipationPresentation";
import "./PieceAllocationEvidence.css";

/** The legacy Moment/Content context returns market/holding numbers, not
 * an authoritative complimentary allocation. This adapter deliberately has
 * no count, price, claim action, or implied entitlement input. */
export function PieceAllocationEvidence({ scope, state }: {
  scope: "moment" | "content";
  state: "unknown" | "withheld" | "unavailable";
}) {
  const { locale, formatNumber } = useI18n();
  const copy = pieceAllocationCopy[locale];
  return (
    <div className="participation-surface piece-allocation-evidence">
      <PieceAllocationSummary
        allocation={{ evidence: state === "withheld" ? "withheld" : "unknown" }}
        labels={copy.labels}
        formatNumber={formatNumber}
      />
      <p className="piece-allocation-evidence__copy">{state === "unavailable" ? copy.unavailable : state === "withheld" ? copy.withheld : copy[scope]}</p>
    </div>
  );
}
