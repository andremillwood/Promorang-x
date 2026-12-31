import React from "react";
import { render,screen,fireEvent,cleanup } from "@testing-library/react";
import {MemoryRouter,useLocation} from "react-router-dom";
import {I18nProvider} from "@/i18n/I18nContext";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import ExploreContent from "./ExploreContent";
const id="00000000-0000-4000-8000-000000000001";
const state=vi.hoisted(()=>({query:vi.fn(),error:false,loading:false,empty:false,retry:vi.fn()}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/hooks/usePublicContentDirectory",()=>({usePublicContentDirectory:(options:any)=>{state.query(options);return {data:state.empty?[]:[{id:"00000000-0000-4000-8000-000000000001",title:"Public synthetic story",posted_at:"2020-01-01T00:00:00Z",description:"Genuine source fixture",media_url:"https://cdn.promorang.com/demo.mp4",platform:"Instagram"},{id:"00000000-0000-4000-8000-000000000002",title:"Other public story",posted_at:"2020-01-01T00:00:00Z"}],isError:state.error,isLoading:state.loading,refetch:state.retry}}}));
function Location(){return <output data-testid="route">{useLocation().pathname+useLocation().search}</output>}
function view(path:string){return render(<I18nProvider><MemoryRouter initialEntries={[path]}><ExploreContent/><Location/></MemoryRouter></I18nProvider>)}
beforeEach(()=>{state.error=false;state.loading=false;state.empty=false;state.query.mockClear();state.retry.mockClear()});
afterEach(()=>cleanup());
it("opens exact ID in real existing route, no legacy preview or Piece link, and browse back",()=>{
  const {container}=view(`/discover/content?content=${id}`);
  expect(state.query).toHaveBeenCalledWith({contentId:id,enabled:true});
  expect(screen.getByRole("heading",{name:"Public synthetic story",level:1})).toBeTruthy();
  expect(screen.queryByText("Other public story")).toBeNull();
  expect(screen.getByText("Preview unavailable")).toBeTruthy();
  expect(screen.getByText("No complimentary allocation is verified for this Content.")).toBeTruthy();
  expect(container.querySelector("img,video,a[href*='/pieces']")).toBeNull();
  fireEvent.click(screen.getByRole("link",{name:"Browse all content"}));
  expect(screen.getByTestId("route")).toHaveTextContent("/discover/content");
  expect(screen.getByText("Other public story")).toBeTruthy();
  expect(screen.queryByText("No complimentary allocation is verified for this Content.")).toBeNull();
});
it("invalid or duplicate content ID disables directory read, never silently shows other rows",()=>{
  view("/discover/content?content=bad&content=second");
  expect(state.query).toHaveBeenCalledWith({contentId:undefined,enabled:false});
  expect(screen.getByText("This public content is not available.")).toBeTruthy();
  expect(screen.queryByText("Public synthetic story")).toBeNull();
  expect(screen.queryByText("No complimentary allocation is verified for this Content.")).toBeNull();
});
it("distinguishes unavailable, loading and read error with retry; withholds stale rows",()=>{
  state.empty=true;view(`/discover/content?content=${id}`);
  expect(screen.getByText("This public content is not available.")).toBeTruthy();
  cleanup();state.empty=false;state.error=true;view(`/discover/content?content=${id}`);
  expect(screen.getByText("Public content could not be loaded.")).toBeTruthy();
  expect(screen.queryByText("Public synthetic story")).toBeNull();
  fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(state.retry).toHaveBeenCalled();
  cleanup();state.error=false;state.loading=true;view(`/discover/content?content=${id}`);
  expect(screen.getByRole("status",{name:/Loading/})).toBeTruthy();
  expect(screen.queryByText("This public content is not available.")).toBeNull();
});

it("restores a filtered directory and clears only the search parameter", () => {
  view("/discover/content?from=home&q=absent");
  expect(screen.queryByText("Other public story")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(screen.getByTestId("route")).toHaveTextContent("/discover/content?from=home");
  expect(screen.getByText("Other public story")).toBeTruthy();
});

it("combines platform and text, then clears both without losing the source", () => {
  view("/discover/content?from=home&platform=Instagram&q=other");
  expect(screen.queryByText("Other public story")).toBeNull();
  expect(screen.queryByText("Public synthetic story")).toBeNull();
  fireEvent.click(screen.getByRole("button", {name:"Clear filters"}));
  expect(screen.getByTestId("route")).toHaveTextContent("/discover/content?from=home");
  expect(screen.getByText("Other public story")).toBeVisible();
  expect(screen.getByText("Public synthetic story")).toBeVisible();
});
