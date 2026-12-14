import { describe, it, expect } from "vitest";
import {
  metrics,
  choices,
  neighbors,
  partnerPath,
  pitch,
  type Prospect,
} from "./merchant-growth";
const lead = {
  id: "1",
  name: "Corner Shop",
  city: "Kingston",
  sector: "Retail",
  stage: "research",
  goal: "Shop visits",
  perk: "Gift wrap",
  claims: 0,
  redeemed: 0,
  repeaters: 0,
  launches: 0,
  live: 0,
  paid: 0,
} as Prospect;
describe("Merchant growth", () => {
  it("distinguishes a prospect from a paid pilot", () => {
    expect(metrics([lead])).toMatchObject({
      Prospects: 1,
      Paying: 0,
      Pilots: 0,
      Live: 0,
    });
  });
  it("counts repeat and recorded revenue once", () => {
    expect(
      metrics([
        {
          ...lead,
          paid: 35000,
          live: 2,
          launches: 2,
          claims: 4,
          redeemed: 3,
          repeaters: 1,
        },
      ]),
    ).toMatchObject({
      Paying: 1,
      Live: 1,
      Launched: 1,
      Claims: 4,
      Redeemed: 3,
      "J$ recorded": 35000,
    });
  });
  it("prevents premature invitations", () =>
    expect(choices(lead)).not.toContain("invite"));
  it("stops outreach", () =>
    expect(choices({ ...lead, stage: "suppressed" })).toEqual([]));
  it("limits suggestions to eligible cross-sector peers", () => {
    const peer = { ...lead, id: "2", sector: "Dining" };
    expect(
      neighbors(lead, [
        lead,
        peer,
        { ...peer, stage: "suppressed" },
        { ...peer, city: "Falmouth" },
      ]),
    ).toEqual([peer]);
  });
  it("keeps email out of links", () =>
    expect(partnerPath("abc")).toBe("/business/pilot/abc"));
  it("requests permission", () => expect(pitch(lead)).toContain("May I send"));
});
