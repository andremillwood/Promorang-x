import {describe,it,expect} from "vitest";
import {isNavigationItemActive} from "./navigation-active";
describe("operator Today navigation",()=>{
 it("marks Today active on canonical and legacy entry, not Studio",()=>{
  for(const path of ["/today","/home","/dashboard"])expect(isNavigationItemActive(path,"/dashboard","")).toBe(true);
  expect(isNavigationItemActive("/dashboard","/dashboard","?view=studio")).toBe(false);
  expect(isNavigationItemActive("/today","/dashboard","?view=studio")).toBe(false);
 });
});
