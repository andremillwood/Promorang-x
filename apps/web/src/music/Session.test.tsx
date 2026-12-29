import React from "react";
import { cleanup,render,screen,fireEvent,waitFor } from "@testing-library/react";
import { afterEach,beforeEach,it,expect,vi } from "vitest";
import { MemoryRouter,useNavigate } from "react-router-dom";
import { MusicSession,usePlayer } from "./Session";
const state=vi.hoisted(()=>({actor:"a",loading:false,songs:[] as any[],err:false}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({session:{user:{id:state.actor}},user:{id:state.actor},loading:state.loading})}));
vi.mock("./library",()=>({useMusicLibrary:()=>({query:{data:state.err?undefined:{songs:state.songs}}})}));
vi.mock("./Player",()=>({default:({songs,index}:any)=><div data-testid="synthetic-player">{songs[index]?.title}</div>}));
const song={id:"fixture",title:"Synthetic song",publisher:"a",url:"https://example.invalid/song",artist:null,genre:null,cover:null,moment:null,votes:0,voted:false,following:false};
function Controls(){const {start}=usePlayer(),nav=useNavigate();return <><button onClick={()=>start([song],song.id)}>Start</button><button onClick={()=>nav("/for-you")}>For You</button><button onClick={()=>nav("/wallet")}>Wallet</button></>}
function App(){return <MemoryRouter initialEntries={["/music"]}><MusicSession><Controls/></MusicSession></MemoryRouter>}
beforeEach(()=>{state.actor="a";state.loading=false;state.songs=[song];state.err=false});
afterEach(cleanup);
it("keeps verified queue across For You; clears before private wallet",async()=>{
 render(<App/>);fireEvent.click(screen.getByText("Start"));await screen.findByTestId("synthetic-player");
 fireEvent.click(screen.getByText("For You"));expect(screen.getByTestId("synthetic-player")).toHaveTextContent("Synthetic song");
 fireEvent.click(screen.getByText("Wallet"));await waitFor(()=>expect(screen.queryByTestId("synthetic-player")).toBeNull());
});
it("hides prior queue immediately on identity change or unavailable source",async()=>{
 const {rerender}=render(<App/>);fireEvent.click(screen.getByText("Start"));await screen.findByTestId("synthetic-player");
 state.err=true;rerender(<App/>);expect(screen.queryByTestId("synthetic-player")).toBeNull();
 state.err=false;state.actor="b";rerender(<App/>);expect(screen.queryByTestId("synthetic-player")).toBeNull();
});
it("withdrawn or blocked song is removed on library refresh",async()=>{
 const {rerender}=render(<App/>);fireEvent.click(screen.getByText("Start"));await screen.findByTestId("synthetic-player");
 state.songs=[];rerender(<App/>);await waitFor(()=>expect(screen.queryByTestId("synthetic-player")).toBeNull());
});
