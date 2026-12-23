/** Objectives are user intent, not authorization or evidence of a result. */
export const ACTIVATION_GOALS = {
  participant: { discover: "/discover", access: "/card" },
  merchant: { leads: "/merchant/acquisition?kind=quote", bookings: "/merchant/acquisition?kind=table", hotel: "/merchant/acquisition?kind=hotel", appointments: "/merchant/acquisition?kind=appointment", retail: "/merchant/acquisition?kind=purchase", sampling: "/merchant/acquisition?kind=sample", perks: "/stock", sales: "/dashboard/products/add" },
  host: { events: "/create/moment", tickets: "/merchant/acquisition?kind=paid", passes: "/merchant/acquisition?kind=ticket", rsvp: "/merchant/acquisition?kind=rsvp", gate: "/merchant/acquisition?kind=gate" },
  brand: { campaign: "/business/start", sponsorship: "/business/billing" },
  creator: { content: "/content-drops", promote: "/promopush/creator" },
  promoter: { promote: "/promopush/promoter", tickets: "/my-requests?setup=promoter" },
  agency: { clients: "/dashboard?view=studio&tab=clients", programme: "/business/start" },
  marketing: { campaign: "/promopush" },
} as const;
export type StakeholderActivationRole = keyof typeof ACTIVATION_GOALS;
export function activationRole(role?: string|null): StakeholderActivationRole {
  return role && Object.prototype.hasOwnProperty.call(ACTIVATION_GOALS,role) ? role as StakeholderActivationRole : "participant";
}
export function activationChoices(role?: string|null) {
  return Object.entries(ACTIVATION_GOALS[activationRole(role)]).map(([id,href])=>({id,href}));
}
export function activationChoice(role?: string|null,next?: string|null) {
  const choices=activationChoices(role);
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return choices[0];
  const url=new URL(next,"https://promorang.invalid");
  const kind=url.searchParams.get("kind")||"";
  const aliases:Record<string,string>={quote:"leads",callback:"leads",table:"bookings",hotel:"hotel",appointment:"appointments",purchase:"retail",sample:"sampling",coupon:"perks",paid:"tickets",ticket:"passes",rsvp:"rsvp",gate:"gate"};
  if(url.pathname==="/merchant/acquisition" && kind) return choices.find(c=>c.id===aliases[kind])||choices[0];
  if(activationRole(role)==="participant" && /^\/(rsvp|guest-pass|participate|moments|offers|drop|card)(\/|$)/.test(url.pathname)) return choices.find(c=>c.id==="access")!;
  return choices.find(c=>new URL(c.href,url.origin).pathname===url.pathname)||choices[0];
}
export function activationJourney(role:string):"participant"|"commercial" {
  return ["participant","creator","promoter"].includes(role)?"participant":"commercial";
}
export function hasSetupReceipt(row:{user_id?:string|null}|null|undefined) { return Boolean(row?.user_id); }
