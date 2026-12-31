import {render,screen,cleanup,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {beforeEach,afterEach,it,expect,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
const state=vi.hoisted(()=>({role:"host", hook:vi.fn(),retry:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:"fixture"},session:{user:{id:"fixture"},access_token:"test"},activeRole:state.role,loading:false})}));
vi.mock("@/hooks/useOwnerToday",()=>({useOwnerToday:state.hook}));
import {OperatorToday} from "./OperatorToday";
const ready=(task:any=null,partial=false)=>({eligible:true,managed:false,online:true,loading:false,error:false,fetching:false,data:{task,partial},retry:state.retry});
const mount=(preview=false)=>render(withI18n(<MemoryRouter initialEntries={[preview?"/app-preview":"/today"]}><OperatorToday role={state.role as any} greeting="Good morning" workspace={state.role==="host"?"Host":"Merchant"} status="ready" retry={()=>{}} preview={preview}/></MemoryRouter>));
beforeEach(()=>{state.role="host";state.hook.mockReset();state.retry.mockReset();});
afterEach(cleanup);
it("uses a real host task and one primary actual Studio route",()=>{
 state.hook.mockReturnValue(ready({kind:"host-upcoming",title:"Test scheduled experience",startsAt:"2030-01-02T00:00:00Z",timeZone:"America/Jamaica"}));
 mount();expect(screen.getByText("Test scheduled experience")).toBeVisible();expect(screen.getByText("Next scheduled Moment")).toBeVisible();
 expect(screen.getByRole("link",{name:"Open Moments"})).toHaveAttribute("href","/dashboard?view=studio&tab=moments");
 expect(document.querySelectorAll(".operator-today-primary")).toHaveLength(1);expect(screen.queryByText(/live now/i)).toBeNull();
});
it("merchant pending records action is review, not payment or fulfillment",()=>{
 state.role="merchant";state.hook.mockReturnValue(ready({kind:"merchant-pending",receiptType:"reservation"}));mount();
 expect(screen.getByText("Pending customer record")).toBeVisible();expect(screen.getByText("Reservation")).toBeVisible();
 expect(screen.getByRole("link",{name:"Review records"})).toHaveAttribute("href","/dashboard?view=studio&tab=commerce");
 expect(screen.queryByText(/payments received/i)).toBeNull();expect(screen.getByRole("link",{name:"Redemption scanner"})).toBeVisible();
});
it("partial record stays visible with retry",()=>{
 state.role="merchant";state.hook.mockReturnValue(ready({kind:"merchant-listing",active:true,title:"Test product"},true));mount();
 expect(screen.getByText("Test product")).toBeVisible();expect(screen.getByText("Some work could not load.",{exact:false})).toBeVisible();fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(state.retry).toHaveBeenCalledOnce();
});
it("offline hides stale personal tasks, keeps workspace links",()=>{
 state.hook.mockReturnValue({...ready({kind:"host-draft",title:"stale"}),online:false});mount();
 expect(screen.getByText("You’re offline")).toBeVisible();expect(screen.queryByText("stale")).toBeNull();expect(screen.getByRole("link",{name:"Open Host studio"})).toBeVisible();
});
it("managed context does not show private personal work",()=>{
 state.hook.mockReturnValue({...ready({kind:"host-draft",title:"private"}),eligible:false,managed:true});mount();
 expect(screen.getByText("Managed client selected")).toBeVisible();expect(screen.queryByText("private")).toBeNull();expect(document.querySelector(".operator-today-primary")).toBeNull();
});
it("preview does not read owner data or show live task",()=>{
 state.hook.mockReturnValue(ready({kind:"host-draft",title:"private"}));mount(true);expect(state.hook).not.toHaveBeenCalled();expect(screen.getByRole("link",{name:"Create Moment"})).toBeVisible();expect(screen.queryByText("private")).toBeNull();
});

it.each([
 ["creator",{kind:"creator-release",title:"My release",status:"draft"},"My release","Release draft","Open release studio","/dashboard?view=studio&tab=studio"],
 ["brand",{kind:"brand-campaign",title:"My campaign",status:"inactive"},"My campaign","Campaign not active","Review campaigns","/dashboard?view=studio&tab=campaigns"],
 ["agency",{kind:"agency-relationship",title:"Client Beta",status:"pending"},"Client Beta","Client connection pending","Open client workspace","/dashboard?view=studio&tab=clients"],
 ["marketing",{kind:"marketing-push",title:"Distribution test",status:"draft"},"Distribution test","PromoPush draft","Review PromoPush campaigns","/promopush?tab=track"],
 ["promoter",{kind:"promoter-assignment",status:"assigned"},"Your promotion assignment","Assignment recorded","Open assignments","/promopush/promoter"],
])("renders %s actual role task with a single real primary link",(role,task,title,meta,action,href)=>{
 state.role=role;state.hook.mockReturnValue(ready(task));mount();
 expect(screen.getByText(title)).toBeVisible();expect(screen.getByText(meta)).toBeVisible();
 expect(document.querySelectorAll(".operator-today-primary")).toHaveLength(1);
 expect(screen.getByRole("link",{name:action})).toHaveAttribute("href",href);
});
it("agency with no selected organization gives scope selection, not synthetic empty clients",()=>{
 state.role="agency";state.hook.mockReturnValue({...ready(),agencyUnselected:true,eligible:false});mount();
 expect(screen.getByText("Choose your agency workspace")).toBeVisible();
 expect(screen.queryByText("Connect your first client")).toBeNull();
});
it("marketing unavailable cannot imply no distribution yet",()=>{
 state.role="marketing";state.hook.mockReturnValue({...ready(),error:true,data:undefined});mount();
 expect(screen.getByText("Your work could not load")).toBeVisible();expect(screen.queryByText("Plan your next distribution")).toBeNull();
});

it("shows actual recent records without creating additional primary actions or empty sections",()=>{
 state.role="creator";state.hook.mockReturnValue({...ready({kind:"creator-release",title:"Draft selected",status:"draft"}),data:{task:{kind:"creator-release",title:"Draft selected",status:"draft"},partial:false,more:[{kind:"creator-release",title:"Other release",status:"paused"}]}});
 mount();expect(screen.getByRole("region",{name:"More recent work"})).toBeVisible();expect(screen.getByText("Other release")).toBeVisible();expect(document.querySelectorAll(".operator-today-primary")).toHaveLength(1);
});

it.each([["creator","Creator links","/promopush/creator"],["promoter","Street assignments","/promopush/promoter"]])("preserves an entry point to %s distribution even when there is no current task",(role,name,href)=>{
 state.role=role;state.hook.mockReturnValue(ready());mount();
 expect(screen.getByRole("link",{name})).toHaveAttribute("href",href);
});
