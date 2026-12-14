import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { vi, expect, it, afterEach } from "vitest";
import MerchantGrowth from "./MerchantGrowth";
vi.mock("@/components/offers/ReturnCard", () => ({ ReturnCard: () => null }));

vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "operator" } }) }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: async () => ({ data: [1, 2].map(priority => ({
    id: String(priority), priority, name: "Cafe " + priority, city: "Kingston",
    sector: "Dining", goal: "Visits", stage: "research", perk: "Tea",
    claims: 0, redeemed: 0, paid: 0, repeaters: 0, phone: "+18760000000",
  })) }) },
}));
afterEach(cleanup);
it("renders the desk and filters by priority", async () => {
  render(<MemoryRouter><QueryClientProvider client={new QueryClient()}>
    <MerchantGrowth />
  </QueryClientProvider></MemoryRouter>);
  const menu = await screen.findByLabelText("All stages");
  expect(screen.getAllByText("Cafe 2").length).toBeGreaterThan(0);
  fireEvent.change(menu, { target: { value: "Priority 1" } });
  expect(screen.queryByText("Cafe 2")).toBeNull();
  expect(screen.getAllByText("Cafe 1").length).toBeGreaterThan(0);
});
