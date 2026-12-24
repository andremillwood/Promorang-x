export const actions = {
  paid: "Reserve a paid ticket",
  ticket: "Claim complimentary admission",
  gate: "Request pay-at-gate access",
  rsvp: "RSVP",
  table: "Request a table",
  hotel: "Request a stay",
  appointment: "Request an appointment",
  quote: "Request a quote",
  callback: "Request a callback",
  purchase: "Verify a purchase",
  sample: "Claim a sample",
  coupon: "Claim a coupon",
};

export function requestedKind(search: string) {
  const kind = new URLSearchParams(search).get("kind");
  return kind && Object.prototype.hasOwnProperty.call(actions, kind)
    ? kind
    : "";
}

export const subjects = {
  sponsorship: "Request a sponsorship proposal",
  placement: "Request advertising rates",
  plan: "Discuss a recurring business plan",
  access: "Request organization access for publishing offers",
  campaign: "Request managed campaign pricing",
  leads: "Request pricing for qualified leads",
};
export function contactSubject(search: string) {
  const key = new URLSearchParams(search).get("service");
  return key && Object.prototype.hasOwnProperty.call(subjects, key)
    ? subjects[key as keyof typeof subjects]
    : "";
}

type RecordLine = {
  status: string;
  pack: boolean;
  gross: number;
  fee: number;
  commission: number;
};
export function summarizeCards(lines: RecordLine[]) {
  const totals = {
    gross: 0,
    fee: 0,
    commission: 0,
    transferred: 0,
    pending: 0,
    blocks: 0,
    review: 0,
  };
  for (const line of lines) {
    if (line.status === "review") totals.review++;
    if (line.status !== "paid" && line.status !== "settled") continue;
    if (line.pack) {
      totals.blocks += line.gross;
      continue;
    }
    totals.gross += line.gross;
    totals.fee += line.fee;
    totals.commission += line.commission;
    totals[line.status === "settled" ? "transferred" : "pending"] +=
      line.gross - line.fee - line.commission;
  }
  return totals;
}
