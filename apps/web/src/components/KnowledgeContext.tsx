import { Link, useLocation } from "react-router-dom";
const contexts = [
  ["/organizer/tickets","organizers","Ticketing and complimentary access"],
  ["/organizer","organizers","Event operations"],
  ["/create/campaign","brands","Campaign planning"],
  ["/dashboard/brand","brands","Brand activation"],
  ["/dashboard/merchant","merchants","Merchant growth"],
  ["/offers","merchants","Offers and redemption"],
  ["/promopush","promoters","Referral campaigns"],
  ["/community","communities","Community activation"],
  ["/wallet","trust","Payments and charges"],
  ["/dashboard/analytics","agencies","Measuring outcomes"],
  ["/shop","consumers","Purchases and offers"]
];
export default function KnowledgeContext() {
  const {pathname} = useLocation();
  const match = contexts.find(([prefix])=>pathname===prefix || pathname.startsWith(prefix+"/"));
  if (!match) return null;
  return <aside className="mx-auto my-3 max-w-5xl px-4 text-sm"><Link className="inline-flex rounded-lg border border-current px-3 py-2 text-primary" to={"/guides?role="+match[1]}>Help: {match[2]}</Link></aside>;
}
