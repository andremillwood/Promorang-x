import { describe, expect, it } from "vitest";
import { isParticipantWorldRoute, participantShellNavHref } from "./participant-world-route";

describe("isParticipantWorldRoute", () => {
  it("uses the participant shell for the participant journey", () => {
    expect(isParticipantWorldRoute("/dashboard", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/discover", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/scenes/kingston", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/moments/123/checkin", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/venues/sea-deck", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/card", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/vault", "", "participant")).toBe(true);
    for (const route of ["/memories/owned", "/demand", "/search", "/offers/offer", "/drop/access", "/content-drops/drop", "/portfolio", "/pieces/moment/one"]) expect(isParticipantWorldRoute(route, "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/profile", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/profile/person-123", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/wallet", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/earn", "?kind=challenge", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/promoshare", "?tab=activity", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/growth/referrals", "", "participant")).toBe(true);
  });

  it("keeps participant account destinations out of the participant shell for operator roles", () => {
    expect(isParticipantWorldRoute("/profile", "", "brand")).toBe(false);
    expect(isParticipantWorldRoute("/earn", "", "brand")).toBe(false);
    expect(isParticipantWorldRoute("/promoshare", "", "host")).toBe(false);
    expect(isParticipantWorldRoute("/promoshare", "", "brand")).toBe(false);
    expect(isParticipantWorldRoute("/growth/referrals", "", "merchant")).toBe(false);
  });

  it("keeps studio dashboards in the operator shell", () => {
    expect(isParticipantWorldRoute("/dashboard", "?view=studio", "participant")).toBe(false);
    expect(isParticipantWorldRoute("/dashboard", "", "brand")).toBe(false);
  });

  it("honors an explicit people view without changing the active role", () => {
    expect(isParticipantWorldRoute("/dashboard", "?view=people", "brand")).toBe(true);
    expect(isParticipantWorldRoute("/home", "", "creator")).toBe(true);
  });
});


describe("personal navigation continuity for multi-role accounts", () => {
  for (const role of ["admin", "host", "merchant"]) {
    it(`retains personal shell only on explicit navigation for ${role}`, () => {
      for (const path of ["/discover", "/card", "/vault", "/demand"]) {
        expect(isParticipantWorldRoute(path, "?view=people", role)).toBe(true);
        expect(isParticipantWorldRoute(path, "", role)).toBe(false);
        expect(participantShellNavHref(path, role)).toBe(`${path}?view=people`);
      }
      expect(participantShellNavHref("/demand?ask=1", role)).toBe("/demand?ask=1&view=people");
      for (const path of ["/admin", "/host", "/merchant", "/profile", "/wallet", "/demand/management"]) {
        expect(isParticipantWorldRoute(path, "?view=people", role)).toBe(false);
        expect(participantShellNavHref(path, role)).toBe(path);
      }
      expect(isParticipantWorldRoute("/dashboard", "?view=studio", role)).toBe(false);
      expect(participantShellNavHref("/dashboard?view=studio", role)).toBe("/dashboard?view=studio");
    });
  }
  it("does not rewrite primary participant URLs or the shared Today entry", () => {
    expect(participantShellNavHref("/demand?ask=1", "participant")).toBe("/demand?ask=1");
    expect(participantShellNavHref("/card", null)).toBe("/card");
    expect(participantShellNavHref("/today", "admin")).toBe("/today");
  });
});
