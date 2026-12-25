import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdminModerationTab } from "./AdminModerationTab";
import { translations } from "@/i18n/translations";

const fixture = vi.hoisted(() => ({
  overview: { data: undefined as any, isLoading: false, isError: true, refetch: vi.fn() },
  failQueues: new Set<string>(),
}));
vi.mock("@/hooks/useAdmin", () => ({useModerationOverview: () => fixture.overview}));
vi.mock("@/contexts/AuthContext", () => ({useAuth: () => ({user:{id:"synthetic"},session:{access_token:"synthetic-only"}})}));
vi.mock("@/i18n/I18nContext", () => ({useI18n: () => ({locale:"en",t:(key:keyof typeof translations.en)=>translations.en[key]||key})}));
vi.mock("@/hooks/use-toast", () => ({useToast: () => ({toast:vi.fn()})}));
vi.mock("@/components/proof/ProofSubmissionAuditDialog", () => ({ProofSubmissionAuditDialog:()=>null}));
function mount(){return render(<MemoryRouter><AdminModerationTab/></MemoryRouter>)}
function select(name:string){fireEvent.mouseDown(screen.getByRole("tab",{name}),{button:0,ctrlKey:false});}
beforeEach(()=>{
  fixture.overview.isError = true; fixture.overview.isLoading=false; fixture.overview.data=undefined; fixture.overview.refetch.mockReset();
  fixture.failQueues=new Set(["kyc","proofs","momentum","history"]);
  vi.stubGlobal("fetch",vi.fn(async(input:RequestInfo|URL)=>{
    const path=String(input); const key=path.includes("history")?"history":path.includes("kyc")?"kyc":path.includes("/admin/proofs")?"proofs":"momentum";
    return fixture.failQueues.has(key)?new Response("{}",{status:503}):new Response(JSON.stringify(key==="momentum"||key==="history"?{submissions:[]}:[]),{status:200});
  }));
});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
describe("actual moderation panel source truth",()=>{
  it("stays mounted on failed overview, content and queue reads; never shows false empty or mutation controls",async()=>{
    mount();
    expect(await screen.findByText("Review records unavailable.")).toBeVisible();
    expect(screen.queryByText("No tracked moments yet")).not.toBeInTheDocument();
    select(translations.en["explorePage.secContentTitle"]);
    expect(screen.getByRole("alert")).toHaveTextContent("Review records unavailable.");
    expect(screen.queryByText("Content queue is clear")).not.toBeInTheDocument();
    select(translations.en["web.kycQueue"]);
    await waitFor(()=>expect(screen.getByRole("alert")).toHaveTextContent("Review records unavailable."));
    expect(screen.queryByText("KYC verification queue is clear")).not.toBeInTheDocument();
    expect(screen.queryByRole("button",{name:translations.en["web.approve"]})).not.toBeInTheDocument();
  });
  it("shows actual zero and empty successful queues without suppressing a failed independent queue",async()=>{
    fixture.overview.isError=false;fixture.overview.data={summary:{active_moments:0,total_moments:0,pending_content:0,rejected_content:0,pending_proofs:0,total_check_ins:0},moments:[],content:[]};
    fixture.failQueues=new Set(["proofs"]);
    mount();
    expect(screen.getByText("No tracked moments yet")).toBeVisible();
    select(translations.en["web.kycQueue"]);
    expect(await screen.findByText("KYC verification queue is clear")).toBeVisible();
    select("Submission Proofs");
    expect(await screen.findByText("Review records unavailable.")).toBeVisible();
  });
});
