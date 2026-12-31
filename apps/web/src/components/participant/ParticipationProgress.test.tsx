import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach,beforeEach,describe,expect,it,vi } from "vitest";
import { withI18n } from "@/test/withI18n";
const fx=vi.hoisted(()=>{
 const uid="11111111-1111-4111-8111-111111111111";
 return {uid,auth:{user:{id:uid},session:{access_token:"local-fixture",user:{id:uid}}},wallet:vi.fn(),gems:vi.fn(),memories:vi.fn(),receipts:vi.fn(),moment:vi.fn(),circles:vi.fn(),standing:vi.fn()};
});
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>fx.auth}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/lib/participation-progress",()=>({participationId:(x:any)=>typeof x==="string"&&/^[a-f0-9-]{36}$/i.test(x),readParticipationWallet:fx.wallet,readParticipationGems:fx.gems,readParticipationMemories:fx.memories,readParticipationReceipts:fx.receipts,readMomentProgress:fx.moment,readPioneerStanding:fx.standing}));
vi.mock("@/lib/profile-community",()=>({readOwnProfileCommunity:fx.circles}));
import ParticipationProgress,{ProgressEntry} from "./ParticipationProgress";
const moment="22222222-2222-4222-8222-222222222222",id="33333333-3333-4333-8333-333333333333";
function mount(route="/progress",entry=false){
 const client=new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}});
 return render(withI18n(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{entry?<ProgressEntry momentId={moment}/>:<ParticipationProgress/>}</MemoryRouter></QueryClientProvider>,"en"));
}
beforeEach(()=>{vi.clearAllMocks();fx.auth.session.user.id=fx.uid;fx.wallet.mockResolvedValue(null);fx.gems.mockResolvedValue(null);fx.memories.mockResolvedValue([]);fx.receipts.mockResolvedValue([]);fx.moment.mockResolvedValue({reservation:"not_recorded",arrival:false,proof:"needed",memoryId:null});fx.circles.mockResolvedValue({crew:null,crewUnavailable:false,scenes:[],sceneCount:0,scenesUnavailable:false});fx.standing.mockResolvedValue({season:{name:"Fixture season",status:"active"},entries:[]});});
afterEach(cleanup);
describe("participation task surface",()=>{
 it("has genuine empty states, no invented initial balances or ranking",async()=>{
  mount();await screen.findByText("No reward receipts recorded yet.");expect(screen.getAllByText("Not recorded")).toHaveLength(3);expect(screen.getByText("No retained Pieces recorded yet.")).toBeVisible();expect(screen.getAllByRole("link",{name:"Find a Moment",exact:true})[0]).toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole("tab",{name:"Standings"}),{button:0,ctrlKey:false});await screen.findByText("No positive member rankings returned for this season.");expect(screen.queryByRole("table")).toBeNull();
 });
 it("shows four separate records and scoped proof, receipt and return",async()=>{
  fx.wallet.mockResolvedValue({points:125,keys:2});fx.gems.mockResolvedValue({balance:5});fx.memories.mockResolvedValue([{id,title:"Fixture Piece",momentId:moment}]);fx.moment.mockResolvedValue({reservation:"recorded",arrival:true,proof:"verified",memoryId:id});fx.receipts.mockResolvedValue([{id,state:"available",title:"Fixture proof",description:null,created:"2026-12-31T19:00Z",momentId:moment,proofMemoryId:id,rewards:[{currency:"memory",amount:1}]}]);
  mount("/progress?moment="+moment);await screen.findByText("Participation verified");expect(screen.queryByText("125")).toBeNull();expect(screen.getAllByText("Fixture Piece")[0]).toBeVisible();expect(screen.getByText("1 Piece collected")).toBeVisible();expect(screen.getByText("Receipt details")).toBeVisible();expect(fx.receipts).toHaveBeenCalledWith(fx.uid,moment);expect(screen.getByRole("link",{name:"Return to Moment"})).toHaveAttribute("href","/moments/"+moment);expect(screen.getByRole("link",{name:/Fixture Piece/})).toHaveAttribute("href","/vault");
 });
 it("shows real memberships and seasonal ranking distinct from wallet Points",async()=>{
  fx.circles.mockResolvedValue({crew:{id,name:"Fixture Crew"},crewUnavailable:false,scenes:[{id,slug:"fixture-scene",title:"Fixture Scene"}],sceneCount:1,scenesUnavailable:false});fx.standing.mockResolvedValue({season:{name:"Fixture season",status:"active"},entries:[{rank:1,name:"Fixture member",points:32}]});
  mount();fireEvent.mouseDown(screen.getByRole("tab",{name:"My circles"}),{button:0,ctrlKey:false});await screen.findByRole("link",{name:"Fixture Crew"});expect(screen.getByRole("link",{name:"Fixture Scene"})).toHaveAttribute("href","/scenes/fixture-scene");fireEvent.mouseDown(screen.getByRole("tab",{name:"Standings"}),{button:0,ctrlKey:false});await screen.findByRole("table");expect(within(screen.getByRole("table")).getByText("32")).toBeVisible();expect(screen.getByText(/not your wallet Points/)).toBeVisible();
 });
 it("does not request private sources for mismatch of account session",()=>{fx.auth.session.user.id=moment;mount();expect(screen.getByText("Sign in to see your own records.")).toBeVisible();expect(fx.wallet).not.toHaveBeenCalled();expect(fx.receipts).not.toHaveBeenCalled();});
 it("links directly from a Moment to its records",()=>{mount("/moments/"+moment,true);expect(screen.getByRole("link",{name:/Your participation in this Moment/})).toHaveAttribute("href","/progress?moment="+moment);});
});
