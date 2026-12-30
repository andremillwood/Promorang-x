import { StrictMode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import { consumePostAuthNext, peekPostAuthNext, persistPostAuthNext } from "@/lib/post-auth-next";
import PostLoginRouter from "@/components/onboarding/PostLoginRouter";
import Onboarding from "./Onboarding";

const setup = vi.hoisted(() => ({ complete: false, save: vi.fn() }));
vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: { id: "member" }, activeRole: "participant", roles: ["participant"], loading: false }),
}));
vi.mock("@/hooks/useUserPreferences", () => ({
  useUserPreferences: () => ({ data: setup.complete ? { user_id: "member" } : null }),
  useCreateUserPreferences: () => ({ mutateAsync: setup.save }),
}));
vi.mock("@/lib/stakeholder-activation", () => ({
  startActivation: vi.fn(), trackActivationSetup: vi.fn(),
}));

vi.mock("@/lib/marketing-attribution", () => ({ flushMarketingIntent: async () => undefined }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select() { return this; },
      eq() { return this; },
      async maybeSingle() {
        return { data: setup.complete ? { user_id: "member" } : null, error: null };
      },
    }),
  },
}));

const invitation = "/moments/kingston?invite=crew#tickets";

function Destination() {
  const { pathname, search, hash } = useLocation();
  return <output>{pathname + search + hash}</output>;
}

function enter(complete: boolean, path = "/onboarding") {
  setup.complete = complete;
  persistPostAuthNext(invitation);
  render(withI18n(<StrictMode>
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/post-login" element={<PostLoginRouter />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="*" element={<Destination />} />
      </Routes>
    </MemoryRouter>
  </StrictMode>));
}

afterEach(() => {
  cleanup();
  consumePostAuthNext();
  setup.save.mockReset();
});

it("resumes once when setup is already complete under StrictMode", () => {
  enter(true);
  expect(screen.getByText(invitation)).toBeTruthy();
  expect(setup.save).not.toHaveBeenCalled();
});

it("retains the invitation through failed setup and consumes it after retry", async () => {
  setup.save.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({});
  enter(false);
  fireEvent.click(screen.getByRole("button"));
  await screen.findByRole("alert");
  expect(peekPostAuthNext()).toBe(invitation);
  fireEvent.click(screen.getByRole("button"));
  expect(await screen.findByText(invitation)).toBeTruthy();
  expect(peekPostAuthNext()).toBeNull();
});

it("sends a new member through setup before returning to their invitation", async () => {
  enter(false, "/post-login");
  const proceed = await screen.findByRole("button");
  expect(peekPostAuthNext()).toBe(invitation);
  fireEvent.click(proceed);
  expect(await screen.findByText(invitation)).toBeTruthy();
  expect(peekPostAuthNext()).toBeNull();
});

it("returns a member with a setup receipt directly to the invitation", async () => {
  enter(true, "/post-login");
  expect(await screen.findByText(invitation)).toBeTruthy();
  expect(setup.save).not.toHaveBeenCalled();
  expect(peekPostAuthNext()).toBeNull();
});
