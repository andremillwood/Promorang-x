import {describe,it,expect} from "vitest";
import {activationChoice,activationChoices,activationJourney,hasSetupReceipt,ACTIVATION_GOALS} from "../src/stakeholder-activation";
describe("stakeholder activation",()=>{
 it("maps commercial jobs to the corresponding tools",()=>{
  for(const [kind,id] of Object.entries({quote:"leads",callback:"leads",table:"bookings",hotel:"hotel",appointment:"appointments",purchase:"retail",sample:"sampling",coupon:"perks"}))expect(activationChoice("merchant",`/merchant/acquisition?kind=${kind}`).id).toBe(id);
  for(const [kind,id] of Object.entries({paid:"tickets",ticket:"passes",rsvp:"rsvp",gate:"gate"}))expect(activationChoice("host",`/merchant/acquisition?kind=${kind}`).id).toBe(id);
 });
 it("retains guest and promoter intent",()=>{
  expect(activationChoice("participant","/rsvp/123?ref=abc").id).toBe("access");
  expect(activationChoice("promoter","/my-requests?setup=promoter").id).toBe("tickets");
 });
 it("does not use an external redirect as a goal",()=>{
  expect(activationChoice("merchant","//evil.test/merchant/acquisition").id).toBe("leads");
  expect(activationChoice("participant","/\\evil.test/card").id).toBe("discover");
 });
 it("recognizes the same receipt on mobile and web, regardless of preferences",()=>{
  expect(hasSetupReceipt({user_id:"a"})).toBe(true);
  expect(hasSetupReceipt(null)).toBe(false);
  expect(hasSetupReceipt({})).toBe(false);
 });
 it("distinguishes role-specific telemetry and exposes each goal",()=>{
  expect(activationJourney("brand")).toBe("commercial");expect(activationJourney("promoter")).toBe("participant");
  for(const role of Object.keys(ACTIVATION_GOALS))expect(activationChoices(role).length).toBeGreaterThan(0);
 });
});
