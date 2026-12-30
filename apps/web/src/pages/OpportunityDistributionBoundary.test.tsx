import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import GiveSomething from "./GiveSomething";
import DropClaim from "./DropClaim";
import EarnOpportunities from "./EarnOpportunities";
const mock=vi.hoisted(()=>({create:vi.fn(),take:vi.fn(),claim:vi.fn(),toast:vi.fn(),drop:{id:'drop',title:'Public offer',creatorName:'Sharer',issuerName:'Issuer',status:'active',remaining:0,available:false},opportunityRows:[{id:'mission:fixture',sourceKind:'mission',title:'A challenge',participationKind:'challenge',shareable:false,peopleGet:'Activity',youEarn:'Participation'}]}));
vi.mock("@/hooks/usePeopleExperience",()=>({useExperienceActions:()=>({createDrop:{mutateAsync:mock.create},claimDrop:{mutateAsync:mock.claim},takeOpportunity:{mutateAsync:mock.take}}),useGiveablePerks:()=>({data:[]}),usePublicDrop:()=>({data:mock.drop}),useOpportunities:()=>({data:mock.opportunityRows}),useExperienceHome:()=>({data:{}})}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:mock.toast})}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:'participant'},activeRole:'participant'})}));
vi.mock("@/components/people/ExperienceShell",()=>({ExperienceShell:({children}:{children:React.ReactNode})=><main>{children}</main>,QuietEmpty:()=>null}));
vi.mock("@/components/people/StakeholderLoop",()=>({StakeholderHowLead:()=>null}));
vi.mock("@/components/promorang/ParticipationEconomy",()=>({ParticipationEconomy:()=>null}));
vi.mock("@/components/media/BrandImage",()=>({BrandImage:()=>null}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({t:(k:string)=>k,formatNumber:(n:number)=>String(n)})}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:vi.fn()}));
afterEach(cleanup);beforeEach(()=>vi.clearAllMocks());
it("only offers audiences whose eligibility is implemented, and invalid explicit quantity cannot submit",()=>{
 render(<MemoryRouter initialEntries={["/give"]}><GiveSomething/></MemoryRouter>);
 expect(screen.getByRole("button",{name:"give.audience.everyone"})).toBeInTheDocument();
 expect(screen.getByRole("button",{name:"give.audience.first_x"})).toBeInTheDocument();
 for(const key of ["specific","most_active","complete_something"])expect(screen.queryByRole("button",{name:"give.audience."+key})).not.toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"give.audience.first_x"}));
 fireEvent.change(screen.getByPlaceholderText("give.firstPeoplePh"),{target:{value:"0"}});
 expect(screen.getByRole("button",{name:"give.dropIt"})).toBeDisabled();
 fireEvent.click(screen.getByRole("button",{name:"give.dropIt"}));expect(mock.create).not.toHaveBeenCalled();
});
it("depleted offer displays issuer and disables claiming",()=>{
 render(<MemoryRouter initialEntries={["/drop/example"]}><Routes><Route path="/drop/:slug" element={<DropClaim/>}/></Routes></MemoryRouter>);
 expect(screen.getByText("dropClaim.issuedBy")).toBeInTheDocument();
 const button=screen.getByRole("button",{name:"dropClaim.gone"});expect(button).toBeDisabled();fireEvent.click(button);expect(mock.claim).not.toHaveBeenCalled();
});
it("a public mission is not presented as something a user can mint a Drop from",()=>{
 render(<MemoryRouter initialEntries={["/earn?kind=challenge"]}><EarnOpportunities/></MemoryRouter>);
 const button=screen.getByRole("button",{name:"earn.notShareable"});expect(button).toBeDisabled();fireEvent.click(button);expect(mock.take).not.toHaveBeenCalled();
});
