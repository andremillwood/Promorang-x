import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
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

function mount() {
  const client = new QueryClient();
  const view = () => withI18n(<QueryClientProvider client={client}>
    <MemoryRouter initialEntries={["/host/moments/one/guests"]}>
      <Routes><Route path="/host/moments/:momentId/guests" element={<HostGuestOperations />} /></Routes>
    </MemoryRouter>
  </QueryClientProvider>);
  const result = render(view());
  return () => result.rerender(view());
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  auth.user.id = auth.sessionId = "host";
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
