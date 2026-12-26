import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminVerificationHub } from "./AdminVerificationHub";
import { AdminAuditTab } from "./AdminAuditTab";
import { AdminCommandCenter } from "./AdminCommandCenter";
import { AdminAnalyticsTab } from "./AdminAnalyticsTab";

const fixture = vi.hoisted(() => ({
  moderation: { isLoading: false, isError: false, isFetching: false, data: undefined as undefined | {summary:Record<string,number>}, refetch: vi.fn() },
  user: {id:"synthetic-operator"},
  backend: { status: 200, payload: {events:[]} as any },
  tableError: true,
  rpc: vi.fn().mockResolvedValue({data:[],error:null}),
}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:fixture.user,session:{access_token:"synthetic-token"}})}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:"en",t:(key:string)=>key,formatNumber:(n:number)=>String(n),formatDate:()=> "Test date",formatTime:()=> "Test time"})}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://example.invalid"}));
vi.mock("@/hooks/useAdmin",()=>({useModerationOverview:()=>fixture.moderation}));
vi.mock("@/components/admin/AdminModerationTab",()=>({AdminModerationTab:()=> <div data-testid="review-queues"/>}));
vi.mock("@/components/funnels/AdminFunnelSummary",()=>({AdminFunnelSummary:()=> <div data-testid="funnel"/>}));
vi.mock("recharts",()=>({
  ResponsiveContainer:({children}:{children:React.ReactNode})=><div>{children}</div>,
  LineChart:()=>null,BarChart:()=>null,PieChart:()=>null,Bar:()=>null,Line:()=>null,Pie:()=>null,
  XAxis:()=>null,YAxis:()=>null,CartesianGrid:()=>null,Tooltip:()=>null,Cell:()=>null,Legend:()=>null,
}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{
  rpc: fixture.rpc,
  from:()=>({select:()=>{
    const result = {error:fixture.tableError ? new Error("synthetic read failed"):null,data:fixture.tableError?null:[],count:fixture.tableError?null:0};
    const query={gte:()=>Promise.resolve(result),eq:()=>Promise.resolve(result),then:(resolve:(r:typeof result)=>unknown)=>Promise.resolve(result).then(resolve)};
    return query;
  }}),
}}));

function mount(node:React.ReactNode){
  return render(<QueryClientProvider client={new QueryClient({defaultOptions:{queries:{retry:false,gcTime:0}}})}><MemoryRouter>{node}</MemoryRouter></QueryClientProvider>);
}
beforeEach(()=>{
  fixture.moderation.isError=false;fixture.moderation.isLoading=false;
  fixture.moderation.data=undefined;fixture.moderation.refetch.mockClear();
  fixture.backend={status:200,payload:{events:[]}};fixture.tableError=true;
  vi.stubGlobal("fetch",vi.fn(async(input:RequestInfo|URL)=>{
    const url = String(input);
    if(url.includes("/operating-summary")) return new Response(JSON.stringify({success:true,data:{asOf:"2026-12-25T00:00:00Z",metrics:{merchants:{count:9,status:"unavailable"},paidOrders:{count:0,status:"available"}}}}),{status:200});
    if(url.includes("/leads/admin/summary")) return new Response(JSON.stringify({data:{total:0,qualified:0,overdue:0,byStakeholder:{}}}),{status:200});
    if(url.includes("/operations/overview")) return new Response(JSON.stringify({support:{open_escalations:0,high_priority_open:0},redemptions:{pending_requests:0},kyc:{pending_review:0}}),{status:200});
    return new Response(JSON.stringify(fixture.backend.payload),{status:fixture.backend.status});
  }));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});

describe("admin quality: truthful states and underlying permissions",()=>{
  it("verification shows unavailable instead of zero on failure and exposes only authorized links",()=>{
    fixture.moderation.isError=true;
    mount(<AdminVerificationHub/>);
    expect(screen.getByRole("alert")).toHaveTextContent("Verification data unavailable");
    expect(screen.getAllByText("Unavailable")).toHaveLength(3);
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect(screen.queryByRole("link",{name:/Audit ledger/})).not.toBeInTheDocument();
    expect(screen.queryByRole("link",{name:"Moments Directory"})).not.toBeInTheDocument();
    expect(screen.getByTestId("review-queues")).toBeVisible();
    fireEvent.click(screen.getByRole("button",{name:"Refresh"}));
    expect(fixture.moderation.refetch).toHaveBeenCalledTimes(1);
  });
  it("verification retains real zero, partial missing counts and an explicit restricted audit affordance",()=>{
    fixture.moderation.data={summary:{pending_proofs:0,pending_content:4}};
    mount(<AdminVerificationHub platformAdmin auditAvailable/>);
    const metrics=screen.getAllByRole("definition")[0].closest("dl")!;
    expect(within(metrics).getByText("0")).toBeVisible();
    expect(within(metrics).getByText("0")).toHaveClass("admin-type-number");
    expect(within(metrics).getByText("4")).toBeVisible();
    expect(within(metrics).getByText("Unavailable")).toBeVisible();
    expect(within(metrics).getByText("Unavailable")).toHaveClass("admin-type-status");
    expect(screen.getByRole("link",{name:"Audit ledger (master admin only)"})).toHaveAttribute("href","/admin?tab=audit");
  });
  it("shows explicit master-admin denial and no false empty audit count",async()=>{
    fixture.backend={status:403,payload:{error:"denied"}};
    mount(<AdminAuditTab/>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Master administrator access required.");
    expect(screen.queryByText(/No administrative records/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Recent administrative records · 0/)).not.toBeInTheDocument();
  });
  it("shows only a genuine empty audit response and rejects malformed success",async()=>{
    let v=mount(<AdminAuditTab/>);
    expect(await screen.findByText("No administrative records in this view.")).toBeVisible();
    expect(screen.getByText("Recent administrative records · 0")).toBeVisible();
    v.unmount();
    fixture.backend={status:200,payload:{}};
    mount(<AdminAuditTab/>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Audit history unavailable");
    expect(screen.queryByText(/No administrative records/)).not.toBeInTheDocument();
  });
  it("does not use unavailable metric's rejected count and leaves confirmed zero visible",async()=>{
    mount(<AdminCommandCenter auditAvailable={false}/>);
    await screen.findByRole("alert");
    expect(screen.getByRole("link",{name:/Registered merchants/})).toHaveTextContent("Unavailable");
    expect(within(screen.getByRole("link",{name:/Registered merchants/})).getByText("Unavailable")).toHaveClass("admin-type-status");
    expect(screen.getByRole("link",{name:/Paid orders/})).toHaveTextContent("0");
    expect(within(screen.getByRole("link",{name:/Paid orders/})).getByText("0")).toHaveClass("admin-type-number");
    expect(screen.queryByRole("link",{name:/Audit ledger/})).not.toBeInTheDocument();
    expect(screen.queryByRole("link",{name:/Unprocessed payment events/})).not.toBeInTheDocument();
  });
  it("places real pending work before unavailable and genuine zero; queues precede aggregate indicators",async()=>{
    fixture.moderation.data={summary:{pending_proofs:0,pending_content:4}};
    mount(<AdminCommandCenter auditAvailable={false}/>);
    await screen.findByRole("alert");
    const risk=screen.getByRole("region",{name:"Risk and operational exceptions"});
    const links=within(risk).getAllByRole("link");
    expect(links[0]).toHaveTextContent("Pending content reviews4");
    expect(within(risk).getByRole("link",{name:/Pending proof reviews/})).toHaveTextContent("0");
    const commercial=screen.getByRole("region",{name:"Commercial work"});
    expect(within(commercial).getByRole("link",{name:/Future public Moments/})).toHaveTextContent("Unavailable");
    const metrics=screen.getByRole("region",{name:"Commercial indicators"});
    expect(commercial.compareDocumentPosition(metrics)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(risk.compareDocumentPosition(metrics)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it("shows failed analytics sources, not charts made of zero counts",async()=>{
    mount(<AdminAnalyticsTab/>);
    await waitFor(()=>expect(screen.getAllByText("Analytics source unavailable")).toHaveLength(5));
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
  });
  it("shows no check-in percentage when no denominator exists",async()=>{
    fixture.tableError=false;
    mount(<AdminAnalyticsTab/>);
    expect(await screen.findByText("No denominator; rate unavailable.")).toBeVisible();
    expect(screen.queryByText("0%")).not.toBeInTheDocument();
  });
});
