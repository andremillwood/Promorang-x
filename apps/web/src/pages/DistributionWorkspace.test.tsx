import {fireEvent,render,screen,cleanup,waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {beforeEach,afterEach,expect,it,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import PromoPushCreator from "./PromoPushCreator";
import PromoPushPromoterPortal from "./PromoPushPromoterPortal";
import {aggregateDistributionMetrics,safeDistributionUrl} from "./distribution-workspace";

const fixture=vi.hoisted(()=>({assignments:vi.fn(),links:vi.fn(),campaigns:vi.fn(),mutate:vi.fn(),retry:vi.fn(),copy:vi.fn(),scope:{activeOrgId:null as string|null}}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:"fixture"},session:{user:{id:"fixture"},access_token:"synthetic"},loading:false,activeOrgId:fixture.scope.activeOrgId,organizations:[],agencyClients:[]})}));
vi.mock("@/hooks/usePromoPush",()=>({
  usePromoPushPromoterAssignments:fixture.assignments,usePromoPushCreatorLinks:fixture.links,usePromoPushActiveCampaigns:fixture.campaigns,
  useCreatePromoPushCreatorLink:()=>({isPending:false,mutate:fixture.mutate}),
}));
vi.mock("@/components/onboarding/StakeholderActivationProgress",()=>({StakeholderActivationProgress:()=>null}));
const ready=(data:any[])=>({data,isLoading:false,error:null,isFetching:false,refetch:fixture.retry});
const failed=(data?:any[])=>({data,isLoading:false,error:new Error("fixture"),isFetching:false,refetch:fixture.retry});
const show=(creator=false)=>render(withI18n(<MemoryRouter>{creator?<PromoPushCreator/>:<PromoPushPromoterPortal/>}</MemoryRouter>));
const channel={tracking_link:"https://review.invalid/go/fixture",metrics:{clicks:4,joins:2,proof_verified:1}};
const assignment={id:"assignment",status:"assigned",campaign:{title:"Fixture campaign",geo_label:"Kingston"},channel,flyer_url:"https://review.invalid/flyer"};
const link={id:"link",campaign_id:"linked",label:"Fixture link",tracking_link:channel.tracking_link,metrics:channel.metrics,campaign:{title:"Fixture creator campaign",status:"active"},earnings:{total:70,pending:20,paid:50}};
const campaign={id:"available",title:"Another campaign",geo_label:"Kingston",reward_rules:{creator_verified_action_jmd:100,creator_verified_action_gems:2}};
beforeEach(()=>{vi.clearAllMocks();fixture.scope.activeOrgId=null;fixture.assignments.mockReturnValue(ready([]));fixture.links.mockReturnValue(ready([]));fixture.campaigns.mockReturnValue(ready([]));fixture.copy.mockResolvedValue(undefined);Object.defineProperty(navigator,"clipboard",{configurable:true,value:{writeText:fixture.copy}});});
afterEach(cleanup);
it("promoter has usable print asset, real assignment and recorded clicks rather than false scan count",()=>{
 fixture.assignments.mockReturnValue(ready([assignment]));show();
 expect(screen.getByRole("heading",{name:"Fixture campaign"})).toBeVisible();
 expect(screen.getByRole("button",{name:"Download QR"})).toBeEnabled();
 expect(screen.getByRole("link",{name:"Download flyer"})).toHaveAttribute("href",assignment.flyer_url);
 expect(screen.getAllByText("Recorded clicks")).toHaveLength(2);
 expect(screen.getAllByText("4")).toHaveLength(2);
});
it("missing or unsafe QR and closed assignments never show download actions",()=>{
 fixture.assignments.mockReturnValue(ready([{...assignment,channel:null,flyer_url:"javascript:alert(1)"},{...assignment,id:"closed",status:"removed"}]));show();
 expect(screen.queryByRole("button",{name:"Download QR"})).toBeNull();
 expect(screen.queryByRole("link",{name:"Download flyer"})).toBeNull();
 expect(screen.getByText("No QR asset available")).toBeVisible();
 expect(screen.getByText("Some records are unavailable.")).toBeVisible();
});
it("failed assignment source does not show stale records or an empty state",()=>{
 fixture.assignments.mockReturnValue(failed([assignment]));show();
 expect(screen.getByRole("alert")).toHaveTextContent("Assignments are unavailable");
 expect(screen.queryByText("Fixture campaign")).toBeNull();expect(screen.queryByText("No assignments yet")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(fixture.retry).toHaveBeenCalledOnce();
});
it("empty assignments lead to genuine opportunities",()=>{show();expect(screen.getByRole("link",{name:"Find opportunities"})).toHaveAttribute("href","/earn");});
it("creator link shares only recorded active links and excludes already linked campaigns",async()=>{
 fixture.links.mockReturnValue(ready([link]));fixture.campaigns.mockReturnValue(ready([campaign,{...campaign,id:"linked",title:"Already linked"}]));show(true);
 expect(screen.queryByText("Already linked")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Copy link"}));await waitFor(()=>expect(screen.getByText("Link copied")).toBeVisible());expect(fixture.copy).toHaveBeenCalledWith(channel.tracking_link);
 fireEvent.click(screen.getByRole("button",{name:"Create link"}));expect(fixture.mutate).toHaveBeenCalledWith("available");
 expect(screen.queryByText(/JMD|70|100 per verified action/)).toBeNull();
 expect(screen.getByText(/currency-separated records/)).toBeVisible();
});
it("clipboard denial returns a manual-copy status without fake success",async()=>{
 fixture.copy.mockRejectedValueOnce(new Error("denied"));fixture.links.mockReturnValue(ready([link]));show(true);
 fireEvent.click(screen.getByRole("button",{name:"Copy link"}));expect(await screen.findByText(/Couldn't copy/)).toBeVisible();
 expect(screen.queryByText("Link copied")).toBeNull();
});
it("unavailable creator-link history prevents duplicate creation or stale link sharing",()=>{
 fixture.links.mockReturnValue(failed([link]));fixture.campaigns.mockReturnValue(ready([campaign]));show(true);
 expect(screen.queryByRole("button",{name:"Create link"})).toBeNull();expect(screen.queryByRole("button",{name:"Copy link"})).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(fixture.retry).toHaveBeenCalledOnce();
});
it("historical campaign link does not offer sharing",()=>{fixture.links.mockReturnValue(ready([{...link,campaign:{...link.campaign,status:"completed"}}]));show(true);expect(screen.queryByRole("button",{name:"Copy link"})).toBeNull();expect(screen.getByText(/not currently marked active/)).toBeVisible();});
it("unknown metrics remain unknown and genuine zero is zero",()=>{
 expect(aggregateDistributionMetrics([])).toEqual({clicks:0,joins:0,proof_verified:0});
 expect(aggregateDistributionMetrics([{clicks:2,joins:0,proof_verified:0},null])).toEqual({});
 expect(aggregateDistributionMetrics([{clicks:2,joins:0,proof_verified:1},{clicks:3,joins:2}])).toEqual({clicks:5,joins:2});
 expect(safeDistributionUrl("javascript:alert(1)")).toBeNull();expect(safeDistributionUrl("https://user:secret@review.invalid")).toBeNull();
});

it("managed client context never reads personal assignments or creator links",()=>{
 fixture.scope.activeOrgId="unresolved-client";
 show(true);expect(screen.getByText("Managed client selected")).toBeVisible();expect(fixture.links).not.toHaveBeenCalled();expect(fixture.campaigns).not.toHaveBeenCalled();
 cleanup();show();expect(fixture.assignments).not.toHaveBeenCalled();
});

it.each([["es-419","Activaciones en la calle","Descargar QR"],["pt-BR","Ativações de rua","Baixar QR"]] as const)("renders localized task and asset control in %s",(locale,title,action)=>{
 fixture.assignments.mockReturnValue(ready([assignment]));
 render(withI18n(<MemoryRouter><PromoPushPromoterPortal/></MemoryRouter>,locale));
 expect(screen.getByRole("heading",{name:title})).toBeVisible();expect(screen.getByRole("button",{name:action})).toBeVisible();
});
it("explicitly inactive channel is not a shareable link",()=>{
 fixture.links.mockReturnValue(ready([{...link,is_active:false}]));show(true);expect(screen.queryByRole("button",{name:"Copy link"})).toBeNull();expect(screen.getByText("Link unavailable")).toBeVisible();
});
