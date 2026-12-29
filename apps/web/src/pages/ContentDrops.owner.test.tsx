import React from "react";
import {act,cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {MemoryRouter} from "react-router-dom";
import {QueryClient,QueryClientProvider} from "@tanstack/react-query";
import {withI18n} from "@/test/withI18n";
import ContentDrops from "./ContentDrops";
const fixture=vi.hoisted(()=>({actor:"fixture-owner",managed:false,roles:["creator"] as string[],fetch:vi.fn(),getSession:vi.fn(),toast:vi.fn(),ownRows:[] as any[]}));
const session=()=>({user:{id:fixture.actor,email_confirmed_at:"2026-12-29"},access_token:"fixture-token-"+fixture.actor});
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:session().user,session:session(),activeRole:"creator",roles:fixture.roles,loading:false,activeOrgId:fixture.managed?"managed":"own",agencyClients:fixture.managed?[{id:"managed"}]:[],organizations:[{id:"own"}]})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:fixture.getSession}}}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:fixture.toast})}));
vi.mock("@/components/people/StakeholderLoop",()=>({StakeholderHowLead:()=>null}));
vi.mock("@/hooks/useFindOrAskOriginOutcome",()=>({useFindOrAskOriginOutcome:()=>{throw Error("Release-only ambiguous Ask attachment must not mount")}}));
beforeEach(()=>{
 fixture.actor="fixture-owner";fixture.managed=false;fixture.roles=["creator"];fixture.ownRows=[];fixture.toast.mockReset();fixture.fetch.mockReset();fixture.getSession.mockReset();
 fixture.getSession.mockImplementation(async()=>({data:{session:session()},error:null}));
 fixture.fetch.mockImplementation(async(url:string,options:any)=>{
  const data=options.method==="GET"?(url.includes("/me/campaigns")?fixture.ownRows:[]):{id:"same-release",status:options.method==="PATCH"?"active":"draft",owner_id:fixture.actor};
  return {ok:true,json:async()=>({success:true,data})};
 });
 vi.stubGlobal("fetch",fixture.fetch);
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
function mount(url:string){
 const client=new QueryClient({defaultOptions:{queries:{retry:false},mutations:{retry:false}}});
 const tree=()=>withI18n(<QueryClientProvider client={client}><MemoryRouter initialEntries={[url]}><ContentDrops/></MemoryRouter></QueryClientProvider>);
 const mounted=render(tree());return {...mounted,rerenderScope:()=>mounted.rerender(tree())};
}
const input=(id:string,value:string)=>fireEvent.change(document.getElementById(id)!,{target:{value}});
it("explicit personal publication holds ambiguous Ask link and only writes draft, asset, activation",async()=>{
 mount("/content-drops?tab=create&origin_discovery=unverified&origin_action=request");
 expect(screen.getByText(/linking it to the original request is not available yet/)).toBeVisible();
 expect(screen.getByText("Personal publisher")).toBeVisible();
 input("drop-title","Fixture release");input("external-url","https://example.invalid/song");input("drop-description","Fixture description");
 fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByRole("button",{name:"Publish release"}));
 await waitFor(()=>expect(fixture.fetch.mock.calls.filter(([,opts])=>opts.method==="PATCH")).toHaveLength(1));
 const writes=fixture.fetch.mock.calls.filter(([,opts])=>opts.method!=="GET");
 expect(writes.map(([path,opts])=>[path.split("content-distribution")[1],opts.method])).toEqual([["/campaigns","POST"],["/campaigns/same-release/assets","POST"],["/campaigns/same-release/status","PATCH"]]);
 expect(JSON.parse(writes[2][1].body)).toEqual({status:"active",rights_confirmed:true});
 expect(fixture.toast.mock.calls.some(([notice])=>notice.title==="Request connection unavailable")).toBe(true);
});
it("managed switch synchronously hides personal draft and records; public read survives",async()=>{
 const view=mount("/content-drops?tab=create");
 input("drop-title","private draft fixture");await waitFor(()=>expect(fixture.fetch.mock.calls.some(([url])=>String(url).includes("/me/campaigns"))).toBe(true));fixture.fetch.mockClear();
 act(()=>{fixture.managed=true;view.rerenderScope()});
 expect(screen.queryByDisplayValue("private draft fixture")).toBeNull();
 expect(screen.getByText(/Personal releases are unavailable in this client workspace/)).toBeVisible();
 expect(screen.queryByRole("button",{name:"Publish release"})).toBeNull();
 expect(fixture.fetch.mock.calls.every(([url])=>!String(url).includes("/me/campaigns"))).toBe(true);
});
it("personal owner retains unpublish after publishing role removed",async()=>{
 fixture.roles=[];fixture.ownRows=[{id:"existing-release",owner_id:fixture.actor,title:"Fixture live release",objective_type:"content_launch",status:"active",content_distribution_assets:[]}];
 mount("/content-drops?tab=mine");
 const pause=await screen.findByRole("button",{name:"Unpublish"});fireEvent.click(pause);
 await waitFor(()=>expect(fixture.fetch.mock.calls.some(([url,options])=>String(url).endsWith("/existing-release/status")&&JSON.parse(options.body).status==="paused")).toBe(true));
 expect(screen.queryByRole("tab",{name:"Publish Drop"})).toBeNull();
});
