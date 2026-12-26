import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CreateSomething from "./CreateSomething";
const fixture=vi.hoisted(()=>({ user:{id:"fixture"} as {id:string}|null, role:"merchant", locale:"en", ask:vi.fn(), toast:vi.fn() }));
vi.mock("@/hooks/usePeopleExperience",()=>({useExperienceActions:()=>({ask:{mutateAsync:fixture.ask,isPending:false}})}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:fixture.user,activeRole:fixture.role})}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:fixture.toast})}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:fixture.locale,t:(key:string)=>key})}));
vi.mock("@/components/people/ExperienceShell",()=>({ExperienceShell:({title,description,children}:{title:string,description:string,children:React.ReactNode})=><main><h1>{title}</h1><p>{description}</p>{children}</main>}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:vi.fn()}));
afterEach(cleanup);
beforeEach(()=>{vi.clearAllMocks();fixture.user={id:"fixture"};fixture.role="merchant";fixture.locale="en";});
function show(path="/create") { render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/create" element={<CreateSomething/>}/><Route path="/app-preview/create" element={<CreateSomething/>}/></Routes></MemoryRouter>); }
it("enters the existing Create path and opens launch choices without side effects",()=>{
  show();
  fireEvent.click(screen.getByRole("link",{name:/Launch something/}));
  expect(screen.getByRole("heading",{name:"Launch something."})).toBeInTheDocument();
  for(const name of ["Content","Moment","Product","Deal"]) expect(screen.getByRole("link",{name:new RegExp(name)})).toBeInTheDocument();
  expect(fixture.ask).not.toHaveBeenCalled();
});
it.each([["content","/content-drops?tab=create"],["moment","/create/moment?intent=attend"],["product","/dashboard/products/add"],["deal","/offers"]])("opens the canonical %s editor after explicit readiness notice",(type,href)=>{
  show("/create?launch="+type);
  expect(screen.getByRole("heading",{name:"Before you publish"})).toBeInTheDocument();
  expect(screen.getByText("These are requirements, not verified checks. Opening an editor does not save or publish anything.")).toBeInTheDocument();
  expect(screen.getByRole("link",{name:"Continue to editor"})).toHaveAttribute("href",href);
  expect(screen.getByRole("link",{name:"Plan distribution"})).toHaveAttribute("href","/create/campaign");
  expect(fixture.ask).not.toHaveBeenCalled();
});
it("does not infer creator publication or merchant entitlement from role query",()=>{
  fixture.role="participant";show("/create?launch=content&role=admin");
  expect(screen.getByText("This editor is not available in your current workspace.")).toBeInTheDocument();
  expect(screen.queryByRole("link",{name:"Continue to editor"})).not.toBeInTheDocument();
  expect(screen.getByRole("link",{name:"Browse Content Drops"})).toHaveAttribute("href","/content-drops");
  expect(screen.queryByRole("heading",{name:"Before you publish"})).not.toBeInTheDocument();
  expect(screen.queryByRole("link",{name:"Plan distribution"})).not.toBeInTheDocument();
});
it("preview guest sees no editor or planner access",()=>{
  fixture.user=null;show("/app-preview/create?launch=moment");
  expect(screen.getByText("Sign in to continue")).toBeInTheDocument();
  expect(screen.queryByRole("link",{name:"Continue to editor"})).not.toBeInTheDocument();
  expect(screen.queryByRole("link",{name:"Plan distribution"})).not.toBeInTheDocument();
});
it("preserves preview Moment path and context",()=>{
  show("/app-preview/create?launch=moment&role=host");
  expect(screen.getByRole("link",{name:"Continue to editor"})).toHaveAttribute("href","/app-preview/create/moment?intent=attend&role=host");
});
it("preserves a Scene Want and does not assert success for missing record",async()=>{
  fixture.ask.mockResolvedValue(null);show("/create?intent=answer&hub=scene-1&scene_slug=night-walks");
  fireEvent.change(screen.getByRole("textbox"),{target:{value:"More night walks"}});
  fireEvent.click(screen.getByRole("button",{name:"create.askThem"}));
  await waitFor(()=>expect(fixture.toast).toHaveBeenCalledWith(expect.objectContaining({variant:"destructive"})));
  expect(fixture.ask).toHaveBeenCalledWith({question:"More night walks",sceneId:"scene-1",category:"community",kind:"demand"});
  expect(screen.getByRole("textbox")).toHaveValue("More night walks");
  expect(screen.queryByRole("link",{name:"launch.viewWant"})).not.toBeInTheDocument();
});
it.each([["es-419","Lanza algo.","Contenido"],["pt-BR","Lance algo.","Conteúdo"]])("uses localized launch content %s",(locale,title,content)=>{
  fixture.locale=locale;show("/create?launch=choose");
  expect(screen.getByRole("heading",{name:title})).toBeInTheDocument();
  expect(screen.getByRole("link",{name:new RegExp(content)})).toBeInTheDocument();
});
