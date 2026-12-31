import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { withI18n } from "@/test/withI18n";
import UserProfile from "./UserProfile";

const fixture = vi.hoisted(() => ({
  auth: {user: {id:"own",user_metadata:{full_name:"Sample Person"}} as any},
  calls: [] as Array<{table:string;filters:Record<string,string>;select:string}>,
  profileError:false, tabError:false, statsError:false,
}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>fixture.auth}));
vi.mock("@/music/library",()=>({useMusicLibrary:()=>({query:{data:{songs:[]},isError:false}})}));
vi.mock("@/lib/account-profile",()=>({fetchProfileRow:async (_:unknown, id:string)=>fixture.profileError?{error:new Error("fail")}:{data:{user_id:id,full_name:id==="own"?"Sample Person":"Other Person",location:"Kingston",bio:"Music and culture"},error:null}}));
vi.mock("@/components/pioneer/VerifiedPioneerBadge",()=>({default:()=>null}));
vi.mock("@/components/FollowButton",()=>({FollowButton:()=> <button>Follow</button>}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:(table:string)=>{
    const row={table,filters:{} as Record<string,string>,select:""}; const q:any={
    select:(columns:string)=>{row.select=columns;return q;},eq:(k:string,v:string)=>{row.filters[k]=v;return q;},limit:()=>q,in:()=>q,order:()=>q,
    then:(resolve:any)=>{fixture.calls.push(row);
      const error=fixture.tabError && row.select==="*" && table==="view_public_moment_directory" || fixture.statsError && row.select==="id" ? new Error("fail"):null;
      const moment={id:"moment-fixture",title:"Hosted fixture",image_url:"/fixture.svg",starts_at:"2025-01-01T20:00:00Z",timezone:"America/Jamaica",location:"Sample venue"};
      const data=table==="view_public_moment_directory"?[moment]:table==="moment_participants"&&row.select.includes("moments(")?[{moments:{...moment,id:"private-attended",title:"Private attendance fixture"}}]:table==="saved_moments"?[{moment_id:"private-saved"}]:table==="moments"?[{...moment,id:"private-saved",title:"Private saved fixture"}]:[];
      return Promise.resolve({data,error,count:table==="view_public_moment_directory"?1:0}).then(resolve);
    }};return q;
}}}));
beforeEach(()=>{fixture.calls=[];fixture.profileError=false;fixture.tabError=false;fixture.statsError=false;fixture.auth.user={id:"own",user_metadata:{full_name:"Sample Person"}};});
afterEach(cleanup);
function mount(path:string){render(withI18n(<MemoryRouter initialEntries={[path]}><Routes><Route path="/profile/:userId" element={<UserProfile/>}/><Route path="/profile" element={<UserProfile/>}/></Routes></MemoryRouter>));}
it("renders the owner identity with compact truthful stats, artwork and direct private tools",async()=>{
 mount("/profile"); expect(await screen.findByRole("heading",{name:"Sample Person"})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Edit profile"})).toHaveAttribute("href","/dashboard/settings");
 expect(screen.getByRole("link",{name:"My Vault"})).toHaveAttribute("href","/vault");
 expect(screen.getByRole("region",{name:"My community"})).toBeInTheDocument();
 expect(screen.getByRole("link",{name:"Crew"})).toHaveAttribute("href","/crews");
 expect(await screen.findByText("Hosted fixture")).toBeInTheDocument();
 expect(screen.queryByText("Coming up")).not.toBeInTheDocument();expect(screen.queryByText("View Recap & Proof")).not.toBeInTheDocument();
});
it("keeps attendance and saved activity private to the owner",async()=>{
 mount("/profile/other?tab=saved");
 expect(await screen.findByRole("heading",{name:"Other Person"})).toBeInTheDocument();
 expect(screen.queryByRole("button",{name:"Saved"})).not.toBeInTheDocument();
 expect(screen.queryByRole("link",{name:"My Vault"})).not.toBeInTheDocument();
 expect(screen.queryByRole("region",{name:"My community"})).not.toBeInTheDocument();
 expect(fixture.calls.some(c=>c.table==="user_follows"||c.table==="scene_memberships"||c.table==="world_crew_members")).toBe(false);
 expect(screen.queryByDisplayValue("Private saved fixture")).not.toBeInTheDocument();
 expect(fixture.calls.some(c=>c.table==="saved_moments"||c.table==="moment_participants")).toBe(false);
});
it("opens the owner saved tab from a URL and changes to attended on tap",async()=>{
 mount("/profile?tab=saved");
 expect(await screen.findByText("Private saved fixture")).toBeInTheDocument();
 fireEvent.click(screen.getByRole("button",{name:"Attended"}));
 expect(await screen.findByText("Private attendance fixture")).toBeInTheDocument();
 expect(screen.queryByText("Private saved fixture")).not.toBeInTheDocument();
});
it("shares a canonical public profile URL instead of /profile/me",async()=>{
 mount("/profile/me?tab=attended");
 await screen.findByRole("heading",{name:"Sample Person"});
 Object.defineProperty(navigator,"share",{value:undefined,configurable:true});
 Object.defineProperty(navigator,"clipboard",{value:{writeText:vi.fn().mockResolvedValue(undefined)},configurable:true});
  fireEvent.click(await screen.findByRole("button",{name:"The Link"}));
 fireEvent.click(screen.getByRole("button",{name:"Share"}));
 expect(await screen.findByText("Profile link copied.")).toBeInTheDocument();
 expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expect.stringMatching(/\/profile\/own$/));
});
it("distinguishes errors from empty activity",async()=>{
 fixture.tabError=true;fixture.statsError=true;mount("/profile");
 expect(await screen.findByText("Could not load this activity.")).toBeInTheDocument();
 expect(screen.getByText("Profile counts unavailable.")).toBeInTheDocument();
 expect(screen.queryByText("No public Moments yet.")).not.toBeInTheDocument();
});
it("allows profile retry without rendering a fictional identity",async()=>{
 fixture.profileError=true;mount("/profile/other");
 expect(await screen.findByRole("heading",{name:"Profile unavailable"})).toBeInTheDocument();
 fixture.profileError=false;fireEvent.click(screen.getByRole("button",{name:"Try again"}));
 expect(await screen.findByRole("heading",{name:"Other Person"})).toBeInTheDocument();
});
it("handles guest /profile without an indefinite loading state",async()=>{
 fixture.auth.user=null;mount("/profile");
 expect(await screen.findByRole("heading",{name:"User not found"})).toBeInTheDocument();
});

it("copies only the public identifier even on a private saved tab", async () => {
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {value:{writeText}, configurable:true});
  mount("/profile?tab=saved&code=PRIVATE");
  fireEvent.click(await screen.findByRole("button",{name:"The Link"}));
  const url = await screen.findByLabelText("Your public profile");
  expect(url).toHaveValue(window.location.origin + "/profile/own");
  fireEvent.click(screen.getByRole("button", {name:"Copy profile link"}));
  expect(await screen.findByText("Profile link copied.")).toBeVisible();
  expect(writeText).toHaveBeenCalledWith(window.location.origin + "/profile/own");
  fireEvent.keyDown(document,{key:"Escape"});
  expect(await screen.findByRole("link",{name:"Your collections"})).toHaveAttribute("href","/saved");
});

it("keeps owner tools off a visitor's view", async () => {
  mount("/profile/other?tab=saved");
  await screen.findByRole("heading",{name:"Other Person"});
  expect(screen.queryByRole("button",{name:"The Link"})).toBeNull();
  expect(screen.queryByLabelText("Your public profile")).toBeNull();
  expect(screen.queryByRole("link",{name:"Your collections"})).toBeNull();
});

it("retains a selectable public URL when clipboard access fails", async () => {
  Object.defineProperty(navigator, "clipboard", {value:undefined, configurable:true});
  mount("/profile?tab=attended");
  fireEvent.click(await screen.findByRole("button",{name:"The Link"}));
  fireEvent.click(await screen.findByRole("button", {name:"Copy profile link"}));
  expect(await screen.findByText(/Select the link/)).toBeVisible();
  expect(screen.getByLabelText("Your public profile")).toHaveValue(window.location.origin + "/profile/own");
});
