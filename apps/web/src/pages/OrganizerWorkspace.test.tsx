import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import OrganizerWorkspace from "./OrganizerWorkspace";

const feed = vi.hoisted(() => ({
  isLoading: false,
  isError: false,
  refetch: vi.fn(),
  data: {
    moments: [
      { id: "one", host_id: "me", title: "My show", lifecycle: "live" },
      { id: "two", organizer_id: "me", title: "Our show", lifecycle: "upcoming" },
      { id: "three", host_id: "other", title: "Other show", lifecycle: "live" },
      { id: "four", host_id: "me", title: "Ended", lifecycle: "live", effective_ends_at: "2020-01-01" },
    ],
  },
}));
vi.mock("@/contexts/AuthContext", () => ({ useAuth: () => ({ user: { id: "me" } }) }));
vi.mock("@/hooks/useCanonicalMomentFeed", () => ({ useCanonicalMomentFeed: () => feed }));
vi.mock("@/components/SEO", () => ({ default: () => null }));

function openStudio(page: string) {
  render(withI18n(<MemoryRouter initialEntries={["/organizer/" + page]}><OrganizerWorkspace /></MemoryRouter>));
}
afterEach(() => {
  cleanup();
  feed.isLoading = feed.isError = false;
});

it("lists current hosted or organized events and preserves unknown participant counts", () => {
  openStudio("events");
  expect(screen.getAllByRole("heading", { level: 3 }).map(h => h.textContent)).toEqual(["My show", "Our show"]);
  expect(screen.getByText("—")).toBeTruthy();
});
it("separates paid tickets from complimentary passes", () => {
  openStudio("tickets");
  expect(screen.getByText("Sell tickets").getAttribute("href")).toBe("/merchant/acquisition?kind=paid");
  expect(screen.getByText("Issue complimentary passes").getAttribute("href")).toBe("/merchant/acquisition?kind=ticket");
});
it("directs guest admission to the ticket inbox and benefits to the scanner", () => {
  openStudio("check-ins");
  expect(screen.getByText("Open ticket inbox").getAttribute("href")).toBe("/merchant/acquisition");
  expect(screen.getByText("Validate a PromoCard benefit").getAttribute("href")).toBe("/staff/scanner");
});
it("withholds metrics during loading", () => {
  feed.isLoading = true;
  openStudio("events");
  expect(screen.queryAllByRole("definition")).toHaveLength(0);
  expect(screen.getByRole("status")).toBeTruthy();
});
it("supports retry without showing stale metrics", () => {
  feed.isError = true;
  openStudio("events");
  expect(screen.queryAllByRole("definition")).toHaveLength(0);
  fireEvent.click(screen.getByRole("button"));
  expect(feed.refetch).toHaveBeenCalledOnce();
});

it("links only active owned events to the corresponding guest list", () => {
  openStudio("check-ins");
  const links = screen.getAllByRole("link", { name: /Guest list and check-in/ });
  expect(links.map(link => link.getAttribute("href"))).toEqual([
    "/host/moments/one/guests", "/host/moments/two/guests",
  ]);
});
