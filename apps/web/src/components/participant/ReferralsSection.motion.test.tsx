import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ReferralsSection } from "./ReferralsSection";
const track = vi.hoisted(() => vi.fn());
vi.mock("@/lib/marketing-attribution", () => ({trackGrowthEvent: track}));
vi.mock("@/hooks/useReferrals", () => ({
  useReferralCodes: () => ({data:[{id:"one", code:"abc"}]}),
  useReferralStats: () => ({}), useCreateReferralCode: () => ({}),
}));
vi.mock("@/i18n/I18nContext", () => ({useI18n: () => ({ t:String, formatNumber:String, formatDate:String })}));
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });
it("offers manual copy without a success indicator when clipboard access fails", async () => {
  vi.stubGlobal("navigator",{clipboard:{writeText:vi.fn().mockRejectedValue(Error())}});
  render(<ReferralsSection />);
  fireEvent.click(screen.getByRole("button",{name:"referrals.copyLink"}));
  expect(await screen.findByRole("textbox")).toHaveValue(window.location.origin + "/auth?mode=signup&ref=abc");
  expect(track).not.toHaveBeenCalled();
  expect(document.querySelector("[data-pm]")).toBeNull();
});
it("counts a clipboard handoff only after it resolves", async () => {
  let finish!: () => void;
  const pending = new Promise<void>(resolve => { finish = resolve; });
  vi.stubGlobal("navigator",{clipboard:{writeText:()=>pending}});
  render(<ReferralsSection />);
  fireEvent.click(screen.getByRole("button",{name:"referrals.copyLink"}));
  expect(track).not.toHaveBeenCalled();
  finish();
  await waitFor(() => expect(track).toHaveBeenCalledOnce());
  expect(screen.getByRole("button",{name:"referrals.copied"})).toBeVisible();
});
