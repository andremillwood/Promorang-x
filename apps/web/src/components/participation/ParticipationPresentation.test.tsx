import React from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { ParticipationLinkRow, PieceAllocationSummary, type PieceAllocationLabels } from "./ParticipationPresentation";

afterEach(cleanup);
function RouteProbe() { return <output>{useLocation().pathname}</output>; }
const labels: PieceAllocationLabels = {
  title: "Pieces", total: "Total allocation", remaining: "Remaining", eligibility: "Your status",
  available: "Available", held: "Held", claimed: "Claimed", ineligible: "Not eligible",
  unknown: "Not verified", withheld: "Not disclosed", benefits: "Benefits",
};
const formatNumber = (value: number) => new Intl.NumberFormat("en").format(value);

it("stores no activity and links the real row destination without interactive nesting", () => {
  render(<MemoryRouter initialEntries={["/discover"]}><ParticipationLinkRow to="/moments/source-moment" title="Synthetic experience" media={<img src="test.svg" alt="" />} metadata="Source supplied date" context="Source supplied venue" lead /><RouteProbe /></MemoryRouter>);
  const row = screen.getByRole("link", { name: /Synthetic experience/ });
  expect(row.getAttribute("href")).toBe("/moments/source-moment");
  expect(within(row).queryByRole("button")).toBeNull();
  expect(within(row).getByRole("heading", { level: 3 }).textContent).toBe("Synthetic experience");
  row.focus();
  expect(document.activeElement).toBe(row);
  fireEvent.click(row);
  expect(screen.getByText("/moments/source-moment")).toBeTruthy();
});

it("does not derive remaining from verified total or viewer claim; real verified zero is shown", () => {
  const { rerender } = render(<PieceAllocationSummary labels={labels} formatNumber={formatNumber} allocation={{ evidence: "verified", total: 100, viewerStatus: "claimed" }} />);
  expect(screen.getByText("100")).toBeTruthy();
  expect(screen.getByText("Claimed")).toBeTruthy();
  expect(screen.getByText("Not verified")).toBeTruthy();
  rerender(<PieceAllocationSummary labels={labels} formatNumber={formatNumber} allocation={{ evidence: "verified", total: 100, remaining: 0, viewerStatus: "available", benefits: ["Synthetic complimentary access"] }} />);
  expect(screen.getByText("0")).toBeTruthy();
  expect(screen.getByText("Not verified")).toBeTruthy();
  expect(screen.queryByText("Available")).toBeNull();
  expect(screen.getByText("Synthetic complimentary access")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
it("never presents invalid capacity or count subtraction and leaves withheld states unquantified", () => {
  const { rerender } = render(<PieceAllocationSummary labels={labels} formatNumber={formatNumber} allocation={{ evidence: "verified", total: 3, remaining: 4, viewerStatus: "held" }} />);
  expect(screen.queryByText("4")).toBeNull();
  expect(screen.getByText("Not verified")).toBeTruthy();
  expect(screen.getByText("Held")).toBeTruthy();
  rerender(<PieceAllocationSummary labels={labels} formatNumber={formatNumber} allocation={{ evidence: "verified", total: -1, remaining: 2.5, viewerStatus: "ineligible" }} />);
  expect(screen.getAllByText("Not verified")).toHaveLength(2);
  expect(screen.getByText("Not eligible")).toBeTruthy();
  rerender(<PieceAllocationSummary labels={labels} formatNumber={formatNumber} allocation={{ evidence: "withheld" }} />);
  expect(screen.getByText("Not disclosed")).toBeTruthy();
  expect(screen.queryByText("Remaining")).toBeNull();
  rerender(<PieceAllocationSummary labels={labels} formatNumber={formatNumber} allocation={{ evidence: "unknown" }} />);
  expect(screen.getByText("Not verified")).toBeTruthy();
  expect(screen.queryByText("Total allocation")).toBeNull();
});
