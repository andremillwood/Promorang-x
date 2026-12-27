import {beforeEach,describe,expect,it,vi} from "vitest";
import {resolveCityHub} from "@/lib/city-hubs";
import {organicContentMarket, readPublicContentDirectory, publicContentHref, safeOrganicPreview, isPublicContentId, type PublicDirectoryContent} from "./public-content-directory";
const fixture=vi.hoisted(()=>({rows:[] as any[],error:null as any,from:vi.fn(),select:vi.fn(),eq:vi.fn(),lte:vi.fn(),order:vi.fn(),limit:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:(table:string)=>{fixture.from(table);const q={select:(fields:string)=>{fixture.select(fields);return q},eq:(...args:any[])=>{fixture.eq(...args);return q},lte:(...args:any[])=>{fixture.lte(...args);return q},order:(...args:any[])=>{fixture.order(...args);return q},limit:(...args:any[])=>{fixture.limit(...args);return Promise.resolve({data:fixture.rows,error:fixture.error})}};return q}}}));
const id="00000000-0000-4000-8000-000000000001";
const row=(data:Partial<PublicDirectoryContent>={}):PublicDirectoryContent=>({id,title:"Synthetic story",posted_at:"2020-01-01T00:00:00Z",description:null,slug:null,media_url:null,platform:null,category:null,city:null,city_slug:null,country:null,country_slug:null,location:null,venue_name:null,associated_brand_names:null,linked_moment_id:null,linked_moment_slug:null,linked_moment_title:null,...data});
beforeEach(()=>{vi.clearAllMocks();fixture.rows=[];fixture.error=null});
describe("protected organic directory",()=>{
  it("selects explicit public projection, valid date, exact id; dedupes multi-link content",async()=>{
    fixture.rows=[row({linked_moment_id:"m1"}),row({linked_moment_id:"m2"}),row({id:"00000000-0000-4000-8000-000000000002"}),row({posted_at:"2099-01-01"})];
    const result=await readPublicContentDirectory(id);
    expect(fixture.from).toHaveBeenCalledWith("view_public_content_directory");
    expect(fixture.select.mock.calls[0][0]).not.toMatch(/\*|creator_id|owner_id|pieces|impressions|metrics/);
    expect(fixture.eq).toHaveBeenCalledWith("id",id);
    expect(fixture.lte).toHaveBeenCalledWith("posted_at",expect.any(String));
    expect(result).toHaveLength(1);
    expect(result[0].linked_moment_id).toBeNull();
    expect(publicContentHref(id)).toBe(`/discover/content?content=${id}`);
  });
  it("rejects invalid ids without reading any records and propagates source errors",async()=>{
    expect(isPublicContentId("not-an-id")).toBe(false);
    await expect(readPublicContentDirectory("not-an-id")).rejects.toThrow();
    expect(fixture.from).not.toHaveBeenCalled();
    fixture.error=new Error("unavailable");await expect(readPublicContentDirectory()).rejects.toThrow("unavailable");
  });
  it("retains unlocated organic without assuming local and rejects remote geo",()=>{
    const city=resolveCityHub("kingston")!;
    expect(organicContentMarket(row(),city)).toBe("unlocated");
    expect(organicContentMarket(row({country:"Jamaica"}),city)).toBe("market");
    expect(organicContentMarket(row({city:"Kingston",country:"Jamaica"}),city)).toBe("local");
    expect(organicContentMarket(row({city:"Kingston",country:"Canada"}),city)).toBe("remote");
    expect(organicContentMarket(row({city:"Miami",country:"United States"}),city)).toBe("remote");
  });
  it("never substitutes legacy video URLs, signed media or unsafe schemes",()=>{
    for (const source of ["https://cdn.promorang.com/legacy.mp4","https://cdn.promorang.com/legacy.jpg","https://example.test/clip.mp4","https://example.test/image.jpg?token=secret","http://example.test/photo.jpg","javascript:alert(1)","https://user:pass@example.test/photo.jpg","https://127.0.0.1/photo.jpg","https://private.local/photo.jpg","https://example.test:9999/photo.jpg"]) expect(safeOrganicPreview(source)).toBeNull();
    expect(safeOrganicPreview("https://example.test/photo.jpg")).toBe("https://example.test/photo.jpg");
  });
});
