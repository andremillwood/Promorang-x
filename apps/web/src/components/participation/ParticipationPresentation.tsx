import { forwardRef, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Link, type LinkProps } from "react-router-dom";
import "./ParticipationPresentation.css";

/** Presentation only: caller supplies facts from its existing authorized read. */
export const ParticipationLinkRow = forwardRef<HTMLAnchorElement, {
  to: string;
  title: string;
  media: ReactNode;
  metadata?: ReactNode;
  context?: ReactNode;
  lead?: boolean;
  artwork?: boolean;
  actionLabel?: string;
  dataKind?: string;
  onClick?: LinkProps["onClick"];
}>(function ParticipationLinkRow({ to, title, media, metadata, context, lead = false, artwork = false, actionLabel, dataKind, onClick }, ref) {
  return (
    <Link ref={ref} to={to} data-kind={dataKind} onClick={onClick} className={artwork ? "participation-row participation-row--artwork" : lead ? "participation-row participation-row--lead" : "participation-row"}>
      <div className="participation-row__media">{media}</div>
      <div className="participation-row__body">
        {metadata ? <div className="participation-row__meta">{metadata}</div> : null}
        <h3 className="participation-row__title">{title}</h3>
        {context ? <div className="participation-row__context">{context}</div> : null}
        {actionLabel ? <p className="participation-row__action-label">{actionLabel}</p> : null}
      </div>
      <ArrowRight aria-hidden="true" className="participation-row__arrow" />
    </Link>
  );
});

/** Verified snapshot supplied by a future actor-authorized source; never computed
 * from legacy counts, issuance totals, viewer claims, or UI state. */
type PieceAllocationFacts = {
  total?: number;
  remaining?: number;
  viewerStatus?: "available" | "held" | "claimed" | "ineligible";
  benefits?: readonly string[];
};
export type PieceAllocation = (PieceAllocationFacts & { evidence: "verified" }) | { evidence: "unknown" | "withheld" };

export type PieceAllocationLabels = {
  title: string;
  total: string;
  remaining: string;
  eligibility: string;
  available: string;
  held: string;
  claimed: string;
  ineligible: string;
  unknown: string;
  withheld: string;
  benefits: string;
};

/** No actions, network requests or claim semantics. Unknown is not zero. */
export function PieceAllocationSummary({ allocation, labels, formatNumber }: {
  allocation: PieceAllocation;
  labels: PieceAllocationLabels;
  formatNumber: (value: number) => string;
}) {
  if (allocation.evidence !== "verified") {
    return <section className="participation-allocation" aria-label={labels.title}>
      <h3>{labels.title}</h3><p>{labels[allocation.evidence]}</p>
    </section>;
  }
  return <AllocationDetails allocation={allocation} labels={labels} formatNumber={formatNumber} />;
}

/** Explicit illustrative presentation for a deliberately isolated public demo.
 * A fixture is never represented as a verified live allocation. */
export function IllustrativePieceAllocationSummary({ allocation, notice, labels, formatNumber }: {
  allocation: PieceAllocationFacts;
  notice: string;
  labels: PieceAllocationLabels;
  formatNumber: (value: number) => string;
}) {
  return <AllocationDetails allocation={allocation} labels={labels} formatNumber={formatNumber} notice={notice} />;
}

function AllocationDetails({ allocation, labels, formatNumber, notice }: {
  allocation: PieceAllocationFacts;
  labels: PieceAllocationLabels;
  formatNumber: (value: number) => string;
  notice?: string;
}) {
  const count = (value: number | undefined) => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : undefined;
  const total = count(allocation.total);
  const suppliedRemaining = count(allocation.remaining);
  const remaining = total !== undefined && suppliedRemaining !== undefined && suppliedRemaining > total
    ? undefined : suppliedRemaining;
  const viewerStatus = allocation.viewerStatus === "available" && remaining === 0 ? undefined : allocation.viewerStatus;
  return (
    <section className="participation-allocation" aria-label={labels.title}>
      <h3>{labels.title}</h3>
      {notice ? <p>{notice}</p> : null}
      <dl className="participation-allocation__facts">
        <div><dt>{labels.total}</dt><dd>{total === undefined ? labels.unknown : formatNumber(total)}</dd></div>
        <div><dt>{labels.remaining}</dt><dd>{remaining === undefined ? labels.unknown : formatNumber(remaining)}</dd></div>
        <div><dt>{labels.eligibility}</dt><dd>{viewerStatus ? labels[viewerStatus] : labels.unknown}</dd></div>
      </dl>
      {allocation.benefits?.length ? <div className="participation-allocation__benefits"><h4>{labels.benefits}</h4><ul>{allocation.benefits.map((benefit, index) => <li key={index}>{benefit}</li>)}</ul></div> : null}
    </section>
  );
}
