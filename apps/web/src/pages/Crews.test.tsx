import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { withI18n } from "@/test/withI18n";
import Crews from "./Crews";

const fixture = vi.hoisted(() => ({query:{} as Record<string,unknown>, refetch:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:{id:"own"}})}));
vi.mock("@/hooks/usePeopleExperience",()=>({
  useMyCrew:()=>({...fixture.query,refetch:fixture.refetch}),
  useExperienceActions:()=>({createCrew:{},joinCrew:{},setCrewRole:{}}),
}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
afterEach(cleanup);
function mount(data:unknown, isError=false) {
  fixture.query={data,isError};
  render(withI18n(<MemoryRouter><Crews/></MemoryRouter>));
}
const crew={name:"Review Crew",viewerIsMember:true,canInvite:true,inviteCode:"CRW-PRIVATE"};
it("keeps failed reads separate from a new crew",()=>{
  mount(crew,true);
  fireEvent.click(screen.getByRole("button",{name:/try again/i}));
  expect(fixture.refetch).toHaveBeenCalledOnce();
  expect(screen.queryByText(/CRW-PRIVATE/)).toBeNull();
  expect(screen.queryByRole("textbox")).toBeNull();
});
it("requires an explicit name or invite code",()=>{
  mount(null);
  const create=screen.getByRole("button",{name:"Form Crew"});
  expect(create).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Crew name"),{target:{value:"Crew A"}});
  expect(create).toBeEnabled();
  expect(screen.queryByPlaceholderText("CRW-XXXXXX")).toBeNull();
  const switchTo = (name:string) => fireEvent.keyDown(screen.getByRole("tab",{name}),{key:"Enter"});
  switchTo("Join Crew");
  expect(screen.queryByLabelText("Crew name")).toBeNull();
  expect(screen.getByRole("button",{name:"Join Crew"})).toBeDisabled();
  fireEvent.change(screen.getByPlaceholderText("CRW-XXXXXX"),{target:{value:"abc"}});
  switchTo("Form Crew");
  expect(screen.getByLabelText("Crew name")).toHaveValue("Crew A");
  switchTo("Join Crew");
  expect(screen.getByPlaceholderText("CRW-XXXXXX")).toHaveValue("ABC");
});
it.each([{canInvite:false},{viewerIsMember:false}])("hides restricted invite codes %o",change=>{
  mount({...crew,...change});
  expect(screen.queryByText(/CRW-PRIVATE/)).toBeNull();
});
it("offers manual copy for an eligible member without clipboard access", async ()=>{
  Object.defineProperty(navigator,"clipboard",{value:undefined,configurable:true});
  mount(crew);
  fireEvent.click(screen.getByRole("button",{name:/CRW-PRIVATE/}));
  expect(await screen.findByDisplayValue("CRW-PRIVATE")).toBeVisible();
});

it("shows only the selected crew task and available destinations", () => {
  mount({
    ...crew,
    members: [{userId:"other", name:"Review Member"}],
    places: [{name:"Review Place",area:"Kingston",role:"Host"}],
    run: {title:"Review Run", objectives:[{id:"one",title:"Review Objective",proof:"Arrival"}]},
  });
  expect(screen.getAllByRole("tab")).toHaveLength(4);
  expect(screen.getByText("Review Member")).toBeVisible();
  for (const [name, expected] of [["Run","Review Objective"],["Places","Review Place"]]) {
    fireEvent.keyDown(screen.getByRole("tab",{name}), {key:"Enter"});
    expect(screen.getByText(expected)).toBeVisible();
    expect(screen.getAllByRole("tabpanel")).toHaveLength(1);
    expect(screen.queryByText("Review Member")).toBeNull();
  }
});
