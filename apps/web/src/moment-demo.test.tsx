import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MomentDemo } from "./moment-demo";
import { momentDemoCopy } from "./i18n/moment-demo-copy";

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new Error("Network forbidden in demo"))));
  vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false })));
  window.localStorage.setItem("theme", "light");
  window.localStorage.setItem("sb-fixture-auth-token", "synthetic-signed-in-only");
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.localStorage.clear(); });
it("distinguishes example ticket and Piece, simulates local-only receipt and restores both on reset", () => {
  render(<MomentDemo locale="en" />);
  const copy = momentDemoCopy.en;
  expect(screen.getByText(copy.notice)).toBeTruthy();
  const allocation = screen.getByRole("region", { name: copy.labels.title });
  expect(within(allocation).getByText("20")).toBeTruthy();
  expect(within(allocation).getByText("8")).toBeTruthy();
  expect(within(allocation).getByText(copy.piecesNotice)).toBeTruthy();
  fireEvent.click(screen.getByRole("radio", { name: /General admission/ }));
  fireEvent.click(screen.getByRole("button", { name: copy.simulate }));
  const receipt = screen.getByRole("article", { name: copy.receipt });
  expect(within(receipt).getByText(copy.general)).toBeTruthy();
  expect(within(receipt).getByText(copy.receiptNote)).toBeTruthy();
  expect(within(receipt).getByText(copy.noCharge)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: copy.piecesAction }));
  expect(within(allocation).getByText("7")).toBeTruthy();
  expect(screen.getByRole("button", { name: copy.piecesDone })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: copy.piecesDone }));
  expect(within(allocation).getByText("7")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: copy.reset }));
  expect(within(allocation).getByText("8")).toBeTruthy();
  expect(screen.queryByRole("article", { name: copy.receipt })).toBeNull();
  expect(screen.getByRole("radio", { name: /Complimentary pass/ })).toBeChecked();
  fireEvent.change(screen.getByRole("combobox", { name: copy.theme }), { target:{value:"dark"} });
  expect(document.documentElement.classList.contains("dark")).toBe(true);
  expect(window.localStorage.getItem("theme")).toBe("light");
  expect(window.localStorage.getItem("sb-fixture-auth-token")).toBe("synthetic-signed-in-only");
  expect(fetch).not.toHaveBeenCalled();
});
for (const locale of ["es-419","pt-BR"] as const) {
  it("supports localized demo action, warning and receipt without network", () => {
    const copy = momentDemoCopy[locale];
    render(<MomentDemo locale={locale}/>);
    expect(screen.getByRole("heading", { name:copy.title })).toBeTruthy();
    expect(screen.getByText(copy.notice)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name:copy.simulate }));
    expect(screen.getByText(copy.receiptNote)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name:copy.piecesAction }));
    expect(screen.getByText(copy.piecesStatus)).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });
}
