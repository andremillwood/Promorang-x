import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider, onlineManager } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import HostGuestOperations from "./HostGuestOperations";

const auth = vi.hoisted(() => ({ user: { id: "host" }, sessionId: "host" }));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => auth }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { auth: { getSession: async () => ({
    data: { session: { user: { id: auth.sessionId }, access_token: "fixture" } },
  }) } },
}));

function board(id = "one") {
  return { moment: { id, title: "Night show", status: "published" }, summary: {
    reservations: 0, places_held: 0, checked_in: 0, cancelled: 0, delivery_failures: 0,
  }, guests: [], deliveries: [] };
}

function RouterProbe(){const location=useLocation();const navigate=useNavigate();return <><output data-testid="route">{location.pathname+location.search}</output><button onClick={()=>navigate(-1)}>Test back</button></>;}
function mount(path="/host/moments/one/guests",locale:"en"|"es-419"|"pt-BR"="en") {
  const client = new QueryClient();
  const view = () => withI18n(<QueryClientProvider client={client}>
    <MemoryRouter initialEntries={[path]}>
      <RouterProbe/>
      <Routes><Route path="/host/moments/:momentId/guests" element={<HostGuestOperations />} /></Routes>
    </MemoryRouter>
  </QueryClientProvider>,locale);
  const result = render(view());
  return () => result.rerender(view());
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  auth.user.id = auth.sessionId = "host";
  onlineManager.setOnline(true);
});

it("does not query when the session and actor differ", async () => {
  auth.sessionId = "another";
  const request = vi.fn();
  vi.stubGlobal("fetch", request);
  mount();
  await screen.findByRole("alert");
  expect(request).not.toHaveBeenCalled();
});

it("rejects a response for a different event", async () => {
  vi.stubGlobal("fetch", async () => Response.json(board("other")));
  mount();
  await screen.findByRole("alert");
  expect(screen.queryByText("Night show")).toBeNull();
});

it("clears the guest board and entered code on an account change", async () => {
  const request = vi.fn().mockResolvedValueOnce(Response.json(board()))
    .mockResolvedValueOnce(Response.json({}, { status: 403 }));
  vi.stubGlobal("fetch", request);
  const refresh = mount();
  fireEvent.change(await screen.findByLabelText("Pass code"), { target: { value: "sample" } });
  expect(request.mock.calls[0][0]).toMatch(/guest-rsvp\/moments\/one\/operations$/);
  auth.user.id = auth.sessionId = "another";
  refresh();
  expect(screen.queryByText("Night show")).toBeNull();
  expect(screen.queryByDisplayValue("SAMPLE")).toBeNull();
  await screen.findByRole("alert");
  expect(request).toHaveBeenCalledTimes(2);
});

it("prevents duplicate submissions while the first manual check-in is pending", async () => {
  let finish!: (value: Response) => void;
  const pending = new Promise<Response>(resolve => { finish = resolve; });
  const request = vi.fn().mockResolvedValueOnce(Response.json(board()))
    .mockReturnValueOnce(pending).mockResolvedValueOnce(Response.json(board()));
  vi.stubGlobal("fetch", request);
  mount();
  const field = await screen.findByLabelText("Pass code");
  fireEvent.change(field, { target: { value: "test" } });
  fireEvent.keyDown(field, { key: "Enter" });
  fireEvent.keyDown(field, { key: "Enter" });
  finish(Response.json({ guest: { full_name: "Review guest" }, already_checked_in: true }));
  await screen.findAllByText("Review guest was already checked in.");
  const writes = request.mock.calls.filter(([, options]) => options.method === "POST");
  expect(writes).toHaveLength(1);
  expect(JSON.parse(writes[0][1].body)).toEqual({ code: "TEST", verification_method: "manual" });
  expect(field).toHaveValue("");
});

const alice={id:"alice",full_name:"Alice Review",status:"confirmed",guest_count:2,group_name:"Review party",pass_code:"PR-ALICE"};
const bob={id:"bob",full_name:"Bob Review",status:"checked_in",guest_count:1,pass_code:"PR-BOB",checked_in_at:"2027-01-01T02:10:00Z"};
const failed={id:"failed-alice",rsvp_id:"alice",status:"failed",updated_at:"2027-01-01T01:00:00Z"};
const fixture=()=>({...board(),summary:{reservations:1,places_held:2,checked_in:1,cancelled:0,delivery_failures:1},guests:[alice,bob],deliveries:[failed]});
const response=(data:unknown)=>Response.json(data);
const switchTab=(name:RegExp|string)=>fireEvent.mouseDown(screen.getByRole("tab",{name}),{button:0,ctrlKey:false});
it("keeps one active job, preserves unrelated URL parameters, typed pass and roster search across tabs and Back",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(response(fixture()))));
 mount("/host/moments/one/guests?source=studio");
 const field=await screen.findByLabelText("Pass code");fireEvent.change(field,{target:{value:"draft"}});
 expect(screen.queryByText("Alice Review")).toBeNull();expect(screen.queryByRole("button",{name:"Retry message"})).toBeNull();
 switchTab("Guests");expect(screen.getByTestId("route")).toHaveTextContent("?source=studio&view=guests");expect(screen.queryByLabelText("Pass code")).toBeNull();
 const search=screen.getByRole("textbox",{name:"Search guests"});fireEvent.change(search,{target:{value:"Alice"}});
 expect(screen.getByText("Alice Review")).toBeVisible();expect(screen.queryByText("Bob Review")).toBeNull();
 switchTab(/Messages/);expect(screen.getByRole("button",{name:"Retry message"})).toBeVisible();expect(screen.queryByRole("textbox",{name:"Search guests"})).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Test back"}));expect(screen.getByRole("textbox",{name:"Search guests"})).toHaveValue("Alice");
 switchTab("Check in");expect(screen.getByLabelText("Pass code")).toHaveValue("DRAFT");
});
it("supports direct URLs and invalid-view recovery without exposing sibling controls",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(response(fixture()))));
 mount("/host/moments/one/guests?view=messages");
 expect(await screen.findByRole("heading",{name:"Latest failed messages"})).toBeVisible();expect(screen.queryByLabelText("Pass code")).toBeNull();
 cleanup();mount("/host/moments/one/guests?view=unsupported");
 expect(await screen.findByLabelText("Pass code")).toBeVisible();expect(screen.getByRole("tab",{name:"Check in"})).toHaveAttribute("aria-selected","true");
});
it("switching during pending pass confirmation cannot duplicate a write; success remains visible on Guests",async()=>{
 let finish!:(r:Response)=>void;const pending=new Promise<Response>(r=>{finish=r});
 const request=vi.fn().mockResolvedValueOnce(response(fixture())).mockReturnValueOnce(pending).mockResolvedValueOnce(response(fixture()));
 vi.stubGlobal("fetch",request);mount();
 fireEvent.change(await screen.findByLabelText("Pass code"),{target:{value:"PR-ALICE"}});
 fireEvent.click(screen.getByRole("button",{name:"Confirm arrival"}));switchTab("Guests");
 expect(screen.getByRole("button",{name:"Confirm arrival"})).toBeDisabled();expect(screen.getByText("Checking pass…")).toBeVisible();
 finish(response({guest:alice,already_checked_in:false}));
 expect(await screen.findByText("Alice Review is checked in.")).toBeVisible();
 expect(request.mock.calls.filter(([,options])=>options.method==="POST")).toHaveLength(1);
 switchTab("Check in");expect(screen.getByLabelText("Pass code")).toHaveValue("");
});
it("confirming a different roster guest preserves an unrelated entered pass",async()=>{
 const request=vi.fn().mockResolvedValueOnce(response(fixture())).mockResolvedValueOnce(response({guest:alice,already_checked_in:false})).mockResolvedValueOnce(response(fixture()));
 vi.stubGlobal("fetch",request);mount();fireEvent.change(await screen.findByLabelText("Pass code"),{target:{value:"DRAFT"}});
 switchTab("Guests");fireEvent.click(screen.getByRole("button",{name:"Confirm arrival"}));await screen.findByText("Alice Review is checked in.");
 switchTab("Check in");expect(screen.getByLabelText("Pass code")).toHaveValue("DRAFT");
});
it("uses only the latest failed delivery per guest, keeps historical count distinct and preserves retry status across views",async()=>{
 const old={...failed,id:"old-bob",rsvp_id:"bob"};
 const newer={id:"new-bob",rsvp_id:"bob",status:"sent",updated_at:"2027-01-02T01:00:00Z"};
 const data={...fixture(),summary:{...fixture().summary,delivery_failures:2},deliveries:[failed,newer,old]};
 let finish!:(r:Response)=>void;const pending=new Promise<Response>(r=>{finish=r});
 const request=vi.fn().mockResolvedValueOnce(response(data)).mockReturnValueOnce(pending).mockResolvedValueOnce(response(data));
 vi.stubGlobal("fetch",request);mount("/host/moments/one/guests?view=messages");
 expect(await screen.findByText("Alice Review")).toBeVisible();expect(screen.queryByText("Bob Review")).toBeNull();
 const button=screen.getByRole("button",{name:"Retry message"});fireEvent.click(button);fireEvent.click(button);
 switchTab("Check in");expect(screen.getByText("Retrying message…")).toBeVisible();
 finish(response({success:true}));await screen.findByText("The message was accepted for delivery.");
 switchTab(/Messages/);await screen.findByText(/No latest failed messages to retry/);expect(screen.queryByRole("button",{name:"Retry message"})).toBeNull();
 expect(request.mock.calls.filter(([,options])=>options.method==="POST")).toHaveLength(1);
});
it("retains message failure and no false success when a retry returns unconfirmed",async()=>{
 const request=vi.fn().mockResolvedValueOnce(response(fixture())).mockResolvedValueOnce(response({success:false})).mockResolvedValueOnce(response(fixture()));
 vi.stubGlobal("fetch",request);mount("/host/moments/one/guests?view=messages");
 fireEvent.click(await screen.findByRole("button",{name:"Retry message"}));
 expect(await screen.findByRole("alert")).toHaveTextContent("Retry returned without confirmed delivery");
 expect(screen.queryByText("The message was accepted for delivery.")).toBeNull();
 switchTab("Guests");expect(screen.getByRole("alert")).toBeVisible();
});
it("does not turn a cancelled timestamp into a confirmed arrival or expose a conflicting pass action",async()=>{
 const cancelled={...alice,status:"cancelled",checked_in_at:bob.checked_in_at};
 const conflict={...bob,status:"confirmed"};
 vi.stubGlobal("fetch",async()=>response({...fixture(),guests:[cancelled,conflict]}));
 mount("/host/moments/one/guests?view=guests");
 expect(await screen.findByText("Cancelled")).toBeVisible();expect(screen.getByText("Confirmed")).toBeVisible();
 expect(screen.getByText("The guest status and arrival timestamp disagree. Refresh before taking action.")).toBeVisible();
 expect(screen.queryByRole("button",{name:"Confirm arrival"})).toBeNull();expect(screen.queryByText(/Recorded arrival ·/)).toBeNull();
});
it("offline retains the last read roster but disables check-in and retry",async()=>{
 vi.stubGlobal("fetch",vi.fn().mockImplementation(()=>Promise.resolve(response(fixture()))));
 mount();await screen.findByLabelText("Pass code");
 Object.defineProperty(navigator,"onLine",{configurable:true,value:false});
 try{
  fireEvent(window,new Event("offline"));
  expect(screen.getByLabelText("Pass code")).toBeDisabled();expect(screen.getByText("Door Board is offline.")).toBeVisible();
  switchTab("Guests");expect(screen.getByText("Alice Review")).toBeVisible();expect(screen.getByRole("button",{name:"Confirm arrival"})).toBeDisabled();
  switchTab(/Messages/);expect(screen.getByRole("button",{name:"Retry message"})).toBeDisabled();
 }finally{Object.defineProperty(navigator,"onLine",{configurable:true,value:true});fireEvent(window,new Event("online"));onlineManager.setOnline(true);}
});
it.each([["es-419","Registrar","Código del pase"],["pt-BR","Check-in","Código do passe"]] as const)("localizes task views and manual check-in in %s",async(locale,tab,label)=>{
 vi.stubGlobal("fetch",async()=>response(fixture()));mount("/host/moments/one/guests",locale);
 expect(await screen.findByLabelText(label)).toBeVisible();expect(screen.getByRole("tab",{name:tab})).toHaveAttribute("aria-selected","true");
});

it("a newly observed failed provider record can be retried after a successful prior request",async()=>{
 const fresh={...fixture(),deliveries:[{...failed,updated_at:"2027-01-01T01:30:00Z"}]};
 const request=vi.fn().mockResolvedValueOnce(response(fixture())).mockResolvedValueOnce(response({success:true})).mockResolvedValueOnce(response(fresh));
 vi.stubGlobal("fetch",request);mount("/host/moments/one/guests?view=messages");
 fireEvent.click(await screen.findByRole("button",{name:"Retry message"}));await screen.findByText("The message was accepted for delivery.");
 expect(await screen.findByRole("button",{name:"Retry message"})).toBeVisible();
});
