import { describe, expect, it } from "vitest";
import { isLocationOffer, isLocationMoment } from "./LocationArchive";
import type { CanonicalMoment } from "@/services/moment-feed";

const now=Date.parse("2026-12-31T20:00:00Z");
const moment={id:"fixture",title:"Fixture",starts_at:"2026-12-31T21:00:00Z",effective_ends_at:"2027-01-01T01:00:00Z",lifecycle:"upcoming"} as CanonicalMoment;
const offer={id:"fixture",title:"Fixture offer",status:"active",reward_type:"discount",fulfillment_type:"code",starts_at:"2026-12-31T00:00:00Z",ends_at:"2027-01-02T00:00:00Z",quantity_total:10,quantity_reserved:1,quantity_redeemed:2,reach:{availability:"local",countryCode:"JM", country:"Jamaica", city:"Kingston", citySlug:"kingston"},offer_distributions:[{channel:"direct" as const,trigger_event:"claim",is_active:true,allocation_count:1,allocation_limit:8}]};
describe("location public presentation truth",()=>{
  it("requires a current valid canonical occurrence",()=>{
    expect(isLocationMoment(moment,now)).toBe(true);
    for(const lifecycle of ["recently_ended","completed"] as const) expect(isLocationMoment({...moment,lifecycle},now)).toBe(false);
    expect(isLocationMoment({...moment,effective_ends_at:"2026-01-01"},now)).toBe(false);
    expect(isLocationMoment({...moment,starts_at:"invalid"},now)).toBe(false);
  });
  it("only includes explicitly local and directly available matching offers",()=>{
    expect(isLocationOffer(offer,"Jamaica","JM",undefined,undefined,now)).toBe(true);
    expect(isLocationOffer(offer,"Jamaica","JM","kingston","Kingston",now)).toBe(true);
    expect(isLocationOffer(offer,"Jamaica","JM","montego-bay","Montego Bay",now)).toBe(false);
    expect(isLocationOffer(offer,"United Kingdom","GB",undefined,undefined,now)).toBe(false);
    expect(isLocationOffer({...offer,reach:{availability:"anywhere"}},"Jamaica","JM",undefined,undefined,now)).toBe(false);
    expect(isLocationOffer({...offer,reach:{availability:"local"}},"Jamaica","JM",undefined,undefined,now)).toBe(false);
    expect(isLocationOffer({...offer,reach:{...offer.reach,countryCode:"GB"}},"Jamaica","JM",undefined,undefined,now)).toBe(false);
  });
  it("filters expired, exhausted, inactive, unallocated and non-direct offers",()=>{
    for(const variant of [{...offer,ends_at:"2026-12-30"},{...offer,quantity_reserved:8},{...offer,status:"draft"},{...offer,offer_distributions:[]},{...offer,offer_distributions:[{...offer.offer_distributions[0],is_active:false}]},{...offer,offer_distributions:[{...offer.offer_distributions[0],allocation_count:8}]},{...offer,offer_distributions:[{...offer.offer_distributions[0],channel:"campaign" as const}]}]){
      expect(isLocationOffer(variant,"Jamaica","JM",undefined,undefined,now)).toBe(false);
    }
  });
});
