import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MomentDemo, DEMO_QR_PAYLOAD } from "./moment-demo";
import { PromoKeyPassScanner } from "./components/merchant/PromoKeyPassScanner";
const scanner = vi.hoisted(() => ({ lookup: vi.fn(), eq: vi.fn() }));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:()=>({select:()=>({eq:scanner.eq})})}}));
vi.mock("sonner",()=>({toast:{error:vi.fn(),success:vi.fn()}}));
import { momentDemoCopy } from "./i18n/moment-demo-copy";

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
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

it("separates collection, personal Piece, demo Vault/profile and downloadable test pass", () => {
  window.history.replaceState(null, "", "/moments/demo-experience");
  vi.spyOn(window,"scrollTo").mockImplementation(()=>{});
  const click = vi.spyOn(HTMLAnchorElement.prototype,"click").mockImplementation(function(this:HTMLAnchorElement) {
    expect(this.download).toBe("PROMORANG-TEST-ONLY-pass.svg");
    const data=decodeURIComponent(this.href.split(",").slice(1).join(","));
    expect(data).toContain("TEST ONLY");
    expect(data).toContain("NOT VALID FOR ENTRY");
    expect(data).toContain("<path");
    expect(data).not.toContain("https://");
  });
  render(<MomentDemo locale="en"/>);
  const c=momentDemoCopy.en;
  fireEvent.click(screen.getByRole("button",{name:c.simulate}));
  fireEvent.click(screen.getByRole("button",{name:c.download}));
  expect(click).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button",{name:c.openCollection}));
  expect(screen.getByRole("heading",{name:c.collectionName})).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:c.piecesAction}));
  expect(screen.getByRole("heading",{name:c.personal})).toBeTruthy();
  expect(screen.getByText(c.pieceNumber)).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:c.vault}));
  expect(screen.getByText(c.pieceNumber)).toBeTruthy();
  expect(screen.getByText(c.complimentary)).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:c.profile}));
  expect(screen.getByText(c.demoMember)).toBeTruthy();
  expect(screen.getByText(c.pieceNumber)).toBeTruthy();
  fireEvent.click(screen.getByRole("button",{name:c.reset}));
  expect(screen.queryByText(c.pieceNumber)).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
  click.mockRestore();
  window.history.replaceState(null, "", "/");
});

it("rejects the demo barcode against the actual legacy scanner with a no-match read-only fixture", async () => {
  scanner.lookup.mockResolvedValue({data:null,error:null});
  scanner.eq.mockReturnValue({maybeSingle:scanner.lookup});
  const callback=vi.fn();
  render(<PromoKeyPassScanner onValidationSuccess={callback}/>);
  expect(DEMO_QR_PAYLOAD).toBe("DEMO");
  expect(DEMO_QR_PAYLOAD).not.toMatch(/^[0-9A-F]{8}$/);
  fireEvent.change(screen.getByPlaceholderText("e.g. PROMO-KEY-9982 or scan QR"),{target:{value:DEMO_QR_PAYLOAD}});
  fireEvent.click(screen.getByRole("button",{name:"Verify"}));
  expect(await screen.findByText("Invalid pass code or untrusted signature.",{}, {timeout:3000})).toBeTruthy();
  expect(scanner.eq).toHaveBeenCalledWith("claim_code",DEMO_QR_PAYLOAD);
  expect(callback).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
});
