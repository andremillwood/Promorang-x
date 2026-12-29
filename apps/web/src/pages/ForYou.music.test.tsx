import {render,screen,cleanup,fireEvent} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import {afterEach,beforeEach,it,expect,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import ForYou from "./ForYou";
const state=vi.hoisted(()=>({feedError:false,musicError:false,feedLoading:false,musicLoading:false,musicRefetch:vi.fn(),feedRefetch:vi.fn(),calls:[] as boolean[]}));
const songId="00000000-0000-4000-8000-000000000003",publisher="00000000-0000-4000-8000-000000000001";
const song={id:songId,publisher,title:"Synthetic song",artist:"Fixture publisher",genre:null,url:"https://example.invalid/song",cover:null,moment:null,votes:0,voted:false,following:true};
const product={id:"product",object_type:"product",entity_id:"product",title:"Fixture offer",primary_cta:{action:"view",label:"Open",href:"/shop/product"},reason_labels:[],context:{},raw:{currency:"JMD",price:5}};
vi.mock("@/hooks/useFeed",()=>({useForYouFeed:()=>({data:state.feedError?undefined:{feed:[product],meta:{partial_sources:[]}},isError:state.feedError,isLoading:state.feedLoading,isFetching:false,refetch:state.feedRefetch})}));
vi.mock("@/music/library",()=>({useMusicLibrary:(enabled:boolean)=>{state.calls.push(enabled);return {query:{data:enabled&&!state.musicError?{songs:[song]}:undefined,isError:state.musicError,isLoading:state.musicLoading,isFetching:false,refetch:state.musicRefetch}}}}));
vi.mock("@/components/feed/HomeFeedToggle",()=>({HomeFeedToggle:()=>null}));
vi.mock("@/components/discovery/DiscoveriesFeedSection",()=>({DiscoveriesFeedSection:()=>null}));
vi.mock("@/lib/discovery-path",()=>({readStoredDiscoverQuery:()=>null}));
beforeEach(()=>{state.feedError=false;state.musicError=false;state.feedLoading=false;state.musicLoading=false;state.calls=[];vi.clearAllMocks()});
afterEach(cleanup);
function view(){return render(withI18n(<MemoryRouter><ForYou/></MemoryRouter>))}
it("default feed includes exact song detail and ordinary inventory; geographic/time lenses exclude music",()=>{
 view();expect(screen.getByRole("link",{name:/Synthetic song/})).toHaveAttribute("href","/music?song="+songId);
 expect(screen.getByRole("link",{name:/Fixture offer/})).toBeVisible();
 fireEvent.click(screen.getByRole("button",{name:/nearby|saved area/i}));
 expect(screen.queryByRole("link",{name:/Synthetic song/})).toBeNull();expect(state.calls.at(-1)).toBe(false);
});
it("music error retains actual inventory and provides its own retry",()=>{
 state.musicError=true;view();
 expect(screen.getByRole("link",{name:/Fixture offer/})).toBeVisible();
 expect(screen.getByText(/Could not load music/)).toBeVisible();
 fireEvent.click(screen.getByRole("button",{name:"Retry"}));expect(state.musicRefetch).toHaveBeenCalledOnce();
});
it("inventory failure still shows canonical music without claiming inventory succeeded",()=>{
 state.feedError=true;view();
 expect(screen.getByRole("alert")).toBeVisible();
 expect(screen.getByRole("link",{name:/Synthetic song/})).toBeVisible();
 expect(screen.queryByRole("link",{name:/Fixture offer/})).toBeNull();
});
