import React from "react";
import { afterEach,expect,it,vi,beforeEach } from "vitest";
import { cleanup,render,screen } from "@testing-library/react";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import { I18nProvider } from "@/i18n/I18nContext";
import ContentMissionDetail from "./ContentMissionDetail";
const state=vi.hoisted(()=>({hasContent:true,mutate:vi.fn()}));
vi.mock("@tanstack/react-query",()=>({
 useQuery:({queryKey}:any)=>queryKey[0]==="o2o-mission"?{isLoading:false,data:{id:"fixture-mission",archetype:"side_quest",content:state.hasContent?{id:"fixture-content",title:"Fixture content",description:"Fixture story",platform:"youtube",platform_url:"https://fixture.invalid/original"}:null,moment:{id:"fixture-moment",title:"Fixture Moment"}}}:{data:null,isError:true},
 useMutation:()=>({mutate:state.mutate,isPending:false}),useQueryClient:()=>({})
}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:null,session:null})}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:vi.fn()})}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/components/guidance/GuidanceDisclosure",()=>({GuidanceDisclosure:()=>null}));
function view(){localStorage.setItem("promorang:locale","en");localStorage.setItem("promorang:locale_explicit","1");return render(<I18nProvider><MemoryRouter initialEntries={["/missions/fixture-mission"]}><Routes><Route path="/missions/:id" element={<ContentMissionDetail/>}/></Routes></MemoryRouter></I18nProvider>)}
beforeEach(()=>{state.hasContent=true;state.mutate.mockClear()});
afterEach(()=>{cleanup();localStorage.clear()});
it("shows one independent availability statement next to content without creating engagement",()=>{
 view(); const panel=screen.getByRole("region",{name:"Complimentary Pieces"});
 expect(panel.textContent).toContain("No complimentary allocation is verified for this Content.");
 expect(panel.querySelector("button,a,dd")).toBeNull();
 expect(screen.getAllByRole("region",{name:"Complimentary Pieces"})).toHaveLength(1);
 expect(state.mutate).not.toHaveBeenCalled();
});
it("does not display the allocation for a mission with no associated content record",()=>{
 state.hasContent=false;view();expect(screen.queryByRole("region",{name:"Complimentary Pieces"})).toBeNull();
});
