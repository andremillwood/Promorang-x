import React from "react";
import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { cleanup,fireEvent,render,screen,within } from "@testing-library/react";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nContext";
import ContentDropDetail from "./ContentDropDetail";
const state=vi.hoisted(()=>({contextError:false,contextLoading:false,hasPiece:true,session:false,retry:vi.fn(),mutate:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({session:state.session?{access_token:"synthetic-invalid"}:null})}));
vi.mock("@/hooks/useContentDistribution",()=>({
 ContentDistributionRequestError:class extends Error{status=500},
 useContentDrop:()=>({data:{id:"release1",owner_id:"synthetic-owner",title:"Fixture Content",description:"Synthetic content",objective_type:"content_launch",status:"active",linked_moment_id:"m1",reward_config:{},content_distribution_assets:[{id:"a1",target_url:"https://example.invalid/original",asset_type:"link"}]},isLoading:false,error:null}),
 useContentDropLeaderboard:()=>({data:[],isLoading:false,error:null}),
 useContentDropContext:()=>({data:{campaign_id:"release1",content_id:"content1",moment:{id:"m1",title:"Fixture linked Moment",location:"Kingston"},stakeholders:[],commerce:[{id:"p1",name:"Fixture product",price:15,currency:"USD"}],piece:state.hasPiece?{user_quantity:987,current_price:321.45,change_24h:88.9}:null,promoshare:{enabled:false,entries_per_action:0}},isLoading:state.contextLoading,error:state.contextError?new Error("synthetic unavailable"):null,refetch:state.retry}),
 useRecordContentDropAction:()=>({isPending:false,isError:false,mutate:state.mutate})
}));
vi.mock("@/components/promorang/ExperiencePrimitives",()=>({ContributionReceipt:()=>null}));
vi.mock("@/components/economy/OpportunityTerms",()=>({OpportunityTerms:()=>null}));
vi.mock("@/components/value/ValueJourney",()=>({ProofReceipt:()=>null}));
vi.mock("@/lib/value-journey",()=>({recordJourneyEvent:vi.fn()}));
function view(locale="en"){localStorage.setItem("promorang:locale",locale);localStorage.setItem("promorang:locale_explicit","1");return render(<I18nProvider><MemoryRouter initialEntries={["/content-drops/release1"]}><Routes><Route path="/content-drops/:id" element={<ContentDropDetail/>}/></Routes></MemoryRouter></I18nProvider>)}
beforeEach(()=>{state.contextError=false;state.contextLoading=false;state.hasPiece=true;state.session=false;state.retry.mockClear();state.mutate.mockClear()});
afterEach(()=>{cleanup();localStorage.clear()});
it("unknown allocation is not a market or entitlement claim; original content, Moment, and commerce links survive",()=>{
 const {container}=view();
 const panel=screen.getByRole("region",{name:"Pieces · complimentary allocation"});
 expect(within(panel).getByText("Not verified")).toBeTruthy();
 expect(screen.getByText(/No entitlement is confirmed/)).toBeTruthy();
 expect(screen.queryByText(/987 owned|321\.45|88\.9/)).toBeNull();
 expect(container.querySelector('a[href="/pieces/content/content1"]')).toBeNull();
 expect(container.querySelector('a[href="https://example.invalid/original"]')).toBeTruthy();
 expect(screen.getByRole("link",{name:/Fixture linked Moment/})).toHaveAttribute("href","/moments/m1");
 expect(screen.getByRole("link",{name:/Fixture product/})).toHaveAttribute("href","/shop/p1");
 expect(screen.getByText("USD 15")).toBeTruthy();
 expect(state.mutate).not.toHaveBeenCalled();
});
it("missing legacy market row does not assert zero or allocation; unavailable remains honest",()=>{
 state.hasPiece=false;view();expect(screen.getByText("Not verified")).toBeTruthy();
 cleanup();state.contextError=true;view();
 expect(screen.getByText(/allocation source could not be checked/i)).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Retry context"}));expect(state.retry).toHaveBeenCalledOnce();
 expect(state.mutate).not.toHaveBeenCalled();
});
it("loading is not a scarcity/zero or entitlement state",()=>{
 state.contextLoading=true;view();expect(screen.queryByText("Not verified")).toBeNull();
 expect(screen.queryByText(/321\.45/)).toBeNull();
});
it.each([["es-419","Sin verificar"],["pt-BR","Não verificado"]])("localized unknown %s",(locale,label)=>{
 view(locale);expect(screen.getByText(label)).toBeTruthy();
});
