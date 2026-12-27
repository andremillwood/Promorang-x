import { afterEach, describe, expect, it, vi } from "vitest";
import { clearInstalledTabScroll, installedBrowseSlot, rememberInstalledTabTransition, restoreInstalledTabPosition, takeInstalledTabRestore } from "./installed-tab-scroll";
const u=(path:string)=>new URL(path,"https://promorang.co");
const now=100000;
afterEach(()=>{sessionStorage.clear();vi.restoreAllMocks();});
describe("bounded installed document tab scroll",()=>{
 it("only remembers fixed browse slot labels, excluding fresh launch, detail, Card, Vault and arbitrary query",()=>{
  for (const p of ["/today?source=pwa","/discover?content=private","/discover?tab=perks&x=1","/discover#result","/moments/abc","/card","/vault","/auth","/shop/one","/demand?ask=1"]) expect(installedBrowseSlot(u(p))).toBeNull();
  expect(installedBrowseSlot(u("/es/discover?tab=perks"))).toBe("es-419:perks");
  expect(installedBrowseSlot(u("/today?source=pwa"),true)).toBe("en:today");
 });
 it("restores a previously visited browse tab once, preserving exact route intent",()=>{
  rememberInstalledTabTransition(sessionStorage,u("/today?source=pwa"),u("/discover"),"participant",712,now);
  expect(takeInstalledTabRestore(sessionStorage,u("/discover"),"participant",now+1)).toBeNull();
  rememberInstalledTabTransition(sessionStorage,u("/discover"),u("/card"),"participant",846,now+2);
  rememberInstalledTabTransition(sessionStorage,u("/card"),u("/today"),"participant",200,now+3);
  expect(takeInstalledTabRestore(sessionStorage,u("/today"),"participant",now+4)).toBe(712);
  expect(takeInstalledTabRestore(sessionStorage,u("/today"),"participant",now+5)).toBeNull();
  rememberInstalledTabTransition(sessionStorage,u("/today"),u("/discover"),"participant",100,now+6);
  expect(takeInstalledTabRestore(sessionStorage,u("/discover"),"participant",now+7)).toBe(846);
 });
 it("does not leak scroll intent across guest/participant, expiry, redirects or locale",()=>{
  rememberInstalledTabTransition(sessionStorage,u("/discover"),u("/shop"),"guest",700,now);
  rememberInstalledTabTransition(sessionStorage,u("/shop"),u("/discover"),"guest",100,now+1);
  expect(takeInstalledTabRestore(sessionStorage,u("/discover"),"participant",now+2)).toBeNull();
  rememberInstalledTabTransition(sessionStorage,u("/shop"),u("/discover"),"guest",150,now+3);
  expect(takeInstalledTabRestore(sessionStorage,u("/discover"),"guest",now+30004)).toBeNull();
  rememberInstalledTabTransition(sessionStorage,u("/shop"),u("/discover"),"guest",150,now+5);
  expect(takeInstalledTabRestore(sessionStorage,u("/discover?content=abc"),"guest",now+6)).toBeNull();
  rememberInstalledTabTransition(sessionStorage,u("/shop"),u("/es/discover"),"guest",150,now+7);
  expect(takeInstalledTabRestore(sessionStorage,u("/es/discover"),"guest",now+8)).toBeNull();
 });
 it("stores no detail IDs, bad numbers or sensitive page offsets; clears on auth change",()=>{
  rememberInstalledTabTransition(sessionStorage,u("/card"),u("/discover"),"participant",999,now);
  rememberInstalledTabTransition(sessionStorage,u("/discover"),u("/moments/abc"),"participant",NaN,now+1);
  expect(sessionStorage.getItem("promorang.pwa.tab-scroll.v1")).toBe("{}");
  expect(sessionStorage.getItem("promorang.pwa.tab-scroll-next.v1")).toBeNull();
  rememberInstalledTabTransition(sessionStorage,u("/discover"),u("/shop"),"guest",121,now+2);
  clearInstalledTabScroll(sessionStorage);
  expect(sessionStorage.length).toBe(0);
 });
 it("fails safely when sessionStorage is blocked",()=>{
  vi.spyOn(Storage.prototype,"setItem").mockImplementation(()=>{throw Error("denied")});
  expect(()=>rememberInstalledTabTransition(sessionStorage,u("/discover"),u("/shop"),"guest",100,now)).not.toThrow();
  vi.spyOn(Storage.prototype,"getItem").mockImplementation(()=>{throw Error("blocked")});
  expect(takeInstalledTabRestore(sessionStorage,u("/discover"),"guest",now)).toBeNull();
 });
});

describe("render-aware restoration",()=>{
 it("waits for sufficient content height, jumps once and restores site scroll behavior",()=>{
  const callbacks: FrameRequestCallback[]=[];
  vi.spyOn(window,"requestAnimationFrame").mockImplementation(cb=>{callbacks.push(cb);return callbacks.length;});
  vi.spyOn(window,"cancelAnimationFrame").mockImplementation(()=>{});
  const scroll=vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const height=vi.spyOn(document.documentElement,"scrollHeight","get").mockReturnValue(window.innerHeight);
  const time=vi.spyOn(performance,"now").mockReturnValue(0);
  document.documentElement.style.scrollBehavior="smooth";
  const cancel=restoreInstalledTabPosition(500);
  callbacks.shift()?.(0);
  expect(scroll).not.toHaveBeenCalled();
  height.mockReturnValue(window.innerHeight+800);
  time.mockReturnValue(10); callbacks.shift()?.(10);
  expect(scroll).not.toHaveBeenCalled();
  time.mockReturnValue(270); callbacks.shift()?.(270);
  expect(scroll).toHaveBeenCalledOnce();
  expect(scroll).toHaveBeenCalledWith({top:500,left:0,behavior:"auto"});
  expect(document.documentElement.style.scrollBehavior).toBe("smooth");
  cancel();document.documentElement.style.scrollBehavior="";
 });
 it("stops immediately on touch, wheel or keyboard interaction",()=>{
  const callbacks: FrameRequestCallback[]=[];
  vi.spyOn(window,"requestAnimationFrame").mockImplementation(cb=>{callbacks.push(cb);return callbacks.length;});
  vi.spyOn(window,"cancelAnimationFrame").mockImplementation(()=>{});
  const scroll=vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
  vi.spyOn(document.documentElement,"scrollHeight","get").mockReturnValue(window.innerHeight+900);
  const cancel=restoreInstalledTabPosition(500);
  window.dispatchEvent(new Event("touchstart"));
  callbacks.shift()?.(0);
  expect(scroll).not.toHaveBeenCalled();
  cancel();
 });
});
