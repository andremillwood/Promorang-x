import {render,screen,cleanup,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {afterEach,beforeEach,it,expect,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import {MusicReleaseShelf} from "./MusicReleaseRow";
const state=vi.hoisted(()=>({songs:[] as any[],err:false,retry:vi.fn()}));
vi.mock("./library",()=>({useMusicLibrary:()=>({query:{data:state.err?undefined:{songs:state.songs},isError:state.err,refetch:state.retry}})}));
const id=(n:number)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const song=(n:number,pub:string,title:string)=>({id:id(n),publisher:pub,title,artist:null,genre:null,url:"https://example.invalid/song",cover:null,moment:null,votes:0,voted:false,following:false});
beforeEach(()=>{state.songs=[song(3,id(1),"Public fixture"),song(4,id(2),"Other fixture")];state.err=false;state.retry.mockClear()});
afterEach(cleanup);
function view(publisher?:string){return render(withI18n(<MemoryRouter><MusicReleaseShelf publisher={publisher}/></MemoryRouter>))}
it("profile scope only displays this publisher and exact public music route",()=>{
 view(id(1));expect(screen.getByRole("link",{name:/Public fixture/})).toHaveAttribute("href","/music?song="+id(3));
 expect(screen.queryByRole("link",{name:/Other fixture/})).toBeNull();
 expect(screen.getByRole("link",{name:/Artist releases/})).toHaveAttribute("href","/music?artist="+id(1)+"&artistKind=owned");
});
it("Discover exposes actual public music without empty visual noise",()=>{
 view();expect(screen.getByRole("link",{name:/Public fixture/})).toBeVisible();expect(screen.getByRole("link",{name:/Other fixture/})).toBeVisible();
 cleanup();state.songs=[];view();expect(screen.queryByRole("region",{name:"Music"})).toBeNull();
});
it("source error is not a zero inventory claim",()=>{
 state.err=true;view(id(1));expect(screen.getByRole("status")).toHaveTextContent("Could not load music");
 fireEvent.click(screen.getByRole("button",{name:"Retry"}));expect(state.retry).toHaveBeenCalledOnce();
});
