import {fireEvent,render,screen,cleanup} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {afterEach,it,expect,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import Music from "./Music";
const fixture=vi.hoisted(()=>({songs:[] as any[]}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({session:null,roles:[]})}));
vi.mock("./library",()=>({useMusicLibrary:()=>({actor:null,ready:true,query:{data:{week:"2030-01-01",songs:fixture.songs,lists:[]}}}),recordMusicAction:vi.fn()}));
vi.mock("./Session",()=>({usePlayer:()=>({current:"",start:vi.fn()})}));
vi.mock("./MusicEmail",()=>({MusicEmail:()=>null}));
const id="00000000-0000-4000-8000-000000000003";
const song={id,publisher:"00000000-0000-4000-8000-000000000001",title:"Fixture song",artist:"Fixture artist",genre:null,url:"https://example.invalid/song",cover:null,moment:null,votes:0,voted:false,following:false};
afterEach(cleanup);
function mount(url:string){fixture.songs=[song];render(withI18n(<MemoryRouter initialEntries={[url]}><Music/></MemoryRouter>))}
it("small library shows one song row, not a duplicate shelf or zero-vote badge",()=>{
 mount("/music");expect(screen.getAllByText("Fixture song",{exact:true})).toHaveLength(1);expect(screen.queryByText("0 votes")).toBeNull();
});
it("song detail avoids repeated title and retains real original release route",()=>{
 mount("/music?song="+id);expect(screen.getAllByText("Fixture song",{exact:true})).toHaveLength(1);
 fireEvent.click(screen.getByRole("button",{name:/Actions.*Fixture song/i}));
 expect(screen.getByRole("link",{name:/Release/})).toHaveAttribute("href","/content-drops/"+id);
});
it("curated artist needs no matching credit query and never links unconsented manager or owned release",()=>{
 fixture.songs=[{...song,curated:true,claimable:false,manager:null}];
 render(withI18n(<MemoryRouter initialEntries={["/music?artist="+song.publisher+"&artistKind=curated"]}><Music/></MemoryRouter>));
 expect(screen.getByText("Fixture song")).toBeVisible();
 expect(screen.getAllByText(/Curated by PROMORANG/).length).toBeGreaterThan(0);
 expect(screen.queryByRole("link",{name:/Verified representative/})).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:/Actions.*Fixture song/i}));
 expect(screen.queryByRole("link",{name:/Release/})).toBeNull();
 expect(screen.queryByText(/Unclaimed artist page/)).toBeNull();
});

it("restores search from the music URL and clears it without leaving the active tab", () => {
  mount("/music?tab=latest&q=Missing");
  const search = screen.getByRole("searchbox");
  expect(search).toHaveValue("Missing");
  expect(screen.queryByText("Fixture song")).toBeNull();
  fireEvent.change(search, {target:{value:""}});
  expect(screen.getByText("Fixture song")).toBeVisible();
});

it("restores the library query after inspecting an artist", () => {
  mount("/music?tab=latest&q=song");
  fireEvent.click(screen.getByRole("button", {name:"Fixture artist"}));
  expect(screen.queryByRole("searchbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", {name:/All music/}));
  expect(screen.getByRole("searchbox")).toHaveValue("song");
  expect(screen.getByText("Fixture song")).toBeVisible();
});
