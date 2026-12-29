import {render,screen,cleanup,fireEvent,waitFor} from "@testing-library/react";
import {afterEach,beforeEach,it,expect,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import {ReleaseDraftRecovery} from "./ReleaseDraftRecovery";
const state=vi.hoisted(()=>({attach:vi.fn(),activate:vi.fn()}));
vi.mock("@/hooks/useContentDistribution",()=>({useAddContentDropAsset:()=>({mutateAsync:state.attach,isPending:false}),useUpdateContentDropStatus:()=>({mutateAsync:state.activate,isPending:false}),useReleaseOwnerScope:()=>({ready:true,actor:"fixture",key:"fixture",isCurrent:()=>true})}));
const drop={id:"draft-fixture",owner_id:"fixture",title:"Fixture draft",status:"draft" as const,objective_type:"content_launch" as const};
beforeEach(()=>{state.attach.mockReset().mockResolvedValue({});state.activate.mockReset().mockResolvedValue({})});
afterEach(cleanup);
it("draft recovery asks for a real link and explicit consent before same-record publication",async()=>{
 render(withI18n(<ReleaseDraftRecovery drop={drop}/>));
 fireEvent.click(screen.getByRole("button",{name:"Finish draft"}));
 const publish=screen.getByRole("button",{name:"Publish release"});expect(publish).toBeDisabled();
 fireEvent.change(screen.getByLabelText("Original content link"),{target:{value:"https://example.invalid/song"}});
 expect(publish).toBeDisabled();
 fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(publish);
 await waitFor(()=>expect(state.activate).toHaveBeenCalledWith({campaignId:drop.id,status:"active",rightsConfirmed:true}));
 expect(state.attach).toHaveBeenCalledWith({campaignId:drop.id,body:{title:drop.title,asset_type:"link",target_url:"https://example.invalid/song"}});
});
it("existing active source resumes without attaching duplicate; server failure leaves honest recovery state",async()=>{
 state.activate.mockRejectedValueOnce(new Error());
 render(withI18n(<ReleaseDraftRecovery drop={{...drop,content_distribution_assets:[{id:"a",campaign_id:drop.id,title:"Fixture",status:"active",asset_type:"link",target_url:"https://example.invalid/song"}]}}/>));
 fireEvent.click(screen.getByRole("button",{name:"Finish draft"}));fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByRole("button",{name:"Publish release"}));
 expect(await screen.findByRole("alert")).toHaveTextContent("This draft is still saved.");
 expect(state.attach).not.toHaveBeenCalled();
});
