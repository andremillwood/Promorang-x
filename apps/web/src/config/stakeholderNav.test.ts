import { describe, expect, it } from "vitest";
import { stakeholderMobileNav, stakeholderNavItems } from "./stakeholderNav";

describe("stakeholder navigation", () => {
  it("gives host, merchant, and participant different put-in destinations", () => {
    const putIn = (role: "participant" | "host" | "merchant") =>
      stakeholderMobileNav(role).find((item) => item.accent)?.href;

    expect(putIn("participant")).toBe("/discover?tab=perks");
    expect(putIn("host")).toBe("/create/moment");
    expect(putIn("merchant")).toBe("/stock");
  });

  it("uses literal Discover, Activity and Inventory labels in the operator loop", () => {
    const labels = stakeholderMobileNav("merchant").map((item) => item.label);
    expect(labels).toEqual(["Today", "Discover", "Activity", "Inventory", "Card"]);
  });

  it("shows merchant redeem tools after the host-only manage bug", () => {
    const manage = stakeholderNavItems("merchant")
      .filter((item) => item.group === "manage")
      .map((item) => item.label);
    expect(manage).toContain("Redeem");
    expect(manage).toContain("Storefront");
    expect(manage).toContain("Add venue");
  });

  it("surfaces brand campaign launch and creator content drops in manage", () => {
    expect(stakeholderNavItems("brand").map((item) => item.href)).toContain("/create/campaign");
    expect(stakeholderNavItems("creator").map((item) => item.href)).toContain("/content-drops");
  });
});

it("preserves existing role routes while clarifying operator tab labels",()=>{
 for(const role of ["creator","host","merchant","brand","agency","promoter","marketing"] as const){
  const old=stakeholderNavItems(role).filter(x=>x.group==="primary").map(x=>x.href);
  const mobile=stakeholderMobileNav(role);
  expect(mobile.map(x=>x.href)).toEqual(old);
  expect(mobile.map(x=>x.label).slice(0,3)).toEqual(["Today","Discover","Activity"]);
 }
});

it("shortens Creator mobile Work without changing desktop destination or label",()=>{
 expect(stakeholderMobileNav("creator").find(x=>x.href==="/earn")?.label).toBe("Work");
 expect(stakeholderNavItems("creator").find(x=>x.href==="/earn")?.label).toBe("Opportunities");
});
