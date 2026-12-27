import { useI18n } from "@/i18n/I18nContext";
import { pieceAllocationCopy } from "@/i18n/piece-allocation-copy";
import { PieceAllocationSummary } from "./ParticipationPresentation";
import { isUnclaimedImportedMoment, type ImportedMomentOwnership } from "@/lib/imported-listing-claims";
import "./PieceAllocationEvidence.css";

/** No legacy market count, price, claim action or inferred entitlement input.
 * This is independent of unrelated commerce/context requests. */
export function PieceAllocationEvidence({ scope, state = "unknown" }: {
  scope: "moment" | "content";
  state?: "unknown" | "withheld" | "unavailable";
}) {
  const { locale, formatNumber } = useI18n();
  const copy = pieceAllocationCopy[locale];
  return (
    <div className="participation-surface piece-allocation-evidence">
      <PieceAllocationSummary
        allocation={{ evidence: state === "withheld" ? "withheld" : "unknown" }}
        labels={{ ...copy.labels, unknown: state === "unavailable" ? copy.unavailable : copy[scope], withheld: copy.withheld }}
        formatNumber={formatNumber}
      />
    </div>
  );
}

/** Only canonical, host-connected Moments receive a detail statement.
 * External unclaimed, curated or example listings establish no such connection. */
export function MomentPieceAllocation({ moment }: {
  moment: ImportedMomentOwnership & { is_curated_editorial?: boolean | null };
}) {
  const canonicalId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(moment.id);
  if (!canonicalId || moment.is_curated_editorial || moment.content_origin === "demo" || isUnclaimedImportedMoment(moment)) return null;
  return <PieceAllocationEvidence scope="moment" />;
}
