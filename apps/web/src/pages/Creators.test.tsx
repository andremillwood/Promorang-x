import { afterEach,beforeEach,expect,it,vi } from "vitest";
import { cleanup,fireEvent,render,screen } from "@testing-library/react";
import { MemoryRouter,Route,Routes } from "react-router-dom";
import { withI18n } from "@/test/withI18n";
import Creators from "./Creators";
import CreatorDetail from "./CreatorDetail";
const state=vi.hoisted(()=>({creators:[] as any[],work:[] as any[],error:false,workError:false,loading:false}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@tanstack/react-query",()=>({useQuery:({queryKey,enabled=true}:any)=>({data:enabled?(queryKey[0]==="public-creator-showcase-content"?state.work:state.creators):undefined,isLoading:state.loading,isError:state.error,refetch:vi.fn()})}));
vi.mock("@/hooks/usePublicContentDirectory",()=>({usePublicContentDirectory:()=>({data:state.work,isLoading:false,isError:state.workError,refetch:vi.fn()})}));
const id="00000000-0000-4000-8000-000000000001";
const sample={handle:"sample-art",display_name:"Sample Artist",avatar_url:null,headline:"Visual artist",bio:"Public portfolio",content_ids:[id]};
const work={id,title:"Published fixture",posted_at:"2020-01-01T00:00:00Z",platform:"Promorang",media_url:null};
beforeEach(()=>{state.creators=[];state.work=[];state.error=false;state.workError=false;state.loading=false;});
afterEach(cleanup);
function mount(path="/creators"){render(withI18n(<MemoryRouter initialEntries={[path]}><Routes><Route path="/creators" element={<Creators/>}/><Route path="/creators/:handle" element={<CreatorDetail/>}/></Routes></MemoryRouter>));}
it("shows actual public content even when no creator has opted in",()=>{
 state.work=[work];mount();expect(screen.getByText("No public creator profiles yet.")).toBeInTheDocument();expect(screen.getByText("Published fixture")).toBeInTheDocument();
 expect(screen.getByRole("link",{name:/For creators/})).toHaveAttribute("href","/for-creators");expect(screen.queryByText(/earnings|cycle weight/i)).toBeNull();
});
it("shows profiles from its public projection with working search and source detail link",()=>{
 state.creators=[sample,{...sample,handle:"music-maker",display_name:"Music Maker"}];mount();
 expect(screen.getByRole("link",{name:/Sample Artist/})).toHaveAttribute("href","/creators/sample-art");
 fireEvent.change(screen.getByRole("textbox",{name:"Search public creators"}),{target:{value:"visual artist"}});expect(screen.getByText("Sample Artist")).toBeInTheDocument();
 fireEvent.change(screen.getByRole("textbox",{name:"Search public creators"}),{target:{value:"unmatched"}});expect(screen.getByText("No matching public profiles.")).toBeInTheDocument();expect(screen.queryByText("Sample Artist")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Clear search"}));expect(screen.getByText("Sample Artist")).toBeInTheDocument();
});
it("distinguishes an unavailable creator directory from no published profiles",()=>{
 state.error=true;state.work=[work];mount();expect(screen.getByText("Creator profiles are temporarily unavailable.")).toBeInTheDocument();
 expect(screen.queryByText("No public creator profiles yet.")).toBeNull();expect(screen.getByText("Published fixture")).toBeInTheDocument();
});
it("renders a public profile and only its authorized public work",()=>{
 state.creators=[sample];state.work=[work];mount("/creators/sample-art");expect(screen.getByRole("heading",{name:"Sample Artist"})).toBeInTheDocument();expect(screen.getByRole("link",{name:/Published fixture/})).toHaveAttribute("href",`/discover/content?content=${id}`);expect(screen.queryByText(/followers|earnings/i)).toBeNull();
});
it("does not degrade an invalid profile link into public directory or show private information",()=>{
 state.creators=[sample];mount("/creators/invalid%40handle");expect(screen.getByRole("heading",{name:"This public profile is not available."})).toBeInTheDocument();expect(screen.queryByText("Sample Artist")).toBeNull();
});
