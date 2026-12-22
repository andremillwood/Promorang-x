import { useCommercialCopy } from "../../lib/useCommercialCopy";
import { trackGrowthEvent } from "../../lib/marketing-attribution";
import { Link } from "react-router-dom";
import { type actions, type subjects } from "../../lib/commercial";

const offer = (kind: keyof typeof actions) =>
  "/merchant/acquisition?kind=" + kind;
const quote = (service: keyof typeof subjects) => "/contact?service=" + service;
const groups = {
  tickets: {
    headingText: "Ticketing",
    copy: "3% of card sales goes to Promorang. An optional 5% goes to the approved promoter on eligible sales. The first 100 complimentary passes per offer are free. Extra blocks of 100 cost J$1,000 each.",
    links: [
      ["Sell tickets", offer("paid")],
      ["Issue free passes", offer("ticket")],
      ["Take RSVPs", offer("rsvp")],
      ["Pay at the gate", offer("gate")],
      ["Manage offers & payments", "/merchant/acquisition"],
    ],
  },
  business: {
    headingText: "Bookings & leads",
    copy: "Choose what customers can request. Review each enquiry and record the outcome. Requests require confirmation.",
    links: [
      ["Tables", offer("table")],
      ["Hotel stays", offer("hotel")],
      ["Appointments", offer("appointment")],
      ["Quote requests", offer("quote")],
      ["Callbacks", offer("callback")],
      ["J$500 / accepted lead · J$200 / fulfilled booking", "/business/billing"],
    ],
  },
  retail: {
    headingText: "Products & retail",
    copy: "Add inventory or give shoppers a link to redeem an offer, claim a sample or submit proof of purchase.",
    links: [
      ["Add product", "/dashboard/products/add"],
      ["Samples", offer("sample")],
      ["Coupons", offer("coupon")],
      ["Purchase verification", offer("purchase")],
    ],
  },
  brand: {
    headingText: "Brands & sponsors",
    copy: "Draft your own campaign or request a quote for distribution and verification. Agree on service fees separately from rewards and media spend.",
    links: [
      ["Draft campaign", "/create/campaign"],
      ["Request campaign quote", quote("campaign")],
      ["Sponsor an activation · 15%", "/business/billing?tab=sponsor"],
      ["Get advertising rates", quote("placement")],
      ["Organization reports · J$5,000 monthly", "/business/billing"],
    ],
  },
  promoter: {
    headingText: "Creators & promoters",
    copy: "Set up payouts and give your promoter ID to an organizer. Only an approved commission link earns the optional 5% on eligible ticket sales.",
    links: [
      ["Set up promoter payouts", "/my-requests?setup=promoter"],
      ["Promoter portal", "/promopush/promoter"],
      ["Creator workspace", "/promopush/creator"],
    ],
  },
};
type Group = keyof typeof groups;
export function CommercialRoutes({
  show = Object.keys(groups) as Group[],
}: {
  show?: Group[];
}) {
  const copy = useCommercialCopy();
  return (
    <section
      id="business-tools"
      aria-label={copy("Business tools")}
      className="scroll-mt-24 bg-zinc-950 px-5 py-8 text-white"
    >
      <div className="mx-auto max-w-6xl">
        <h2 className="mb-4 font-serif text-3xl font-bold">
          {copy("What do you want to do?")}
        </h2>
        {show.map((id) => {
          const group = groups[id];
          return (
            <div
              key={id}
              className="grid gap-3 border-t border-white/20 py-5 md:grid-cols-2 md:gap-10"
            >
              <div>
                <h3 className="font-bold text-orange-300">
                  {copy(group.headingText)}
                </h3>
                <p className="mt-1 text-sm leading-6 text-zinc-300">
                  {copy(group.copy)}
                </p>
              </div>
              <div className="flex flex-wrap content-center gap-2">
                {group.links.map(([label, to]) => (
                  <Link
                    key={to}
                    onClick={() =>
                      void trackGrowthEvent({
                        eventName: "cta_clicked",
                        journey: "commercial",
                        stage: "acquired",
                        entityType: "business_tool",
                        properties: { group: id, destination: to },
                      })
                    }
                    to={to}
                    className="inline-flex min-h-11 items-center rounded-lg border border-white/30 px-3 text-sm font-semibold first:bg-orange-400 first:text-black hover:underline"
                  >
                    {copy(label)}
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
