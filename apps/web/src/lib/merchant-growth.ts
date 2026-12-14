export type Campaign = {
  id: string;
  title: string;
  status: string;
  end: string;
  reserved: number;
  redeemed: number;
};
export type Results = {
  claims: number;
  redeemed: number;
  repeaters: number;
  launches: number;
  live: number;
  drafts: number;
  campaigns?: Campaign[];
  channels?: { channel: string; claims: number; redeemed: number }[];
};
export type Proposal = {
  id: string;
  name: string;
  city: string;
  sector: string;
  goal: string;
  perk: string;
  terms: string;
  stage: string;
  org?: string;
};
export type Partner = Proposal & { outcomes: Results };
export type Prospect = Proposal &
  Results & {
    phone: string;
    addr: string;
    url: string;
    cat: string;
    contact: string;
    priority: number;
    claimant?: string;
    assigned?: string;
    mine: boolean;
    email?: string;
    expires?: string;
    evidence?: string;
    paid: number;
    task?: string;
    next_at?: string;
    referred_by?: string;
    referrals: number;
    venues?: { name: string; city: string }[];
    timeline?: {
      id: number;
      action: string;
      note: string;
      happened: string;
      amount?: number;
      receipt?: string;
    }[];
  };
export function metrics(rows: Prospect[]) {
  const count = (fn: (p: Prospect) => boolean) => rows.filter(fn).length;
  return {
    Prospects: rows.length,
    Contacted: count((p) => !!p.timeline?.some((e) => e.action === "contact")),
    Pilots: count((p) => !!p.timeline?.some((e) => e.action === "accept")),
    Launched: count((p) => p.launches > 0),
    Live: count((p) => p.live > 0),
    Paying: count((p) => p.paid > 0),
    Renewed: count(
      (p) =>
        !!p.timeline?.some((e) => e.action === "renew"),
    ),
    Claims: rows.reduce((s, p) => s + p.claims, 0),
    Redeemed: rows.reduce((s, p) => s + p.redeemed, 0),
    "Repeat customers¹": rows.reduce((s, p) => s + p.repeaters, 0),
    "J$ recorded": rows.reduce((s, p) => s + p.paid, 0),
  };
}
export const partnerPath = (id: string) => "/business/pilot/" + id;
export const nextSteps: Record<string, string[]> = {
  research: ["qualify"],
  qualified: ["contact"],
  contacted: ["invite", "contact"],
  invited: ["reject", "invite"],
  requested: ["approve", "reject"],
  approved: [],
  accepted: ["review", "payment", "renew"],
  lost: ["qualify"],
  suppressed: [],
};
export function choices(p: Prospect) {
  if (p.stage === "suppressed") return [];
  return [
    ...nextSteps[p.stage],
    ...(["research", "qualified", "contacted"].includes(p.stage)
      ? ["proposal"]
      : []),
    ...(!p.mine ? ["assign"] : []),
    ...(p.stage !== "lost" ? ["followup"] : []),
    ...(!p.org && p.stage !== "lost" ? ["lost"] : []),
    "suppress",
  ];
}
export function pitch(p: Proposal) {
  return (
    "Hello " +
    p.name +
    " team. Could I speak with the person responsible for promotions in " +
    p.city +
    "? We have a seven-day PromoCard idea for " +
    p.goal.toLowerCase() +
    " — " +
    p.perk +
    ". You choose the terms and cap. We’ll compare claims with actual redemptions. May I send a private preview?"
  );
}
export function neighbors(row: Prospect, rows: Prospect[]) {
  return rows
    .filter(
      (r) =>
        r.id !== row.id &&
        !["lost", "suppressed"].includes(r.stage) &&
        r.city === row.city &&
        r.sector !== row.sector,
    )
    .sort(
      (a, b) =>
        b.live - a.live ||
        a.priority - b.priority ||
        a.name.localeCompare(b.name),
    )
    .slice(0, 4);
}
