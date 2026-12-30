import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,expect,it,vi} from "vitest";
import {MemoryRouter} from "react-router-dom";
import {withI18n} from "@/test/withI18n";
const {hook,refresh}=vi.hoisted(()=>({hook:vi.fn(),refresh:vi.fn()}));
vi.mock("@/hooks/useFeed",()=>({useForYouFeed:hook}));
vi.mock("@/music/library",()=>({useMusicLibrary:()=>({query:{data:{songs:[]}}})}));
vi.mock("@/components/feed/FeedStream",()=>({FeedStream:({items}:any)=><div data-testid="feed-stream">{items.map((x:any)=><article key={x.id}>{x.title}</article>)}</div>}));
vi.mock("@/components/feed/HomeFeedToggle",()=>({HomeFeedToggle:()=>null}));
vi.mock("@/components/discovery/DiscoveriesFeedSection",()=>({DiscoveriesFeedSection:()=> <section data-testid="discoveries"/>}));
vi.mock("@/lib/discovery-path",()=>({readStoredDiscoverQuery:()=>null}));
import ForYou from "./ForYou";
const mount=()=>render(withI18n(<MemoryRouter><ForYou/></MemoryRouter>));
afterEach(()=>{cleanup();hook.mockReset();refresh.mockReset()});
it("error shows retry, not an apparently empty feed",()=>{
 hook.mockReturnValue({isError:true,data:undefined,refetch:refresh});mount();
 expect(screen.getByRole("alert")).toHaveTextContent("Your feed could not load.");
 expect(screen.queryByTestId("feed-stream")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(refresh).toHaveBeenCalled();
});
it("partial feed still shows checked listings before secondary discovery",()=>{
 hook.mockReturnValue({data:{feed:[{id:"m",title:"Real Moment fixture"}],meta:{partial_sources:["content"],held_sources:["offers"]}},refetch:refresh});mount();
 expect(screen.getByRole("status")).toHaveTextContent("Some listings could not load.");
 expect(screen.getByText("Real Moment fixture")).toBeVisible();
 expect(screen.queryByText("Staff QR Scanner")).toBeNull();
 expect(screen.getByTestId("feed-stream").compareDocumentPosition(screen.getByTestId("discoveries")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
