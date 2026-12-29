import {expect,it} from "vitest";
import {discoverySongs,musicPublisherHref,musicSongHref,projectMusicLibrary,weaveMusic} from "./discovery";
import type {Song} from "./model";
const id=(n:number)=>"00000000-0000-4000-8000-"+String(n).padStart(12,"0");
const song=(n=3,publisher=id(1),following=false):Song=>({id:id(n),publisher,title:"Synthetic song "+n,artist:"Fixture artist",genre:"fixture",url:"https://example.invalid/song",cover:null,moment:null,votes:0,voted:false,following});
const wrap=(songs:unknown[],lists:unknown[]=[])=>({week:"2030-01-01",songs,lists});
it("only known exact music paths; no routing external or held content ids",()=>{
 expect(musicSongHref(id(3))).toBe("/music?song="+id(3));
 expect(musicPublisherHref(id(1))).toBe("/music?artist="+id(1)+"&artistKind=owned");
 expect(musicSongHref("../vault")).toBeNull();
});
it("safe library strips unverified linked Moment and arbitrary metadata, filters expired tracks",()=>{
 const safe=projectMusicLibrary(wrap([{...song(),moment:id(99),budget_amount:1000,cover:"https://example.invalid/cover?token=fixture"}, {...song(4),ends_at:"2000-01-01T00:00:00Z"}],[{id:id(9),title:"Fixture list",mine:true,tracks:[id(3),id(4)]}]));
 expect(safe?.songs).toEqual([{...song(),ends_at:null}]);
 expect(safe?.lists[0].tracks).toEqual([id(3)]);
});
it.each([
 {...song(),url:"https://example.invalid/?secret=fixture"},
 {...song(),url:"javascript:bad"},
 {...song(),publisher:"not-id"},
 {...song(),votes:1.25},
 {...song(),ends_at:"unknown"},
])("malformed source is unavailable, not a forged empty catalogue %#",bad=>expect(projectMusicLibrary(wrap([bad]))).toBeNull());
it("following shown first without claimed location; publisher scope exact",()=>{
 const rows=[song(3),song(4,id(2),true),song(5),song(4,id(2),true)];
 expect(discoverySongs(rows).map(s=>s.id)).toEqual([id(4),id(3),id(5)]);
 expect(discoverySongs(rows,id(1)).map(s=>s.id)).toEqual([id(3),id(5)]);
 expect(discoverySongs(rows,id(2)).map(s=>s.id)).toEqual([id(4)]);
});
it("interleaves canonical songs without altering-ranked inventory order",()=>{
 const out=weaveMusic(["a","b","c","d","e"],[song(3),song(4)]);
 expect(out.map(x=>x.kind==="inventory"?x.value:x.value.id)).toEqual(["a","b",id(3),"c","d",id(4),"e"]);
});

it("retains curated attribution without request proof and never treats editorial ID as user",()=>{
 const editorial={...song(6),curated:true,manager:id(2),claimable:false,request_status:"pending",evidence:"private proof"};
 const safe=projectMusicLibrary(wrap([editorial,song(7,id(2))]))!;
 expect(safe.songs[0]).toMatchObject({curated:true,manager:id(2),claimable:false,request_status:"pending"});
 expect(safe.songs[0]).not.toHaveProperty("evidence");
 expect(discoverySongs(safe.songs,id(1))).toEqual([]);
 expect(discoverySongs(safe.songs,id(2)).map(s=>s.id)).toEqual([id(6),id(7)]);
});
