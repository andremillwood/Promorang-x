import { describe, expect, it } from "vitest";
import { isParticipantWorldRoute } from "./participant-world-route";

describe("isParticipantWorldRoute", () => {
  it("uses the participant shell for the participant journey", () => {
    expect(isParticipantWorldRoute("/crews", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/crew", "", "participant")).toBe(false);
    expect(isParticipantWorldRoute("/crews", "", "host")).toBe(false);
    expect(isParticipantWorldRoute("/pulse", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/pulse", "", "creator")).toBe(false);
    expect(isParticipantWorldRoute("/pulse-feed", "", "participant")).toBe(false);
    expect(isParticipantWorldRoute("/dashboard", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/discover", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/scenes/kingston", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/creators", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/creators/a-public-creator", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/creators/a-public-creator", "", "creator")).toBe(false);
    expect(isParticipantWorldRoute("/moments/123/checkin", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/venues/sea-deck", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/card", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/vault", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/progress", "?moment=1", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/progress", "", "host")).toBe(false);
    for (const route of ["/memories/owned", "/demand", "/search", "/offers/offer", "/drop/access", "/content-drops/drop", "/portfolio", "/pieces/moment/one"]) expect(isParticipantWorldRoute(route, "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/profile", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/profile/person-123", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/wallet", "", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/earn", "?kind=challenge", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/promoshare", "?tab=activity", "participant")).toBe(true);
    expect(isParticipantWorldRoute("/growth/referrals", "", "participant")).toBe(true);
  });

  it("keeps participant create launchpad and Moment editor in the same shell, without absorbing operator routes", () => {
    for (const [path, search] of [["/create", "?launch=content"], ["/create", "?launch=choose"], ["/create/moment", "?intent=attend"]]) {
      expect(isParticipantWorldRoute(path, search, "participant")).toBe(true);
      for (const role of ["merchant", "creator", "host", "brand", "agency", "admin"]) expect(isParticipantWorldRoute(path, search, role)).toBe(false);
    }
    for (const path of ["/create/campaign", "/create/bounty", "/create/other"]) expect(isParticipantWorldRoute(path, "", "participant")).toBe(false);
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
    expect(isParticipantWorldRoute("/home", "", "creator")).toBe(false);
    for (const role of ["creator","merchant","brand","host","agency","admin","promoter","marketing"]) {
      expect(isParticipantWorldRoute("/today", "", role)).toBe(false);
      expect(isParticipantWorldRoute("/home", "", role)).toBe(false);
    }
    expect(isParticipantWorldRoute("/today", "", "participant")).toBe(true);
  });
});
