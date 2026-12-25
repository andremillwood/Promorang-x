import { render, fireEvent, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { PilotPreview } from "./PilotPreview";
vi.mock("@/lib/marketing-attribution", () => ({trackGrowthEvent: vi.fn()}));

it("shows illustrative sales, supports rapid reversals and opens a brief", () => {
  render(<MemoryRouter><PilotPreview merchant="rituals" /></MemoryRouter>);
  expect(screen.getByText(/Illustration only/)).toBeVisible();
  expect(screen.getByText("J$90,000")).toBeVisible();
  for (const visits of [125, 25, 75]) {
    fireEvent.click(screen.getByRole("button", { name: String(visits) }));
    expect(screen.getByText("J$" + (visits * 1200).toLocaleString("en-US"))).toBeVisible();
    expect(document.querySelectorAll("[data-pm]")).toHaveLength(2);
  }
  expect(screen.getByRole("link")).toHaveAttribute("href", "/business/start?outcome=bring-people-in");
});
it.each([["es-419", "Planificar mi primera promoción"], ["pt-BR", "Planejar minha primeira promoção"]] as const)("localizes the preview in %s", (locale, name) => {
  render(<MemoryRouter><PilotPreview locale={locale} merchant="munchies" /></MemoryRouter>);
  expect(screen.getByRole("link", { name })).toBeVisible();
});
