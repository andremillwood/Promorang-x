import { beforeEach, expect, it, vi } from "vitest";
import { readOwnProfileCommunity } from "./profile-community";
const uid="00000000-0000-4000-8000-000000000001", crew="00000000-0000-4000-8000-000000000002",scene="00000000-0000-4000-8000-000000000003",other="00000000-0000-4000-8000-000000000004";
const fixture=vi.hoisted(()=>({data:{} as Record<string,any>,calls:[] as any[]}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{auth:{getSession:async()=>({data:{session:{user:{id:"00000000-0000-4000-8000-000000000001"}}},error:null})},from:(table:string)=>{
 const call={table,fields:"",filters:{} as Record<string,unknown>}; const q:any={select:(fields:string)=>{call.fields=fields;return q},eq:(key:string,val:unknown)=>{call.filters[key]=val;return q},in:(key:string,val:unknown)=>{call.filters[key]=val;return q},limit:()=>q,then:(resolve:any)=>{fixture.calls.push(call);return Promise.resolve(fixture.data[table]||{data:[],error:null}).then(resolve)}};return q;
}}}));
beforeEach(()=>{fixture.calls=[];fixture.data={world_crew_members:{data:[{crew_id:crew}],error:null},world_crews:{data:[{id:crew,name:"My Crew",invite_code:"PRIVATE"}],error:null},scene_memberships:{data:[{scene_id:scene},{scene_id:scene}],error:null},scenes:{data:[{id:scene,slug:"after-dark",title:"After Dark",image_url:null},{id:other,slug:"other",title:"Other",image_url:null}],error:null}}});
it("requests only own active affiliations and return only linked safe public scenes",async()=>{
 const result=await readOwnProfileCommunity(uid);
 expect(result.crew).toEqual({id:crew,name:"My Crew"});expect(result.scenes.map(s=>s.id)).toEqual([scene]);
 expect(fixture.calls.find(c=>c.table==="world_crew_members").filters).toEqual({user_id:uid});
 expect(fixture.calls.find(c=>c.table==="scene_memberships").filters).toEqual({user_id:uid,membership_state:"active"});
 expect(fixture.calls.find(c=>c.table==="world_crews").fields).toEqual("id,name");
 expect(fixture.calls.find(c=>c.table==="scenes").filters).toEqual({id:[scene],visibility:"public",status:"active"});
 expect(JSON.stringify(result)).not.toContain("PRIVATE");
});
it("preserves membership when crew name cannot be read",async()=>{fixture.data.world_crews={data:[],error:null};expect((await readOwnProfileCommunity(uid)).crew).toEqual({id:crew,name:null})});
it("separates unavailable from an actual empty result",async()=>{fixture.data.world_crew_members={error:new Error("unavailable"),data:null};fixture.data.scene_memberships={data:[],error:null};const r=await readOwnProfileCommunity(uid);expect(r.crewUnavailable).toBe(true);expect(r.scenesUnavailable).toBe(false);expect(r.sceneCount).toEqual(0)});
it("does not expand an ambiguous multiple-crew seat to a name lookup",async()=>{fixture.data.world_crew_members={data:[{crew_id:crew},{crew_id:other}],error:null};const r=await readOwnProfileCommunity(uid);expect(r.crewUnavailable).toBe(true);expect(fixture.calls.some(c=>c.table==="world_crews")).toBe(false)});
it("rejects invalid account without reading",async()=>{await expect(readOwnProfileCommunity("not-an-account")).rejects.toThrow();expect(fixture.calls).toHaveLength(0)});

it("denies another account before reading even if a scene owner could read that membership",async()=>{await expect(readOwnProfileCommunity(other)).rejects.toThrow();expect(fixture.calls).toHaveLength(0)});
