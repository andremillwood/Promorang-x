import { expect, it, vi, afterEach } from "vitest";
import { chooseMode, experiment } from "./participation-motion";

afterEach(() => { vi.restoreAllMocks(); localStorage.removeItem(experiment); });
it("keeps an assignment stable across visits and never enrolls reduced motion", () => {
  expect(chooseMode(true, true, () => .9)).toBe("reduced");
  expect(localStorage.getItem(experiment)).toBeNull();
  expect(chooseMode(false, true, () => .1)).toBe("static");
  expect(chooseMode(false, true, () => .9)).toBe("static");
  expect(chooseMode(false, false, () => .1)).toBe("motion");
});
it("falls back safely without persistent storage", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw Error(); });
  expect(chooseMode(false, true, () => .9)).toBe("static");
});
