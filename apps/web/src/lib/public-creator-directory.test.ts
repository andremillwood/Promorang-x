import { beforeEach, describe, expect, it, vi } from "vitest";
import { readPublicCreators, publicCreatorAvatar, validCreatorHandle, readCreatorPublicContent } from "./public-creator-directory";
const state=vi.hoisted(()=>({rows:[] as any[],error:null as any,calls:[] as string[]}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:(table:string)=>{
 state.calls.push(table);const q:any={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,in:()=>q,lte:()=>q,then:(resolve:any)=>Promise.resolve({data:state.rows,error:state.error}).then(resolve)};return q;
}}}));
beforeEach(()=>{state.rows=[];state.error=null;state.calls=[];});
const id="00000000-0000-4000-8000-000000000001";
it("reads only the public opt-in projection and strips unexpected private data",async()=>{
 state.rows=[{handle:"alpha",display_name:"artist@example.invalid",headline:"Music",bio:"Public bio",avatar_url:"https://example.org/art.webp?secret=abc",content_ids:[id,"bogus",id],user_id:"secret",email:"secret@example.invalid"}];
 expect(await readPublicCreators()).toEqual([{handle:"alpha",display_name:"alpha",avatar_url:null,headline:"Music",bio:"Public bio",content_ids:[id]}]);
 expect(state.calls).toEqual(["view_public_creator_directory"]);
});
it("rejects invalid handles and duplicate public handles instead of choosing another user",async()=>{
 expect(validCreatorHandle("bad?or=private")).toBe(false);await expect(readPublicCreators("bad?or=private")).rejects.toThrow();expect(state.calls).toEqual([]);
 state.rows=[{handle:"same",display_name:"A"},{handle:"same",display_name:"B"},{handle:"other",display_name:"C"}];
 expect(await readPublicCreators("same")).toEqual([]);
});
it("returns error rather than misleading empty inventory",async()=>{state.error=new Error("projection unavailable");await expect(readPublicCreators()).rejects.toThrow("projection unavailable");});
it("reads only linked dated public work and ignores unexpected records",async()=>{
 state.rows=[{id,title:"Published fixture",posted_at:"2020-01-01T00:00:00Z"},{id:"00000000-0000-4000-8000-000000000002",title:"Other fixture",posted_at:"2020-01-01T00:00:00Z"},{id,title:"Future",posted_at:"2099-01-01T00:00:00Z"}];
 expect((await readCreatorPublicContent([id])).map(row=>row.title)).toEqual(["Published fixture"]);expect(state.calls).toEqual(["view_public_content_directory"]);
});
it("never reads any content for empty or invalid links",async()=>{expect(await readCreatorPublicContent(["bad"])).toEqual([]);expect(state.calls).toEqual([]);});
it("permits a direct public avatar, rejecting query secrets, credentials and local addresses",()=>{
 expect(publicCreatorAvatar("https://images.example.org/avatar.webp")).toBe("https://images.example.org/avatar.webp");
 expect(publicCreatorAvatar("https://user:secret@images.example.org/avatar.webp")).toBeNull();
 expect(publicCreatorAvatar("https://127.0.0.1/a.png")).toBeNull();
 expect(publicCreatorAvatar("https://host.local/a.png")).toBeNull();
});
