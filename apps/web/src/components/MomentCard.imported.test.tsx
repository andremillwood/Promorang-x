import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { MomentCard } from "./MomentCard";

vi.mock("@/i18n/I18nContext", () => ({
  useI18n: () => ({
    t: (key: string) => ({
      "momentCard.viewDetails": "View details",
      "momentCard.firstToJoin": "Be the first to join",
      "momentCard.badge": "Moment",
      "promoPushLandingPage.step3Title": "Proof",
    }[key] || key),
    formatDate: (value: string) => new Date(value).toISOString().slice(0, 10),
    formatNumber: (value: number) => String(value),
    locale: "en",
  }),
}));
afterEach(cleanup);
const sourceEvent = {
  id: "external", slug: "external", title: "Source-verified event",
  starts_at: "2027-01-16T20:00:00-05:00", ends_at: "2027-01-17T03:00:00-05:00",
  recurrence_timezone: "America/Jamaica", category: "Entertainment",
  venue_name: "Venue", location: "Jamaica", is_active: true,
  content_origin: "imported", host_id: null,
  max_participants: 2, participant_count: 0, reward: "Legacy reward",
};

it.each(["imported", "scraped"])("lets visitors discover a %s listing without unsupported participation claims", (content_origin) => {
  render(<MemoryRouter><MomentCard moment={{...sourceEvent, content_origin} as any} /></MemoryRouter>);
  expect(screen.getByText("Source-verified event")).toBeInTheDocument();
  expect(screen.getByText(/Check the event source for current ticket availability/)).toBeInTheDocument();
  expect(screen.queryByText("Check-in")).not.toBeInTheDocument();
  expect(screen.queryByText("Proof")).not.toBeInTheDocument();
  expect(screen.queryByText("Earn a Mark")).not.toBeInTheDocument();
  expect(screen.queryByText("Legacy reward")).not.toBeInTheDocument();
  expect(screen.queryByText("Be the first to join")).not.toBeInTheDocument();
  expect(screen.queryByText("Join path")).not.toBeInTheDocument();
  expect(screen.getByRole("link")).toHaveAttribute("href", "/moments/external");
});

it("preserves normal hosted Moment participation affordances", () => {
  render(<MemoryRouter><MomentCard moment={{...sourceEvent, content_origin: "stakeholder_created", host_id: "owner", max_participants: null, reward: null} as any} /></MemoryRouter>);
  expect(screen.getByText("Check-in")).toBeInTheDocument();
  expect(screen.getByText("Proof")).toBeInTheDocument();
  expect(screen.getByText("Earn a Mark")).toBeInTheDocument();
  expect(screen.getByText("Join path")).toBeInTheDocument();
});
