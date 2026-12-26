import React from "react";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { cleanup,fireEvent,render,screen,within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nContext";
import { MomentNow } from "./MomentNow";
import { PieceAllocationEvidence } from "@/components/participation/PieceAllocationEvidence";
import type { MomentLiveContext } from "@promorang/shared";

const fixture=vi.hoisted(()=>({data:null as MomentLiveContext|null,loading:false,error:false,fetching:false,retry:vi.fn()}));
vi.mock("@tanstack/react-query",()=>({useQuery:()=>({data:fixture.data,isLoading:fixture.loading,isError:fixture.error,isFetching:fixture.fetching,refetch:fixture.retry})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://example.invalid"}));
const sample:MomentLiveContext={moment_id:"m1",participation:{state:"completed"},commerce:[{listing_id:"l1",source_id:"p1",kind:"product",name:"Fixture product",price:15,currency:"USD",available_now:true,inventory_quantity:10}],moves:[{id:"move1",title:"Fixture action",proof_type:"checkin"}],piece:{user_quantity:987,current_price:321.45,change_24h:88.9},promoshare:{ticket_count:1,active_draw_count:0}};
function view(locale="en",onJoin?:()=>void){localStorage.setItem("promorang:locale",locale);localStorage.setItem("promorang:locale_explicit","1");return render(<I18nProvider><MemoryRouter><MomentNow momentId="m1" momentTitle="Fixture Moment" onJoin={onJoin}/></MemoryRouter></I18nProvider>)}
beforeEach(()=>{fixture.data=sample;fixture.loading=false;fixture.error=false;fixture.fetching=false;fixture.retry.mockClear()});
afterEach(()=>{cleanup();localStorage.clear()});
it("shows unknown complimentary allocation, not legacy market/holdings, preserving legitimate receipt and commerce links",()=>{
  const {container}=view();
  const panel=screen.getByRole("region",{name:"Pieces · complimentary allocation"});
  expect(within(panel).getByText("Not verified")).toBeTruthy();
  expect(screen.getByText(/No entitlement is confirmed/)).toBeTruthy();
  expect(screen.queryByText(/987 kept|987 owned|321\.45|88\.9/)).toBeNull();
  expect(container.querySelector('a[href="/pieces/moment/m1"]')).toBeNull();
  expect(screen.getByRole("link",{name:"Open Vault"})).toHaveAttribute("href","/vault");
  expect(screen.getByRole("link",{name:/Fixture product/})).toHaveAttribute("href","/shop/p1");
  expect(screen.getByText("USD 15")).toBeTruthy();
  expect(screen.getByText("Fixture action")).toBeTruthy();
  expect(screen.getByText("1 ticket")).toBeTruthy();
});
it("preserves existing synthetic join callback without claiming an allocation",()=>{
  fixture.data={...sample,participation:{state:"not_joined"}};
  const join=vi.fn();view("en",join);
  fireEvent.click(screen.getByRole("button",{name:"Join Moment"}));
  expect(join).toHaveBeenCalledOnce();
  expect(screen.getByText("Not verified")).toBeTruthy();
});
it("failed or missing context cannot display cached market/participation or false availability and can retry",()=>{
  fixture.error=true;view();
  expect(screen.getByRole("status").textContent).toContain("Moment unavailable");
  expect(screen.queryByText("Fixture product")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Try again"}));
  expect(fixture.retry).toHaveBeenCalledOnce();
});
it.each([["es-419","Sin verificar"],["pt-BR","Não verificado"]])("localized unknown %s",(locale,label)=>{
 view(locale);expect(screen.getByText(label)).toBeTruthy();
});

it("explicit withheld evidence is not reported as zero or permission to claim",()=>{
  localStorage.setItem("promorang:locale","en");localStorage.setItem("promorang:locale_explicit","1");
  render(<I18nProvider><PieceAllocationEvidence scope="moment" state="withheld"/></I18nProvider>);
  expect(screen.getByText("Not disclosed")).toBeTruthy();
  expect(screen.getByText(/allocation details are not disclosed/i)).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
  expect(screen.queryByRole("link")).toBeNull();
});
