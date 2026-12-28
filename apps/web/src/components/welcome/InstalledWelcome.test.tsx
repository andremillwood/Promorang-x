import React from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { supportedLocales, translations } from "@/i18n/translations";
import type { Locale } from "@/i18n/translations";

const auth = vi.hoisted(() => ({
  user: null as null | { id:string }, loading:false, profile:null, activeRole:"participant", roles:[],
  signIn:vi.fn(), signUp:vi.fn(), demoSignIn:vi.fn(), signInWithGoogle:vi.fn(),
}));
const state = vi.hoisted(() => ({ locale:"en" as Locale, standalone:true, toast:vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth:() => auth }));
vi.mock("@/hooks/use-toast", () => ({ useToast:() => ({ toast:state.toast }) }));
vi.mock("@/i18n/I18nContext", () => ({ useI18n:() => ({
  locale:state.locale, t:(key:keyof typeof translations.en, vars:Record<string,string|number>={}) => Object.entries(vars).reduce((s,[k,v])=>s.replaceAll(`{{${k}}}`,String(v)), translations[state.locale][key]),
  formatNumber:(n:number)=>String(n),
}) }));
vi.mock("@/lib/marketing-attribution", () => ({ captureGrowthAttribution:vi.fn(), markPendingSignup:vi.fn(), trackGrowthEvent:vi.fn() }));
vi.mock("@/components/MetaPixel", () => ({ trackMetaEvent:vi.fn() }));
vi.mock("@/components/culture/PublicHomeBar", () => ({ PublicHomeBar:() => <header>Public navigation</header> }));
vi.mock("@/components/Footer", () => ({ default:() => <footer>Footer</footer> }));
vi.mock("@/components/Header", () => ({ default:() => <header>Header</header> }));
vi.mock("@/components/navigation/PublicMobileNavigation", () => ({ PublicMobileNavigation:() => null }));
vi.mock("@/components/PWAInstallPrompt", () => ({ default:() => null }));
vi.mock("@/components/KnowledgeContext", () => ({ default:() => null }));
vi.mock("@/components/RankCelebrationModal", () => ({ RankCelebrationModal:() => null }));
vi.mock("@/components/DashboardLayout", () => ({ default:({children}:{children:React.ReactNode})=><section>{children}</section> }));
vi.mock("@/components/layouts/ParticipantWorldLayout", () => ({ ParticipantWorldLayout:({children}:{children:React.ReactNode})=><section>{children}</section> }));
import AuthPage from "@/pages/AuthPage";
import AppLayout from "@/components/layouts/AppLayout";
import ProtectedRoute from "@/components/ProtectedRoute";
import { InstalledWelcome, hasInstalledWelcomeEntry, isInstalledAuthLaunch, isInstalledLaunch, isWelcomeReplayRoute } from "./InstalledWelcome";

function RouteProbe() {const l=useLocation();return <span data-testid="path">{l.pathname}{l.search}</span>;}
function TestRoutes() {
 return <><RouteProbe/><Routes><Route element={<AppLayout/>}>
  <Route path="/today" element={<ProtectedRoute><p>Today content</p></ProtectedRoute>}/>
  <Route path="/card" element={<ProtectedRoute><p>Card content</p></ProtectedRoute>}/>
  <Route path="/auth" element={<AuthPage/>}/>
  <Route path="/discover" element={<p>Discover public content</p>}/>
  <Route path="/post-login" element={<p>Existing redirect destination</p>}/>
 </Route></Routes></>;
}
const mount=(path="/today?source=pwa") => render(<MemoryRouter initialEntries={[path]}><TestRoutes/></MemoryRouter>);
beforeEach(()=> {
 localStorage.clear();sessionStorage.clear();
 state.locale="en";state.standalone=true;auth.loading=false;auth.user=null;
 auth.signIn.mockReset().mockResolvedValue({error:null});
 auth.signUp.mockReset().mockResolvedValue({error:null});
 auth.signInWithGoogle.mockReset().mockResolvedValue({error:null});
 auth.demoSignIn.mockReset().mockResolvedValue({error:null});state.toast.mockReset();
 vi.stubGlobal("matchMedia",vi.fn(q=>({ matches:q.includes("display-mode: standalone") && state.standalone,addEventListener:vi.fn(),removeEventListener:vi.fn() })));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals();vi.restoreAllMocks();});
for(const locale of supportedLocales) {
 test(`${locale} exact signed-out installed redirect offers optional slides, back, then signup form`,async()=>{
  state.locale=locale;const tx=translations[locale];mount();
  expect(await screen.findByRole("heading",{name:tx["installedWelcome.discoverTitle"]})).toBeVisible();
  expect(screen.getByTestId("path").textContent).toContain("/auth?");
  fireEvent.click(screen.getByRole("button",{name:tx["installedWelcome.next"]}));
  expect(screen.getByRole("heading",{name:tx["installedWelcome.participateTitle"]})).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:tx["common.back"]}));
  expect(screen.getByRole("heading",{name:tx["installedWelcome.discoverTitle"]})).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:tx["installedWelcome.next"]}));
  fireEvent.click(screen.getByRole("button",{name:tx["installedWelcome.next"]}));
  expect(screen.getByRole("heading",{name:tx["installedWelcome.cardTitle"]})).toBeVisible();
  fireEvent.click(screen.getByRole("button",{name:tx["auth.create"]}));
  expect(screen.getByLabelText(tx["auth.name"])).toBeVisible();
  expect(screen.getByLabelText(tx["auth.email"])).toBeVisible();
  expect(screen.getByLabelText(tx["auth.password"])).toHaveAttribute("autocomplete","new-password");
  expect(screen.getByRole("link",{name:tx["installedWelcome.terms"]})).toHaveAttribute("href","/terms");
  expect(auth.signUp).not.toHaveBeenCalled();
 });
}
test("skip is dismissible and persistent without requiring sign up",async()=>{
 const v=mount();fireEvent.click(await screen.findByRole("button",{name:translations.en["installedWelcome.skip"]}));
 expect(screen.getByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();
 v.unmount();mount();expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();
 expect(screen.queryByText(translations.en["installedWelcome.discoverTitle"])).toBeNull();
});
test("browse first dismisses optional intro and retains public discovery",async()=>{
 mount();fireEvent.click(await screen.findByRole("link",{name:translations.en["installedWelcome.explore"]}));
 expect(await screen.findByText("Discover public content")).toBeVisible();expect(auth.signIn).not.toHaveBeenCalled();
});
test("signed-in return goes directly to Today",async()=>{
 auth.user={id:"synthetic-owner"};mount();
 expect(await screen.findByText("Today content")).toBeVisible();expect(screen.queryByText(translations.en["installedWelcome.discoverTitle"])).toBeNull();
});
test("ordinary browser, deep-linked card, direct auth and public discovery never show intro",async()=>{
 state.standalone=false;const a=mount();expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();a.unmount();
 state.standalone=true;const b=mount("/card?ref=deep");expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();b.unmount();
 const c=mount("/auth?mode=login&role=merchant&next=%2Fstock");expect(await screen.findByText(translations.en["auth.previewWorkspace"])).toBeVisible();c.unmount();
 mount("/discover");expect(screen.getByText("Discover public content")).toBeVisible();
});
test("branded loading state is scoped to exact installed launch and responds to real auth resolution",async()=>{
 auth.loading=true;const v=mount();
 expect(screen.getByRole("status")).toHaveTextContent(translations.en["installedWelcome.loading"]);
 expect(screen.queryByText(translations.en["installedWelcome.discoverTitle"])).toBeNull();
 auth.loading=false;v.rerender(<MemoryRouter><TestRoutes/></MemoryRouter>);
 expect(await screen.findByRole("heading",{name:translations.en["installedWelcome.discoverTitle"]})).toBeVisible();
});
test("other loading branches remain generic",()=>{
 auth.loading=true;mount("/card");expect(screen.getByText(translations.en["web.initializing"])).toBeVisible();
 expect(screen.queryByText(translations.en["installedWelcome.loading"])).toBeNull();
});
test("strict entry predicates allow exact recovery but reject conflicting state, extra intent and inaccessible storage",()=>{
 expect(isInstalledLaunch("/today","?source=pwa","")).toBe(true);
 expect(isInstalledLaunch("/today","?source=pwa&next=x","")).toBe(false);
 const query="?mode=login&next=%2Ftoday%3Fsource%3Dpwa";
 expect(hasInstalledWelcomeEntry("/today?source=pwa","/today?source=pwa",query)).toBe(true);
 expect(hasInstalledWelcomeEntry("/today?source=pwa","",query)).toBe(true);
 expect(hasInstalledWelcomeEntry("/today?source=pwa","/card",query)).toBe(false);
 expect(hasInstalledWelcomeEntry("/today?source=pwa","",query+"&mode=login")).toBe(false);
 expect(hasInstalledWelcomeEntry("/today?source=pwa","",query,"#other")).toBe(false);
 expect(hasInstalledWelcomeEntry("/today?source=pwa","/today?source=pwa",query+"&role=merchant")).toBe(false);
 vi.spyOn(Storage.prototype,"getItem").mockImplementation(()=>{throw new Error("Unavailable storage")});
 expect(hasInstalledWelcomeEntry("/today?source=pwa","/today?source=pwa",query)).toBe(false);
});
test("rejected sign-in recovers the same form and displays truthful error, OAuth retains next",async()=>{
 auth.signIn.mockRejectedValue(new Error("offline"));
 mount();fireEvent.click(await screen.findByRole("button",{name:translations.en["auth.signIn"]}));
 fireEvent.change(screen.getByLabelText(translations.en["auth.email"]),{target:{value:"synthetic@example.test"}});
 fireEvent.change(screen.getByLabelText(translations.en["auth.password"]),{target:{value:"synthetic-pass"}});
 const submit=screen.getByRole("button",{name:translations.en["auth.signIn"]});
 fireEvent.click(submit);
 await waitFor(()=>expect(state.toast).toHaveBeenCalledWith(expect.objectContaining({description:translations.en["installedWelcome.authRetry"]})));
 expect(submit).toBeEnabled();
 expect(auth.signIn).toHaveBeenCalledWith("synthetic@example.test","synthetic-pass");
 fireEvent.click(screen.getByRole("button",{name:"Google"}));
 await waitFor(()=>expect(auth.signInWithGoogle).toHaveBeenCalledWith({role:null,next:"/today?source=pwa"}));
});
test("synthetic successful sign-in retains post-login redirect",async()=>{
 mount();fireEvent.click(await screen.findByRole("button",{name:translations.en["installedWelcome.skip"]}));
 fireEvent.change(screen.getByLabelText(translations.en["auth.email"]),{target:{value:"synthetic@example.test"}});
 fireEvent.change(screen.getByLabelText(translations.en["auth.password"]),{target:{value:"synthetic-pass"}});
 fireEvent.click(screen.getByRole("button",{name:translations.en["auth.signIn"]}));
 expect(await screen.findByText("Existing redirect destination")).toBeVisible();
});


const recoveredUrl = "/auth?mode=login&next=%2Ftoday%3Fsource%3Dpwa";
test("an exact installed auth URL restored without router state shows welcome once, while loading displays splash not auth",async()=>{
 auth.loading=true;
 const v=mount(recoveredUrl);
 expect(screen.getByRole("status")).toHaveTextContent(translations.en["installedWelcome.loading"]);
 expect(screen.queryByLabelText(translations.en["auth.email"])).toBeNull();
 auth.loading=false;v.rerender(<MemoryRouter><TestRoutes/></MemoryRouter>);
 expect(await screen.findByText(translations.en["installedWelcome.discoverTitle"])).toBeVisible();
 fireEvent.click(screen.getByRole("button",{name:translations.en["installedWelcome.skip"]}));
 expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();
 v.unmount();mount(recoveredUrl);
 expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();
});
test("recovered auth entry is isolated from ordinary browser or unrelated query intent",async()=>{
 state.standalone=false;const a=mount(recoveredUrl);
 expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();a.unmount();
 state.standalone=true;mount(recoveredUrl+"&plan=example");
 expect(await screen.findByRole("heading",{name:translations.en["auth.welcomeBack"]})).toBeVisible();
 expect(isInstalledAuthLaunch("/auth", "?mode=signup&next=%2Ftoday%3Fsource%3Dpwa")).toBe(false);
 expect(isInstalledAuthLaunch("/auth", "?mode=login&next=%2Fcard")).toBe(false);
});
test("second storage complements missing persistent marker and explicit first choice remains remembered",()=>{
 sessionStorage.setItem("promorang.installed-welcome.seen.v1","1");
 expect(hasInstalledWelcomeEntry("/today?source=pwa","",recoveredUrl.slice(5))).toBe(false);
});
test("review tour is optional, separate from sign-in and leaves both seen markers unchanged",()=>{
 const close=vi.fn();
 render(<MemoryRouter><InstalledWelcome onClose={close}/></MemoryRouter>);
 expect(screen.getByRole("heading",{name:translations.en["installedWelcome.discoverTitle"]})).toBeVisible();
 expect(screen.queryByRole("button",{name:translations.en["auth.signIn"]})).toBeNull();
 expect(screen.queryByRole("button",{name:translations.en["auth.signUp"]})).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:translations.en["installedWelcome.next"]}));
 fireEvent.click(screen.getByRole("button",{name:translations.en["installedWelcome.next"]}));
 fireEvent.click(screen.getByRole("button",{name:translations.en["installedWelcome.done"]}));
 expect(close).toHaveBeenCalledOnce();
 expect(localStorage.getItem("promorang.installed-welcome.seen.v1")).toBeNull();
 expect(sessionStorage.getItem("promorang.installed-welcome.seen.v1")).toBeNull();
 expect(auth.signIn).not.toHaveBeenCalled();
 expect(auth.signUp).not.toHaveBeenCalled();
 expect(isWelcomeReplayRoute("/help","?intro=1")).toBe(true);
 expect(isWelcomeReplayRoute("/help","?intro=1&other=2")).toBe(false);
});

test("founder artwork is requested only during installed loading; artwork failure preserves loading and fallback",()=>{
 auth.loading=true;const v=mount();
 const status=screen.getByRole("status");
 const artwork=status.querySelector<HTMLImageElement>(".installed-launch-artwork")!;
 expect(artwork).toHaveAttribute("width","864");
 expect(artwork).toHaveAttribute("height","1536");
 expect(artwork.src).toContain("promorang-installed-launch.jpg");
 fireEvent.error(artwork);
 expect(status.querySelector(".installed-launch-artwork")).toBeNull();
 expect(status.querySelector(".installed-launch-fallback")).toHaveAttribute("src","/pwa-192-v2.png");
 expect(status).toHaveTextContent(translations.en["installedWelcome.loading"]);
 v.unmount();
});

test("artwork supports directional single-finger swipe without intercepting vertical scroll",async()=>{
 const v=mount();
 const tx=translations.en;
 await screen.findByRole("heading",{name:tx["installedWelcome.discoverTitle"]});
 const art=v.container.querySelector(".welcome-art")!;
 fireEvent.touchStart(art,{touches:[{clientX:300,clientY:110}]});
 fireEvent.touchEnd(art,{changedTouches:[{clientX:140,clientY:115}]});
 expect(screen.getByRole("heading",{name:tx["installedWelcome.participateTitle"]})).toBeVisible();
 fireEvent.touchStart(art,{touches:[{clientX:100,clientY:100}]});
 fireEvent.touchEnd(art,{changedTouches:[{clientX:103,clientY:220}]});
 expect(screen.getByRole("heading",{name:tx["installedWelcome.participateTitle"]})).toBeVisible();
 fireEvent.touchStart(art,{touches:[{clientX:100,clientY:100}]});
 fireEvent.touchEnd(art,{changedTouches:[{clientX:240,clientY:100}]});
 expect(screen.getByRole("heading",{name:tx["installedWelcome.discoverTitle"]})).toBeVisible();
});
