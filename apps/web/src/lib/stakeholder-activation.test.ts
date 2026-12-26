import {beforeEach,describe,expect,it,vi} from "vitest";
import {loadActivation} from "./stakeholder-activation";

const mocks=vi.hoisted(()=>({rpc:vi.fn()}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{rpc:mocks.rpc}}));
vi.mock("@/lib/marketing-attribution",()=>({getGrowthAttribution:()=>null,trackGrowthEvent:vi.fn()}));
beforeEach(()=>mocks.rpc.mockReset());

describe("read-only actor-scoped activation receipt contract",()=>{
  it("loads only the existing authenticated RPC without caller-supplied user id",async()=>{
    mocks.rpc.mockResolvedValue({data:[],error:null});
    await expect(loadActivation()).resolves.toEqual([]);
    expect(mocks.rpc).toHaveBeenCalledOnce();
    expect(mocks.rpc).toHaveBeenCalledWith("my_stakeholder_activation");
  });
  it("rejects dependency failure without converting it into an empty receipt history",async()=>{
    mocks.rpc.mockResolvedValue({data:null,error:new Error("synthetic failure")});
    await expect(loadActivation()).rejects.toThrow("synthetic failure");
  });
  it.each([null,undefined,{},42])("rejects malformed receipt list %j",async(data)=>{
    mocks.rpc.mockResolvedValue({data,error:null});
    await expect(loadActivation()).rejects.toThrow("Invalid activation receipt list");
  });
});
