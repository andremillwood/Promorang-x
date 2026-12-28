import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PublicMomentDetail } from "./PublicMomentDetail";
import { isUnclaimedImportedMoment } from "@/lib/imported-listing-claims";

const fixture=vi.hoisted(()=>({id:"11111111-2222-4333-8444-555555555555",slug:"source-event",title:"Source event",description:"Organizer's words",content_origin:"imported",ownership_status:"unclaimed",claim_status:"unclaimed",host_id:null,organizer_id:null,external_source_url:"https://tickets.example/event",scene_slug:"real-scene",scene_title:"Real Scene",reward:"Unsupported reward",participant_count:7,associated_offers:[{id:"unsupported",title:"Unsupported access"}],associated_brands:[{slug:"unsupported",name:"Unsupported partner"}],starts_at:"2030-01-02T22:00:00Z",schedule_precision:"exact",lifecycle:"upcoming"}));
const feed=vi.hoisted(()=>({moment:{...fixture}}));
vi.mock("@/hooks/useCanonicalMomentFeed",()=>({useCanonicalMomentFeed:()=>({data:{moments:[feed.moment]},isLoading:false,isError:false})}));
vi.mock("@/services/public-moment-detail",()=>({getPublicMomentDetail:vi.fn()}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/components/media/BrandImage",()=>({BrandImage:()=>null}));
vi.mock("@/components/marketing/MarketingPhysics",()=>({CurrentArc:()=>null}));
vi.mock("@/pages/Growth",()=>({MomentActions:()=> <div>JOIN_MUTATION</div>}));
vi.mock("@/components/SaveButton",()=>({SaveButton:({momentId,labels}:any)=><button data-testid="persisted-save" data-id={momentId}>{labels?.save}</button>}));
vi.mock("@/components/moments/ImportedMomentClaim",()=>({ImportedMomentClaim:()=>null}));
vi.mock("@/services/moment-feed",()=>({momentLifecycleLabel:()=>"Upcoming"}));
vi.mock("@/i18n/geo-locale",()=>({currentUiLocale:()=>"en"}));
vi.mock("@/i18n/I18nContext",()=>({translate:(key:string)=>key,useI18n:()=>({t:(key:string)=>key,formatNumber:String,locale:"en"})}));
function view(signedIn=false) {
  const client=new QueryClient({defaultOptions:{queries:{retry:false}}});
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/moments/source-event"]}><Routes><Route path="/moments/:id" element={<PublicMomentDetail signedIn={signedIn} />}/></Routes></MemoryRouter></QueryClientProvider>);
}
beforeEach(()=>{feed.moment={...fixture};});
afterEach(()=>{cleanup();vi.restoreAllMocks();});
it("offers external access, sign-in to save, real scene navigation and no invented participation",()=>{
  view();
  expect(screen.getByRole("link",{name:"Open event source"}).getAttribute("href")).toBe(fixture.external_source_url);
  expect(screen.getByRole("link",{name:"Sign in to save to my plans"}).getAttribute("href")).toBe("/auth?mode=login&next=%2Fmoments%2Fsource-event");
  expect(screen.getByText(/not a ticket, reservation, attendance confirmation or reward/)).toBeTruthy();
  expect(screen.queryByText("JOIN_MUTATION")).toBeNull();
  expect(screen.queryByRole("region",{name:"Complimentary Pieces"})).toBeNull();
  expect(screen.queryByText("Unsupported reward")).toBeNull();
  expect(screen.queryByText("Unsupported partner")).toBeNull();
  expect(screen.queryByText("Unsupported access")).toBeNull();
  expect(screen.getByText("Real Scene").closest("a")?.getAttribute("href")).toBe("/scenes/real-scene");
});
it("reuses the existing private saved-moment button and saved page for a signed-in plan",()=>{
  view(true);
  const save=screen.getByTestId("persisted-save");
  expect(save.textContent).toBe("Save to my plans");
  expect(save.getAttribute("data-id")).toBe(fixture.id);
  expect(screen.getByRole("link",{name:"View my saved plans"}).getAttribute("href")).toBe("/saved");
  expect(screen.queryByText("JOIN_MUTATION")).toBeNull();
});
it("copies the canonical source listing link, never an invented ticket",async()=>{
  const write=vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:write}});
  view();fireEvent.click(screen.getByRole("button",{name:"Copy event link"}));
  await waitFor(()=>expect(write).toHaveBeenCalledWith("https://www.promorang.co/moments/source-event"));
  expect(screen.getByRole("status").textContent).toBe("Event link copied");
});
it("offers a manual link when clipboard/native sharing is unavailable",async()=>{
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:undefined});
  Object.defineProperty(navigator,"share",{configurable:true,value:undefined});
  view();fireEvent.click(screen.getByRole("button",{name:"Copy event link"}));
  expect((await screen.findByRole("textbox")).getAttribute("value")).toBe("https://www.promorang.co/moments/source-event");
});
it("offers a contextual invite fallback without losing the canonical event destination",async()=>{
  Object.defineProperty(navigator,"clipboard",{configurable:true,value:undefined});
  Object.defineProperty(navigator,"share",{configurable:true,value:undefined});
  view();fireEvent.click(screen.getByRole("button",{name:"web.shareMoment"}));
  fireEvent.click(screen.getByRole("button",{name:"Come with me."}));
  fireEvent.click(screen.getByRole("button",{name:"Share invite"}));
  const fallback=await screen.findByRole("textbox",{name:"Copy this message to share."});
  expect(fallback).toHaveValue("Come with me.\nSource event\n"+new URL("/moments/source-event",window.location.origin).href);
  expect(screen.queryByText(/50 Gems|10% commission/)).toBeNull();
});
it("fails closed on missing or conflicting external claim authority; preserves owned verified host records",()=>{
  expect(isUnclaimedImportedMoment(fixture)).toBe(true);
  expect(isUnclaimedImportedMoment({...fixture,claim_status:"claimed",host_id:"host"})).toBe(true);
  expect(isUnclaimedImportedMoment({...fixture,content_origin:"scraped"})).toBe(true);
  expect(isUnclaimedImportedMoment({...fixture,ownership_status:"owned",claim_status:"verified",organizer_id:"host"})).toBe(false);
  expect(isUnclaimedImportedMoment({...fixture,content_origin:"stakeholder_created"})).toBe(false);
});

it("does not present the anchor hour as a confirmed time for date-only source records",()=>{
  feed.moment={...fixture,schedule_precision:"date"};
  view();
  expect(screen.queryByText(/10:00 PM/)).toBeNull();
  expect(screen.getAllByText(/Wed, Jan 2/).length).toBeGreaterThan(0);
});

it("prioritizes the real safe source action before guidance and keeps entry truth",()=>{
 const {container}=view(); const action=screen.getByRole("link",{name:"Open event source"}); const guidance=screen.getByText(/Check the event source for current ticket availability/);
 expect(action.compareDocumentPosition(guidance)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
 expect(action.getAttribute("href")).toBe(fixture.external_source_url);
 expect(container.querySelector(".public-moment-entry--external")).toBeTruthy();
 expect(screen.getByText("PROMORANG has not confirmed your ticket or attendance.")).toBeTruthy();
});
it("retains guidance but renders no source action when URL is invalid",()=>{
 feed.moment={...fixture,external_source_url:"javascript:alert(1)"}; view();
 expect(screen.queryByRole("link",{name:"Open event source"})).toBeNull();
 expect(screen.getByText(/Check the event source for current ticket availability/)).toBeTruthy();
});

it.each([false,true])("renders one truthful Pieces statement before tabs for a canonical owned Moment, signedIn=%s",(signedIn)=>{
  feed.moment={...fixture,content_origin:"stakeholder_created",ownership_status:"owned",claim_status:"verified",host_id:"host",external_source_url:null};
  const {container}=view(signedIn);
  const panel=screen.getByRole("region",{name:"Complimentary Pieces"});
  expect(panel.textContent).toContain("No complimentary allocation is verified for this Moment.");
  expect(panel.closest(".moment-entry-facts")).toBeTruthy();
  expect(panel.querySelector("button,a,dd")).toBeNull();
  expect(screen.getAllByRole("region",{name:"Complimentary Pieces"})).toHaveLength(1);
});
